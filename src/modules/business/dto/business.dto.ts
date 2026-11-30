import { Type } from 'class-transformer';
import { IsEnum, IsNumber, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';
import { PaginationDto } from '../../../common/pagination.dto';

export class CandidateSearchDto extends PaginationDto {
  @IsOptional() @IsString() q?: string;
  @IsOptional() @IsString() skill?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(-90) @Max(90) lat?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(-180) @Max(180) lng?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(100) radius?: number;
}

export class SubscribeDto {
  @IsUUID() plan_id: string;
  @IsOptional() @IsEnum(['manual', 'stripe']) provider?: 'manual' | 'stripe';
}
