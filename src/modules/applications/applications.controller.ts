import {
  Body,
  Controller,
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
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApplicationsService } from './applications.service';
import { ApplicationsQueryDto, ApplyDto, UpdateStatusDto } from './dto/applications.dto';

@Controller()
export class ApplicationsController {
  constructor(private readonly applications: ApplicationsService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.CANDIDATE, UserRole.DELIVERY)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('jobs/:jobId/apply')
  apply(
    @CurrentUser('id') userId: string,
    @CurrentUser('role') role: UserRole,
    @Param('jobId') jobId: string,
    @Body() dto: ApplyDto,
  ) {
    return this.applications.apply(userId, jobId, dto, role);
  }

  @UseGuards(JwtAuthGuard)
  @Get('applications/me')
  mine(@CurrentUser('id') userId: string, @Query() query: ApplicationsQueryDto) {
    return this.applications.findMine(userId, query);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BUSINESS)
  @Get('jobs/:jobId/applications')
  forJob(
    @Param('jobId') jobId: string,
    @CurrentUser('id') ownerId: string,
    @Query() query: ApplicationsQueryDto,
  ) {
    return this.applications.findForJob(jobId, ownerId, query);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BUSINESS)
  @Patch('applications/:id/status')
  status(
    @Param('id') id: string,
    @CurrentUser('id') ownerId: string,
    @Body() dto: UpdateStatusDto,
  ) {
    return this.applications.updateStatus(id, ownerId, dto);
  }
}
