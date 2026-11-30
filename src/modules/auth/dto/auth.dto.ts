import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  Length,
  MinLength,
} from 'class-validator';
import { UserRole, VehicleType } from '../../../common/enums';

export class RegisterDto {
  @IsEmail() email: string;
  @IsString() @MinLength(8) password: string;
  @IsString() @Length(1, 120) name: string;
  @IsEnum(UserRole) role: UserRole;
  @IsOptional() @IsString() @Length(1, 40) phone?: string;
  @IsOptional() @IsEnum(VehicleType) vehicle_type?: VehicleType;
  @IsOptional() @IsString() @Length(1, 20) vehicle_plate?: string;
}

export class LoginDto {
  @IsEmail() email: string;
  @IsString() password: string;
}

export class RefreshDto {
  @IsString() refresh_token: string;
}

export class OAuthDto {
  @IsEnum(['google', 'apple']) provider: 'google' | 'apple';
  @IsString() provider_id: string;
  @IsEmail() email: string;
  @IsOptional() @IsString() name?: string;
}

export class OAuthCallbackDto {
  @IsString() provider_id: string;
  @IsEmail() email: string;
  @IsOptional() @IsString() name?: string;
}

export class ForgotPasswordDto {
  @IsEmail() email: string;
}

export class ResetPasswordDto {
  @IsString() token: string;
  @IsString() @MinLength(8) password: string;
}
