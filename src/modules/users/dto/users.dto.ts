import { Type } from 'class-transformer';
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
import { VehicleType } from '../../../common/enums';
import { PaginationDto } from '../../../common/pagination.dto';

export class UpdateUserDto {
  @IsOptional() @IsString() @Length(1, 120) name?: string;
  @IsOptional() @IsString() @Length(1, 120) title?: string;
  @IsOptional() @IsString() @Length(1, 40) phone?: string;
  @IsOptional() @IsString() bio?: string;
  @IsOptional() @IsString() @Length(1, 255) location?: string;
  @IsOptional() @IsNumber() @Min(-90) @Max(90) lat?: number;
  @IsOptional() @IsNumber() @Min(-180) @Max(180) lng?: number;
  @IsOptional() @IsString() avatar_url?: string;
  @IsOptional() @IsNumber() @Min(0) experience_years?: number;
  @IsOptional() @IsEnum(VehicleType) vehicle_type?: VehicleType;
  @IsOptional() @IsString() @Length(1, 20) vehicle_plate?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) skills?: string[];
}

export class UpdateAvailabilityDto {
  @IsBoolean() available: boolean;
}

export class RatingsQueryDto extends PaginationDto {
  @IsOptional() @Type(() => Number) @IsNumber() @Min(1) @Max(5) score?: number;
}
