import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateRatingDto, RatingsQueryDto } from './dto/ratings.dto';
import { RatingsService } from './ratings.service';

@UseGuards(JwtAuthGuard)
@Controller('ratings')
export class RatingsController {
  constructor(private readonly ratings: RatingsService) {}

  @Post()
  create(@CurrentUser('id') raterId: string, @Body() dto: CreateRatingDto) {
    return this.ratings.create(raterId, dto);
  }

  @Get('user/:id')
  list(@Param('id') userId: string, @Query() query: RatingsQueryDto) {
    return this.ratings.listForUser(userId, query);
  }
}
