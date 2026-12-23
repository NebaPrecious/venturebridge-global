import { getQueueToken } from '@nestjs/bullmq';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Queue } from 'bullmq';
import type { App } from 'supertest/types';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/configure-app';
import { EMAIL_QUEUE } from '../../src/jobs/queues';
import { PrismaService } from '../../src/prisma/prisma.service';

export interface TestApp {
  app: INestApplication<App>;
  prisma: PrismaService;
  emailQueue: Queue;
}

/** The real API with the global pipeline, an empty email queue and its worker running. */
export async function createTestApp(): Promise<TestApp> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>({ logger: ['error'] });
  configureApp(app);
  const emailQueue = app.get<Queue>(getQueueToken(EMAIL_QUEUE));
  await emailQueue.obliterate({ force: true });
  await app.init();
  return { app, prisma: app.get(PrismaService), emailQueue };
}

export async function resetDatabase(prisma: PrismaService): Promise<void> {
  await prisma.$executeRawUnsafe('TRUNCATE email_tokens, investor_profiles, founder_profiles, users CASCADE');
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
