import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { EMAIL_JOB_OPTIONS, EMAIL_QUEUE } from '../jobs/queues';
import { NotificationsModule } from '../notifications/notifications.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { EmailVerificationService } from './email-verification.service';

@Module({
  imports: [
    BullModule.registerQueue({ name: EMAIL_QUEUE, defaultJobOptions: EMAIL_JOB_OPTIONS }),
    NotificationsModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, EmailVerificationService],
  exports: [AuthService, EmailVerificationService],
})
export class AuthModule {}
