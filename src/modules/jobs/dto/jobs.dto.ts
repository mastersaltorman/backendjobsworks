import { Transform, Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  Max,
  Min,
} from 'class-validator';
import { JobStatus, JobType } from '../../../common/enums';
import { PaginationDto } from '../../../common/pagination.dto';

export class CreateJobDto {
  @IsString() @Length(1, 150) title: string;
  @IsString() @Length(1, 150) company: string;
  @IsOptional() @IsString() @Length(1, 255) location?: string;
  @IsOptional() @IsNumber() @Min(-90) @Max(90) lat?: number;
  @IsOptional() @IsNumber() @Min(-180) @Max(180) lng?: number;
  @IsOptional() @IsNumber() @Min(0) salary_min?: number;
  @IsOptional() @IsNumber() @Min(0) salary_max?: number;
  @IsOptional() @IsString() @Length(3, 3) currency?: string;
  @IsEnum(JobType) type: JobType;
  @IsString() @Length(1, 60) category: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) requirements?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) benefits?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) tags?: string[];
  @IsOptional() @IsArray() @IsString({ each: true }) skills?: string[];
  @IsOptional() @IsBoolean() urgent?: boolean;
  @IsOptional() @IsString() image_url?: string;
  @IsOptional() @IsString() company_logo_url?: string;
  @IsOptional() @IsBoolean() is_featured?: boolean;
}

export class QueryJobsDto extends PaginationDto {
  @IsOptional() @IsString() q?: string;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsEnum(JobType) type?: JobType;
  @IsOptional() @IsEnum(JobStatus) status?: JobStatus;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(-90) @Max(90) lat?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(-180) @Max(180) lng?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(100) radius?: number;
  @IsOptional() @Transform(({ value }) => value === true || value === 'true') @IsBoolean() urgent?: boolean;
}
