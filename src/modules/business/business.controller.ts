import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser, Roles } from '../../common/decorators';
import { UserRole } from '../../common/enums';
import { RolesGuard } from '../../common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { BusinessService } from './business.service';
import { CandidateSearchDto, SubscribeDto } from './dto/business.dto';

@Controller()
export class BusinessController {
  constructor(private readonly business: BusinessService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BUSINESS)
  @Get('business/candidates')
  candidates(@Query() query: CandidateSearchDto) {
    return this.business.searchCandidates(query);
  }

  @Get('plans')
  plans() {
    return this.business.plans();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BUSINESS)
  @Post('subscriptions')
  subscribe(@CurrentUser('id') userId: string, @Body() dto: SubscribeDto) {
    return this.business.subscribe(userId, dto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.BUSINESS)
  @Get('subscriptions/me')
  mine(@CurrentUser('id') userId: string) {
    return this.business.mySubscriptions(userId);
  }
}
