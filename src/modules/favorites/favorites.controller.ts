import { Controller, Delete, Get, HttpCode, Param, Put, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators';
import { PaginationDto } from '../../common/pagination.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FavoritesService } from './favorites.service';

@UseGuards(JwtAuthGuard)
@Controller('favorites')
export class FavoritesController {
  constructor(private readonly favorites: FavoritesService) {}

  @Get()
  list(@CurrentUser('id') userId: string, @Query() query: PaginationDto) {
    return this.favorites.list(userId, query);
  }

  @Put(':jobId')
  @HttpCode(200)
  add(@CurrentUser('id') userId: string, @Param('jobId') jobId: string) {
    return this.favorites.add(userId, jobId);
  }

  @Delete(':jobId')
  remove(@CurrentUser('id') userId: string, @Param('jobId') jobId: string) {
    return this.favorites.remove(userId, jobId);
  }
}
