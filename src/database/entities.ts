import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import {
  ApplicationStatus,
  JobStatus,
  JobType,
  NotificationType,
  SubscriptionStatus,
  UserRole,
  VehicleType,
} from '../common/enums';
import { TIMESTAMP_COLUMN_TYPE } from './column-types';

@Entity('users')
@Index(['role'])
export class User {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ length: 120 }) name: string;
  @Column({ unique: true, length: 255 }) email: string;
  @Column({ nullable: true, length: 40 }) phone: string;
  @Column({ name: 'password_hash', nullable: true, select: false }) passwordHash: string;
  @Column({ type: 'varchar', length: 20, default: UserRole.CANDIDATE })
  role: UserRole;
  @Column({ nullable: true, length: 120 }) title: string;
  @Column({ type: 'text', nullable: true }) bio: string;
  @Column({ nullable: true, length: 255 }) location: string;
  @Column({ name: 'lat', type: 'float', nullable: true }) lat: number;
  @Column({ name: 'lng', type: 'float', nullable: true }) lng: number;
  @Column({ name: 'avatar_url', nullable: true }) avatarUrl: string;
  @Column({ default: true }) available: boolean;
  @Column({ default: false }) vip: boolean;
  @Column({ name: 'experience_years', default: 0 }) experienceYears: number;
  @Column({ name: 'vehicle_type', type: 'varchar', length: 20, nullable: true })
  vehicleType: VehicleType;
  @Column({ name: 'vehicle_plate', nullable: true, length: 20 }) vehiclePlate: string;
  @Column({ name: 'email_verified_at', type: TIMESTAMP_COLUMN_TYPE, nullable: true }) emailVerifiedAt: Date;
  @DeleteDateColumn({ name: 'deleted_at', type: TIMESTAMP_COLUMN_TYPE, nullable: true }) deletedAt: Date;
  @CreateDateColumn({ name: 'created_at', type: TIMESTAMP_COLUMN_TYPE }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: TIMESTAMP_COLUMN_TYPE }) updatedAt: Date;
}

@Entity('skills')
export class Skill {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'user_id' }) userId: string;
  @Column({ length: 60 }) name: string;
}

@Entity('jobs')
@Index(['status', 'category', 'type'])
export class Job {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'owner_id' }) ownerId: string;
  @Column({ length: 150 }) title: string;
  @Column({ length: 150 }) company: string;
  @Column({ nullable: true, length: 255 }) location: string;
  @Column({ type: 'float', nullable: true }) lat: number;
  @Column({ type: 'float', nullable: true }) lng: number;
  @Column({ name: 'salary_min', type: 'float', nullable: true }) salaryMin: number;
  @Column({ name: 'salary_max', type: 'float', nullable: true }) salaryMax: number;
  @Column({ type: 'varchar', length: 3, default: 'USD' }) currency: string;
  @Column({ type: 'varchar', length: 20 }) type: JobType;
  @Column({ length: 60 }) category: string;
  @Column({ type: 'text', nullable: true }) description: string;
  @Column({ type: 'simple-json' }) requirements: string[];
  @Column({ type: 'simple-json' }) benefits: string[];
  @Column({ default: false }) urgent: boolean;
  @Column({ type: 'varchar', length: 20, default: JobStatus.ACTIVE })
  status: JobStatus;
  @Column({ name: 'image_url', nullable: true }) imageUrl: string;
  @Column({ name: 'company_logo_url', nullable: true }) companyLogoUrl: string;
  @Column({ name: 'is_featured', default: false }) isFeatured: boolean;
  @Column({ name: 'rating_cache', type: 'float', default: 0 }) ratingCache: number;
  @DeleteDateColumn({ name: 'deleted_at', type: TIMESTAMP_COLUMN_TYPE, nullable: true }) deletedAt: Date;
  @CreateDateColumn({ name: 'created_at', type: TIMESTAMP_COLUMN_TYPE }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: TIMESTAMP_COLUMN_TYPE }) updatedAt: Date;
}

@Entity('job_tags')
export class JobTag {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'job_id' }) jobId: string;
  @Column({ length: 60 }) tag: string;
}

@Entity('job_skills')
export class JobSkill {
  @PrimaryColumn({ name: 'job_id' }) jobId: string;
  @PrimaryColumn({ name: 'skill_id' }) skillId: string;
  @Column({ default: 1 }) weight: number;
}

