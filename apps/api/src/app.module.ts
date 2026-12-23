import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { ClockModule } from './common/clock';
import { AppConfigModule } from './config/config.module';
import { JobsModule } from './jobs/jobs.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [AppConfigModule, ClockModule, PrismaModule, NotificationsModule, AuthModule, JobsModule],
})
export class AppModule {}
