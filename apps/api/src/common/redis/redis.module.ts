import { Global, Inject, Module, type OnApplicationShutdown } from '@nestjs/common';
import { Redis } from 'ioredis';
import { AppConfig } from '../../config/app-config';

/** The Redis client for rate limits. Every key it writes starts with `vb:rl:`. */
export const RATE_LIMIT_REDIS = Symbol('RATE_LIMIT_REDIS');
export const RATE_LIMIT_KEY_PREFIX = 'vb:rl:';

/** The only place ioredis is imported (BullMQ builds its own connections from AppConfig). */
@Global()
@Module({
  providers: [
    {
      provide: RATE_LIMIT_REDIS,
      inject: [AppConfig],
      useFactory: (config: AppConfig): Redis =>
        new Redis({ ...config.redisConnection, keyPrefix: RATE_LIMIT_KEY_PREFIX, maxRetriesPerRequest: 2 }),
    },
  ],
  exports: [RATE_LIMIT_REDIS],
})
export class RedisModule implements OnApplicationShutdown {
  constructor(@Inject(RATE_LIMIT_REDIS) private readonly redis: Redis) {}

  async onApplicationShutdown(): Promise<void> {
    await this.redis.quit();
  }
}
