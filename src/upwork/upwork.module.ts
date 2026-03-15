import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { UpworkService } from './upwork.service';
import { UpworkController } from './upwork.controller';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [HttpModule, UsersModule],
  providers: [UpworkService],
  controllers: [UpworkController],
  exports: [UpworkService],
})
export class UpworkModule {}
