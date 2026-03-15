import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ProposalsService } from './proposals.service';
import { GenerateProposalDto } from './dto/generate-proposal.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('proposals')
@UseGuards(JwtAuthGuard)
export class ProposalsController {
  constructor(private readonly proposalsService: ProposalsService) {}

  @Post('generate')
  generateProposal(
    @Body() generateProposalDto: GenerateProposalDto,
    @Request() req,
  ) {
    return this.proposalsService.generateProposal(
      req.user.id,
      generateProposalDto,
    );
  }

  @Get()
  findAll(@Request() req) {
    return this.proposalsService.findUserProposals(req.user.id);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req) {
    return this.proposalsService.findOne(id, req.user.id);
  }

  @Delete(':id')
  delete(@Param('id') id: string, @Request() req) {
    return this.proposalsService.delete(id, req.user.id);
  }
}
