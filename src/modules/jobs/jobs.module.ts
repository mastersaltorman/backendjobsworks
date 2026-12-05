import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  Job,
  JobSkill,
  JobTag,
  Plan,
  SearchOutbox,
  Skill,
  Subscription,
  User,
} from '../../database/entities';
import { JobsController } from './jobs.controller';
import { JobsService } from './jobs.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Job,
      JobTag,
      JobSkill,
      Skill,
      SearchOutbox,
      Subscription,
      Plan,
      User,
    ]),
  ],
  controllers: [JobsController],
  providers: [JobsService],
  exports: [JobsService],
})
export class JobsModule {}
