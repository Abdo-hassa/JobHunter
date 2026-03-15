import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { SearchJobsDto } from './dto/search-jobs.dto';

export interface UpworkJob {
  id: string;
  title: string;
  snippet: string;
  skills: string[];
  budget: {
    type: 'fixed' | 'hourly';
    min?: number;
    max?: number;
  };
  clientCountry: string;
  clientRating: number;
  clientTotalSpent: number;
  duration: string;
  experienceLevel: string;
  postedAt: string;
  url: string;
  category: string;
  subcategory: string;
}

@Injectable()
export class UpworkService {
  private readonly logger = new Logger(UpworkService.name);
  private readonly baseUrl = 'https://www.upwork.com/api';

  constructor(
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
  ) {}

  /**
   * Exchange OAuth authorization code for access token
   */
  async exchangeCodeForToken(
    code: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const clientId = this.configService.get<string>('UPWORK_CLIENT_ID');
    const clientSecret = this.configService.get<string>('UPWORK_CLIENT_SECRET');
    const callbackUrl = this.configService.get<string>('UPWORK_CALLBACK_URL');

    const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

    try {
      const params = new URLSearchParams();
      params.append('grant_type', 'authorization_code');
      params.append('code', code);
      params.append('redirect_uri', callbackUrl || '');

      const response = await firstValueFrom(
        this.httpService.post(
          'https://www.upwork.com/api/v3/oauth2/token',
          params.toString(),
          {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              Authorization: `Basic ${credentials}`,
            },
          },
        ),
      );

      return {
        accessToken: response.data.access_token,
        refreshToken: response.data.refresh_token,
      };
    } catch (error) {
      this.logger.error('Failed to exchange code for token', error.message);
      throw new BadRequestException('Failed to authenticate with Upwork');
    }
  }

  /**
   * Search Upwork jobs using GraphQL API
   */
  async searchJobs(
    accessToken: string,
    searchJobsDto: SearchJobsDto,
  ): Promise<{ jobs: UpworkJob[]; total: number }> {
    const { query, skills, limit = 20, offset = 0 } = searchJobsDto;

    const skillsFilter = skills?.length
      ? `skillFilter: [${skills.map((s) => `"${s}"`).join(', ')}]`
      : '';

    const graphqlQuery = `
      query searchJobs {
        marketplaceJobPostings(
          searchExpression: {
            q: "${query}"
            ${skillsFilter}
            paging: { count: ${limit}, offset: ${offset} }
          }
        ) {
          totalCount
          edges {
            node {
              id
              title
              description
              skills { prettyName }
              budget { type minAmount maxAmount }
              client {
                location { country }
                totalFeedback
                totalSpend { rawValue }
              }
              durationLabel
              experienceLevel
              createdDateTime
              ciphertext
              subcategory { uid name }
            }
          }
        }
      }
    `;

    try {
      const response = await firstValueFrom(
        this.httpService.post(
          `${this.baseUrl}/graphql`,
          { query: graphqlQuery },
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
          },
        ),
      );

      const data = response.data?.data?.marketplaceJobPostings;
      const jobs: UpworkJob[] = (data?.edges || []).map((edge: any) => {
        const node = edge.node;
        return {
          id: node.id,
          title: node.title,
          snippet: node.description?.substring(0, 500) || '',
          skills: (node.skills || []).map((s: any) => s.prettyName),
          budget: {
            type: node.budget?.type?.toLowerCase() || 'fixed',
            min: node.budget?.minAmount,
            max: node.budget?.maxAmount,
          },
          clientCountry: node.client?.location?.country || 'Unknown',
          clientRating: node.client?.totalFeedback || 0,
          clientTotalSpent: node.client?.totalSpend?.rawValue || 0,
          duration: node.durationLabel || '',
          experienceLevel: node.experienceLevel || '',
          postedAt: node.createdDateTime || '',
          url: `https://www.upwork.com/jobs/${node.ciphertext}`,
          category: node.subcategory?.name || '',
          subcategory: node.subcategory?.name || '',
        };
      });

      return { jobs, total: data?.totalCount || 0 };
    } catch (error) {
      this.logger.error('Failed to search Upwork jobs', error.message);
      throw new BadRequestException(
        'Failed to fetch jobs from Upwork. Ensure your Upwork account is connected.',
      );
    }
  }

  /**
   * Get job details by job ID
   */
  async getJobDetails(accessToken: string, jobId: string): Promise<UpworkJob> {
    const graphqlQuery = `
      query getJob {
        marketplaceJobPosting(id: "${jobId}") {
          id
          title
          description
          skills { prettyName }
          budget { type minAmount maxAmount }
          client {
            location { country }
            totalFeedback
            totalSpend { rawValue }
          }
          durationLabel
          experienceLevel
          createdDateTime
          ciphertext
          subcategory { uid name }
        }
      }
    `;

    try {
      const response = await firstValueFrom(
        this.httpService.post(
          `${this.baseUrl}/graphql`,
          { query: graphqlQuery },
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
          },
        ),
      );

      const node = response.data?.data?.marketplaceJobPosting;
      if (!node) throw new BadRequestException('Job not found');

      return {
        id: node.id,
        title: node.title,
        snippet: node.description || '',
        skills: (node.skills || []).map((s: any) => s.prettyName),
        budget: {
          type: node.budget?.type?.toLowerCase() || 'fixed',
          min: node.budget?.minAmount,
          max: node.budget?.maxAmount,
        },
        clientCountry: node.client?.location?.country || 'Unknown',
        clientRating: node.client?.totalFeedback || 0,
        clientTotalSpent: node.client?.totalSpend?.rawValue || 0,
        duration: node.durationLabel || '',
        experienceLevel: node.experienceLevel || '',
        postedAt: node.createdDateTime || '',
        url: `https://www.upwork.com/jobs/${node.ciphertext}`,
        category: node.subcategory?.name || '',
        subcategory: node.subcategory?.name || '',
      };
    } catch (error) {
      this.logger.error('Failed to get job details', error.message);
      throw new BadRequestException('Failed to fetch job details from Upwork');
    }
  }

  getAuthorizationUrl(): string {
    const clientId = this.configService.get<string>('UPWORK_CLIENT_ID');
    const callbackUrl = this.configService.get<string>('UPWORK_CALLBACK_URL');
    return (
      `https://www.upwork.com/ab/account-security/oauth2/authorize?` +
      `response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(callbackUrl || '')}`
    );
  }
}
