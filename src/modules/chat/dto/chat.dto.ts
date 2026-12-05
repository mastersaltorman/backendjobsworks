import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { PaginationDto } from '../../../common/pagination.dto';

export class SendMessageDto {
  @IsString() text: string;
}

export class QueryMessagesDto extends PaginationDto {
  @IsOptional() @IsString() before?: string;
}

/** Abre (o reutiliza) una conversación entre comercio y trabajador. */
export class CreateThreadDto {
  @IsOptional() @IsString() job_id?: string;
  @IsOptional() @IsString() candidate_id?: string;
}

export class JoinThreadDto {
  @IsString() thread_id: string;
}

export class AckMessageDto {
  @IsString() thread_id: string;
  @IsString() text: string;
  @IsOptional() @IsInt() @Min(1) @Max(2000) length?: number;
}
