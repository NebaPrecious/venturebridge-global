import { getQueueToken } from '@nestjs/bullmq';
import type { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Queue } from 'bullmq';
import type { Redis } from 'ioredis';
import type { App } from 'supertest/types';
import { AppModule } from '../../src/app.module';
import { RATE_LIMIT_KEY_PREFIX, RATE_LIMIT_REDIS } from '../../src/common/redis/redis.module';
import { configureApp } from '../../src/configure-app';
import { EMAIL_QUEUE } from '../../src/jobs/queues';
import { PrismaService } from '../../src/prisma/prisma.service';

export interface TestApp {
  app: INestApplication<App>;
  prisma: PrismaService;
  emailQueue: Queue;
  rateLimitRedis: Redis;
}

/** The real API with the global pipeline, an empty email queue and its worker running. */
export async function createTestApp(options: { controllers?: Type[] } = {}): Promise<TestApp> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
    controllers: options.controllers ?? [],
  }).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>({ logger: ['error'] });
  configureApp(app);
  const emailQueue = app.get<Queue>(getQueueToken(EMAIL_QUEUE));
  await emailQueue.obliterate({ force: true });
  await app.init();
  return {
    app,
    prisma: app.get(PrismaService),
    emailQueue,
    rateLimitRedis: app.get<Redis>(RATE_LIMIT_REDIS),
  };
}

export async function resetDatabase(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE sessions, email_tokens, investor_profiles, founder_profiles, users CASCADE',
  );
}

/** Deletes every rate-limit counter in the test Redis (all tests share one IP). */
export async function resetRateLimits(redis: Redis): Promise<void> {
  // KEYS ignores the client's prefix, so the pattern and results carry it; DEL adds it again.
  const keys = await redis.keys(`${RATE_LIMIT_KEY_PREFIX}*`);
  if (keys.length > 0) {
    await redis.del(...keys.map((key) => key.slice(RATE_LIMIT_KEY_PREFIX.length)));
  }
}

/** Waits until the email queue has nothing waiting, delayed or running. */
export async function waitForQueueIdle(queue: Queue): Promise<void> {
  const deadline = Date.now() + 10_000;
  for (;;) {
    const counts = await queue.getJobCounts('waiting', 'active', 'delayed', 'prioritized');
    if (Object.values(counts).every((n) => n === 0)) return;
    if (Date.now() > deadline) throw new Error('Email queue did not become idle');
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}