@Entity('applications')
@Index(['userId', 'createdAt'])
export class Application {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'job_id' }) jobId: string;
  @Column({ name: 'user_id' }) userId: string;
  @Column({ type: 'varchar', length: 20, default: ApplicationStatus.SENT })
  status: ApplicationStatus;
  @Column({ name: 'cover_letter', type: 'text', nullable: true }) coverLetter: string;
  @Column({ name: 'cv_url', nullable: true }) cvUrl: string;
  @CreateDateColumn({ name: 'created_at', type: TIMESTAMP_COLUMN_TYPE }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: TIMESTAMP_COLUMN_TYPE }) updatedAt: Date;
}

@Entity('favorites')
export class Favorite {
  @PrimaryColumn({ name: 'user_id' }) userId: string;
  @PrimaryColumn({ name: 'job_id' }) jobId: string;
  @CreateDateColumn({ name: 'created_at', type: TIMESTAMP_COLUMN_TYPE }) createdAt: Date;
}

@Entity('chat_threads')
export class ChatThread {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'job_id', nullable: true }) jobId: string;
  @Column({ name: 'candidate_id' }) candidateId: string;
  @Column({ name: 'company_id' }) companyId: string;
  @Column({ name: 'last_message', nullable: true }) lastMessage: string;
  @UpdateDateColumn({ name: 'updated_at', type: TIMESTAMP_COLUMN_TYPE }) updatedAt: Date;
}

@Entity('thread_participants')
export class ThreadParticipant {
  @PrimaryColumn({ name: 'thread_id' }) threadId: string;
  @PrimaryColumn({ name: 'user_id' }) userId: string;
  @Column({ name: 'unread_count', default: 0 }) unreadCount: number;
  @Column({ name: 'last_read_at', type: TIMESTAMP_COLUMN_TYPE, nullable: true }) lastReadAt: Date;
}

@Entity('messages')
@Index(['threadId', 'createdAt'])
export class Message {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'thread_id' }) threadId: string;
  @Column({ name: 'sender_id' }) senderId: string;
  @Column({ type: 'text' }) text: string;
  @Column({ name: 'read_at', type: TIMESTAMP_COLUMN_TYPE, nullable: true }) readAt: Date;
  @Column({ name: 'edited_at', type: TIMESTAMP_COLUMN_TYPE, nullable: true }) editedAt: Date;
  @DeleteDateColumn({ name: 'deleted_at', type: TIMESTAMP_COLUMN_TYPE, nullable: true }) deletedAt: Date;
  @CreateDateColumn({ name: 'created_at', type: TIMESTAMP_COLUMN_TYPE }) createdAt: Date;
}

@Entity('ratings')
export class Rating {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'rater_id' }) raterId: string;
  @Column({ name: 'rated_id' }) ratedId: string;
  @Column({ name: 'job_id', nullable: true }) jobId: string;
  @Column({ type: 'float' }) score: number;
  @Column({ type: 'text', nullable: true }) comment: string;
  @CreateDateColumn({ name: 'created_at', type: TIMESTAMP_COLUMN_TYPE }) createdAt: Date;
}

@Entity('plans')
export class Plan {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ length: 40 }) name: string;
  @Column({ type: 'float' }) price: number;
  @Column({ type: 'varchar', length: 3, default: 'USD' }) currency: string;
  @Column({ name: 'max_publications' }) maxPublications: number;
  @Column({ type: 'simple-json' }) features: string[];
  @Column({ name: 'is_active', default: true }) isActive: boolean;
}

@Entity('subscriptions')
export class Subscription {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'user_id' }) userId: string;
  @Column({ name: 'plan_id' }) planId: string;
  @Column({ type: 'varchar', length: 20, default: SubscriptionStatus.ACTIVE })
  status: SubscriptionStatus;
  @Column({ nullable: true, length: 30 }) provider: string;
  @Column({ name: 'provider_ref', nullable: true, length: 255 }) providerRef: string;
  @Column({ name: 'current_period_end', type: TIMESTAMP_COLUMN_TYPE, nullable: true }) currentPeriodEnd: Date;
  @CreateDateColumn({ name: 'created_at', type: TIMESTAMP_COLUMN_TYPE }) createdAt: Date;
}

@Entity('files')
export class FileRecord {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'owner_id' }) ownerId: string;
  @Column({ length: 20 }) kind: string;
  @Column({ name: 'storage_key' }) storageKey: string;
  @Column({ name: 'mime_type', length: 100 }) mimeType: string;
  @Column({ name: 'size_bytes' }) sizeBytes: number;
  @Column({ default: false }) public: boolean;
  @CreateDateColumn({ name: 'created_at', type: TIMESTAMP_COLUMN_TYPE }) createdAt: Date;
}

