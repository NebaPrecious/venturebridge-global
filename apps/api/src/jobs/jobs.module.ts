import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AppConfig } from '../config/app-config';
import { EmailProcessor } from './email.processor';

/** The BullMQ connection and the queue workers. Queues are registered by the modules that add jobs. */
@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [AppConfig],
      useFactory: (config: AppConfig) => ({ connection: config.redisConnection, prefix: 'vb' }),
    }),
    AuthModule,
  ],
  providers: [EmailProcessor],
})
export class JobsModule {}
