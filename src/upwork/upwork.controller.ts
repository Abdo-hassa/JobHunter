import {
  Controller,
  Get,
  Query,
  Param,
  Redirect,
  UseGuards,
  Request,
  BadRequestException,
} from '@nestjs/common';
import { UpworkService } from './upwork.service';
import { UsersService } from '../users/users.service';
import { SearchJobsDto } from './dto/search-jobs.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('upwork')
@UseGuards(JwtAuthGuard)
export class UpworkController {
  constructor(
    private readonly upworkService: UpworkService,
    private readonly usersService: UsersService,
  ) {}

  @Get('connect')
  @Redirect()
  connect() {
    const url = this.upworkService.getAuthorizationUrl();
    return { url };
  }

  @Get('callback')
  async callback(@Query('code') code: string, @Request() req) {
    if (!code) throw new BadRequestException('Authorization code is required');

    const { accessToken, refreshToken } =
      await this.upworkService.exchangeCodeForToken(code);

    await this.usersService.saveUpworkTokens(
      req.user.id,
      accessToken,
      refreshToken,
    );

    return { message: 'Upwork account connected successfully' };
  }

  @Get('jobs')
  async searchJobs(@Query() searchJobsDto: SearchJobsDto, @Request() req) {
    const user = await this.usersService.findOne(req.user.id);
    if (!user.upworkAccessToken) {
      throw new BadRequestException(
        'Please connect your Upwork account first at /api/v1/upwork/connect',
      );
    }
    return this.upworkService.searchJobs(user.upworkAccessToken, searchJobsDto);
  }

  @Get('jobs/:jobId')
  async getJobDetails(@Param('jobId') jobId: string, @Request() req) {
    const user = await this.usersService.findOne(req.user.id);
    if (!user.upworkAccessToken) {
      throw new BadRequestException(
        'Please connect your Upwork account first at /api/v1/upwork/connect',
      );
    }
    return this.upworkService.getJobDetails(user.upworkAccessToken, jobId);
  }
}
