import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { workspaceRoot } from '@nx/devkit';
import { Redis } from 'ioredis';
import { Client } from 'pg';

const TEST_DATABASE_URL =
  process.env['TEST_DATABASE_URL'] ??
  'postgresql://venturebridge:venturebridge@localhost:5433/venturebridge_test?schema=public';
const TEST_REDIS_URL = process.env['TEST_E2E_REDIS_URL'] ?? 'redis://localhost:6379/2';

/** A clean test database and Redis database before the run. Only test data is touched. */
export default async function globalSetup(): Promise<void> {
  execSync('npx prisma migrate deploy', {
    cwd: join(workspaceRoot, 'apps/api'),
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: 'inherit',
  });

  const db = new Client({ connectionString: TEST_DATABASE_URL });
  await db.connect();
  try {
    await db.query('TRUNCATE sessions, email_tokens, investor_profiles, founder_profiles, users CASCADE');
  } finally {
    await db.end();
  }

  // Redis database 2 is used only by these tests: rate-limit counters and the email queue.
  const redis = new Redis(TEST_REDIS_URL);
  try {
    await redis.flushdb();
  } finally {
    redis.disconnect();
  }
}
