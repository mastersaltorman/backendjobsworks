import { Type } from 'class-transformer';
import { IsInt, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { PaginationDto } from '../../../common/pagination.dto';

export class CreateRatingDto {
  @IsString() rated_id: string;
  @IsOptional() @IsString() job_id?: string;
  @IsNumber() @Min(1) @Max(5) score: number;
  @IsOptional() @IsString() comment?: string;
}

export class RatingsQueryDto extends PaginationDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5) score?: number;
}
