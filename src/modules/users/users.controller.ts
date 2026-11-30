import { Body, Controller, Delete, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators';
import { RolesGuard } from '../../common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RatingsQueryDto, UpdateAvailabilityDto, UpdateUserDto } from './dto/users.dto';
import { UsersService } from './users.service';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  me(@CurrentUser('id') userId: string) {
    return this.users.me(userId);
  }

  @Patch('me')
  updateMe(@CurrentUser('id') userId: string, @Body() dto: UpdateUserDto) {
    return this.users.updateMe(userId, dto);
  }

  @Patch('me/availability')
  availability(@CurrentUser('id') userId: string, @Body() dto: UpdateAvailabilityDto) {
    return this.users.updateAvailability(userId, dto);
  }

  @Delete('me')
  remove(@CurrentUser('id') userId: string) {
    return this.users.softDelete(userId);
  }

  @Get(':id/ratings')
  ratings(@Param('id') id: string, @Query() query: RatingsQueryDto) {
    return this.users.findRatings(id, query);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.users.findPublic(id);
  }
}
