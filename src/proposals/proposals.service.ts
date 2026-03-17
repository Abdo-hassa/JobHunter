import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Error as MongooseError } from 'mongoose';
import Anthropic from '@anthropic-ai/sdk';
import { ConfigService } from '@nestjs/config';
import { Proposal, ProposalDocument } from './proposal.schema';
import { GenerateProposalDto } from './dto/generate-proposal.dto';
import { UpworkService, UpworkJob } from '../upwork/upwork.service';
import { UsersService } from '../users/users.service';
import { UserDocument } from '../users/user.schema';

@Injectable()
export class ProposalsService {
  private readonly logger = new Logger(ProposalsService.name);
  private readonly anthropic: Anthropic;

  constructor(
    @InjectModel(Proposal.name)
    private readonly proposalModel: Model<ProposalDocument>,
    private readonly configService: ConfigService,
    private readonly upworkService: UpworkService,
    private readonly usersService: UsersService,
  ) {
    this.anthropic = new Anthropic({
      apiKey: this.configService.get<string>('ANTHROPIC_API_KEY'),
    });
  }

  async generateProposal(
    userId: string,
    generateProposalDto: GenerateProposalDto,
  ): Promise<ProposalDocument> {
    const user = await this.usersService.findOne(userId);

    if (!user.upworkAccessToken) {
      throw new BadRequestException(
        'Please connect your Upwork account first at /api/v1/upwork/connect',
      );
    }

    const job = await this.upworkService.getJobDetails(
      user.upworkAccessToken,
      generateProposalDto.jobId,
    );

    const proposalContent = await this.generateWithClaude(
      user,
      job,
      generateProposalDto,
    );

    const proposal = new this.proposalModel({
      userId,
      jobId: job.id,
      jobTitle: job.title,
      jobDescription: job.snippet,
      jobSkills: job.skills,
      content: proposalContent,
      bidAmount: generateProposalDto.bidAmount,
      tone: generateProposalDto.tone || 'professional',
    });

    return proposal.save();
  }

  private async generateWithClaude(
    user: UserDocument,
    job: UpworkJob,
    options: GenerateProposalDto,
  ): Promise<string> {
    const budgetInfo =
      job.budget.type === 'fixed'
        ? `Fixed price: $${job.budget.min || 'Not specified'} - $${job.budget.max || 'Not specified'}`
        : `Hourly rate: $${job.budget.min || 'Not specified'} - $${job.budget.max || 'Not specified'}/hr`;

    const userSkillsMatch = user.skills?.filter((skill) =>
      job.skills.some(
        (jobSkill) =>
          jobSkill.toLowerCase().includes(skill.toLowerCase()) ||
          skill.toLowerCase().includes(jobSkill.toLowerCase()),
      ),
    );

    const systemPrompt = `You are an expert Upwork proposal writer with deep knowledge of what makes winning proposals.
You write compelling, personalized proposals that highlight the freelancer's relevant experience and directly address the client's needs.

Key principles for winning proposals:
1. Start with a strong opening that shows you understand the client's problem
2. Highlight matching skills and relevant experience with specific examples
3. Propose a clear solution or approach to the project
4. Show enthusiasm for the specific project (not generic)
5. Keep it concise - clients read many proposals
6. End with a clear call to action
7. Avoid templates and generic statements
8. Address any specific requirements mentioned in the job description`;

    const userPrompt = `Write a ${options.tone || 'professional'} Upwork proposal for this job:

## JOB DETAILS
**Title:** ${job.title}
**Category:** ${job.category}
**Experience Level:** ${job.experienceLevel}
**Duration:** ${job.duration}
**Budget:** ${budgetInfo}
**Client Location:** ${job.clientCountry}
**Client Rating:** ${job.clientRating}/5
**Job Skills Required:** ${job.skills.join(', ')}

**Job Description:**
${job.snippet}

## FREELANCER PROFILE
**Name:** ${user.fullName}
**Title:** ${user.title || 'Freelancer'}
**Skills:** ${user.skills?.join(', ') || 'Not specified'}
**Matching Skills:** ${userSkillsMatch?.join(', ') || 'See skills above'}
**Experience:** ${user.experience || 'Not provided'}
**Bio:** ${user.bio || 'Not provided'}
${user.hourlyRate ? `**Hourly Rate:** $${user.hourlyRate}/hr` : ''}
${options.bidAmount ? `**Bid Amount:** $${options.bidAmount}` : ''}

${options.additionalContext ? `## ADDITIONAL CONTEXT\n${options.additionalContext}` : ''}

Write a compelling proposal that:
- Opens by demonstrating understanding of the client's specific problem
- Highlights ${userSkillsMatch?.length ? `the matching skills: ${userSkillsMatch.join(', ')}` : 'relevant skills'}
- Shows concrete experience and relevant examples
- Proposes a clear approach/solution
- Is ${options.tone || 'professional'} in tone
- Is 150-300 words (concise but impactful)
- Ends with a specific question or call to action

Write ONLY the proposal text, no headers or labels.`;

    try {
      const message = await this.anthropic.messages.create({
        model: 'claude-opus-4-6',
        max_tokens: 1024,
        messages: [{ role: 'user', content: userPrompt }],
        system: systemPrompt,
      });

      const textContent = message.content.find((c) => c.type === 'text');
      if (!textContent || textContent.type !== 'text') {
        throw new Error('No text content in Claude response');
      }

      return textContent.text;
    } catch (error) {
      this.logger.error('Failed to generate proposal with Claude', error.message);
      throw new BadRequestException(
        'Failed to generate proposal. Please check your API key and try again.',
      );
    }
  }

  async findUserProposals(userId: string): Promise<ProposalDocument[]> {
    return this.proposalModel
      .find({ userId })
      .sort({ createdAt: -1 })
      .exec();
  }

  async findOne(id: string, userId: string): Promise<ProposalDocument> {
    try {
      const proposal = await this.proposalModel.findOne({ _id: id, userId }).exec();
      if (!proposal) throw new NotFoundException('Proposal not found');
      return proposal;
    } catch (error) {
      if (error instanceof MongooseError.CastError) {
        throw new NotFoundException('Proposal not found');
      }
      throw error;
    }
  }

  async delete(id: string, userId: string): Promise<void> {
    await this.findOne(id, userId);
    await this.proposalModel.deleteOne({ _id: id, userId }).exec();
  }
}