@Entity('notifications')
@Index(['userId', 'readAt', 'createdAt'])
export class Notification {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'user_id' }) userId: string;
  @Column({ type: 'varchar', length: 30 }) type: NotificationType;
  @Column({ length: 150 }) title: string;
  @Column({ type: 'text', nullable: true }) body: string;
  @Column({ type: 'simple-json' }) data: Record<string, unknown>;
  @Column({ name: 'read_at', type: TIMESTAMP_COLUMN_TYPE, nullable: true }) readAt: Date;
  @CreateDateColumn({ name: 'created_at', type: TIMESTAMP_COLUMN_TYPE }) createdAt: Date;
}

@Entity('push_tokens')
export class PushToken {
  @PrimaryColumn({ name: 'user_id' }) userId: string;
  @PrimaryColumn() token: string;
  @Column({ length: 10 }) platform: string;
  @CreateDateColumn({ name: 'created_at', type: TIMESTAMP_COLUMN_TYPE }) createdAt: Date;
}

@Entity('oauth_accounts')
export class OauthAccount {
  @PrimaryColumn({ length: 20 }) provider: string;
  @PrimaryColumn({ name: 'provider_id', length: 255 }) providerId: string;
  @Column({ name: 'user_id' }) userId: string;
  @Column({ nullable: true, length: 255 }) email: string;
  @CreateDateColumn({ name: 'created_at', type: TIMESTAMP_COLUMN_TYPE }) createdAt: Date;
}

@Entity('refresh_sessions')
export class RefreshSession {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'user_id' }) userId: string;
  @Column({ name: 'token_hash', unique: true, length: 255 }) tokenHash: string;
  @Column({ name: 'family_id' }) familyId: string;
  @Column({ name: 'expires_at', type: TIMESTAMP_COLUMN_TYPE }) expiresAt: Date;
  @Column({ name: 'revoked_at', type: TIMESTAMP_COLUMN_TYPE, nullable: true }) revokedAt: Date;
  @Column({ name: 'replaced_by', nullable: true }) replacedBy: string;
  @CreateDateColumn({ name: 'created_at', type: TIMESTAMP_COLUMN_TYPE }) createdAt: Date;
}

@Entity('password_reset_tokens')
export class PasswordResetToken {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ name: 'user_id' }) userId: string;
  @Column({ name: 'token_hash', unique: true, length: 255 }) tokenHash: string;
  @Column({ name: 'expires_at', type: TIMESTAMP_COLUMN_TYPE }) expiresAt: Date;
  @Column({ name: 'used_at', type: TIMESTAMP_COLUMN_TYPE, nullable: true }) usedAt: Date;
  @CreateDateColumn({ name: 'created_at', type: TIMESTAMP_COLUMN_TYPE }) createdAt: Date;
}

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn('increment') id: number;
  @Column({ name: 'actor_id', nullable: true }) actorId: string;
  @Column({ length: 80 }) action: string;
  @Column({ name: 'target_type', nullable: true, length: 40 }) targetType: string;
  @Column({ name: 'target_id', nullable: true }) targetId: string;
  @Column({ type: 'simple-json' }) meta: Record<string, unknown>;
  @Column({ type: 'varchar', nullable: true, length: 45 }) ip: string;
  @CreateDateColumn({ name: 'created_at', type: TIMESTAMP_COLUMN_TYPE }) createdAt: Date;
}

@Entity('search_outbox')
export class SearchOutbox {
  @PrimaryGeneratedColumn('increment') id: number;
  @Column({ length: 20 }) entity: string;
  @Column({ name: 'entity_id' }) entityId: string;
  @Column({ length: 10 }) op: string;
  @Column({ name: 'processed_at', type: TIMESTAMP_COLUMN_TYPE, nullable: true }) processedAt: Date;
  @CreateDateColumn({ name: 'created_at', type: TIMESTAMP_COLUMN_TYPE }) createdAt: Date;
}

/** Relación útil para el chat: participantes y mensajes se consultan por hilo. */
export const CHAT_ENTITIES = [ChatThread, ThreadParticipant, Message];

/** Todas las entidades, usadas por el script de migración/local. */
export const ALL_ENTITIES = [
  User,
  Skill,
  Job,
  JobTag,
  JobSkill,
  Application,
  Favorite,
  ChatThread,
  ThreadParticipant,
  Message,
  Rating,
  Plan,
  Subscription,
  FileRecord,
  Notification,
  PushToken,
  OauthAccount,
  RefreshSession,
  PasswordResetToken,
  AuditLog,
  SearchOutbox,
];
