import { IsString, IsOptional, IsNumber, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

export class GenerateProposalDto {
  @IsString()
  jobId: string;

  @IsNumber()
  @Min(1)
  @Max(1000)
  @IsOptional()
  @Type(() => Number)
  bidAmount?: number;

  @IsString()
  @IsOptional()
  additionalContext?: string;

  @IsString()
  @IsOptional()
  tone?: 'professional' | 'friendly' | 'confident' = 'professional';
}
