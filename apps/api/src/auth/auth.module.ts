import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import type { Redis } from 'ioredis';
import { EmailVerifiedGuard } from '../common/auth/email-verified.guard';
import { OriginGuard } from '../common/auth/origin.guard';
import { SessionGuard } from '../common/auth/session.guard';
import { RATE_LIMIT_REDIS } from '../common/redis/redis.module';
import { EMAIL_JOB_OPTIONS, EMAIL_QUEUE } from '../jobs/queues';
import { NotificationsModule } from '../notifications/notifications.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { EmailVerificationService } from './email-verification.service';
import { MeController } from './me.controller';
import { MeService } from './me.service';
import { NewDeviceAlertService } from './new-device-alert.service';
import { SessionService } from './session.service';
import { SignInAttemptsService } from './sign-in-attempts.service';

const HOUR_MS = 60 * 60 * 1000;

@Module({
  imports: [
    BullModule.registerQueue({ name: EMAIL_QUEUE, defaultJobOptions: EMAIL_JOB_OPTIONS }),
    NotificationsModule,
    // Not a global guard: only sign-up and resend use ThrottlerGuard, 10 requests per hour per IP each.
    ThrottlerModule.forRootAsync({
      inject: [RATE_LIMIT_REDIS],
      useFactory: (redis: Redis) => ({
        throttlers: [{ name: 'default', ttl: HOUR_MS, limit: 10 }],
        storage: new ThrottlerStorageRedisService(redis),
      }),
    }),
  ],
  controllers: [AuthController, MeController],
  providers: [
    AuthService,
    EmailVerificationService,
    MeService,
    NewDeviceAlertService,
    SessionService,
    SignInAttemptsService,
    // Global guards, run in this order: Origin → Session → confirmed email.
    { provide: APP_GUARD, useClass: OriginGuard },
    { provide: APP_GUARD, useClass: SessionGuard },
    { provide: APP_GUARD, useClass: EmailVerifiedGuard },
  ],
  exports: [AuthService, EmailVerificationService, NewDeviceAlertService],
})
export class AuthModule {}
