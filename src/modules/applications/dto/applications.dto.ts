import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApplicationStatus } from '../../../common/enums';
import { PaginationDto } from '../../../common/pagination.dto';

export class ApplyDto {
  @IsOptional() @IsString() cover_letter?: string;
  @IsOptional() @IsString() cv_url?: string;
}

export class UpdateStatusDto {
  @IsEnum(ApplicationStatus) status: ApplicationStatus;
}

export class ApplicationsQueryDto extends PaginationDto {
  @IsOptional() @IsEnum(ApplicationStatus) status?: ApplicationStatus;
}
