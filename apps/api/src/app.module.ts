import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { ClockModule } from './common/clock';
import { RedisModule } from './common/redis/redis.module';
import { AppConfigModule } from './config/config.module';
import { JobsModule } from './jobs/jobs.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    AppConfigModule,
    ClockModule,
    RedisModule,
    PrismaModule,
    NotificationsModule,
    AuthModule,
    JobsModule,
  ],
})
export class AppModule {}
