import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { PaginationDto } from '../../../common/pagination.dto';

export class NotificationsQueryDto extends PaginationDto {
  @IsOptional() @Transform(({ value }) => value === true || value === 'true') @IsBoolean() unread?: boolean;
}

export class RegisterPushTokenDto {
  @IsString() token: string;
  @IsEnum(['android', 'ios']) platform: 'android' | 'ios';
}

export class CreateNotificationDto {
  @IsString() user_id: string;
  @IsString() title: string;
  @IsOptional() @IsString() body?: string;
  @IsOptional() data?: Record<string, unknown>;
}
