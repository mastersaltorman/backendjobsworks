import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, Roles } from '../../common/decorators';
import { UserRole } from '../../common/enums';
import { RolesGuard } from '../../common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateJobDto, QueryJobsDto } from './dto/jobs.dto';
import { JobsService } from './jobs.service';

@Controller('jobs')
export class JobsController {
  constructor(private readonly jobs: JobsService) {}

  @Get()
  findAll(@Query() query: QueryJobsDto) {
    return this.jobs.findAll(query);
  }

  @Get('search/suggest')
  suggest(@Query('q') q: string) {
    return this.jobs.suggest(q ?? '');
  }

  // Vacantes publicadas por la cuenta actual (para ver cuáles publiqué).
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BUSINESS)
  @Get('mine')
  findMine(@CurrentUser('id') ownerId: string) {
    return this.jobs.findMine(ownerId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.jobs.findOne(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BUSINESS)
  @Post()
  create(@CurrentUser('id') ownerId: string, @Body() dto: CreateJobDto) {
    return this.jobs.create(ownerId, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BUSINESS)
  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser('id') ownerId: string,
    @Body() dto: CreateJobDto,
  ) {
    return this.jobs.update(id, ownerId, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BUSINESS)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser('id') ownerId: string) {
    return this.jobs.remove(id, ownerId);
  }
}
