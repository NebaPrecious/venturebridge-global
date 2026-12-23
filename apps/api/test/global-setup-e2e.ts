import { execSync } from 'node:child_process';
import { join } from 'node:path';

/** Applies all migrations to the test database once, before any e2e test runs. */
export default function globalSetup(): void {
  const url =
    process.env['TEST_DATABASE_URL'] ??
    'postgresql://venturebridge:venturebridge@localhost:5433/venturebridge_test?schema=public';
  execSync('npx prisma migrate deploy', {
    cwd: join(__dirname, '..'),
    env: { ...process.env, DATABASE_URL: url },
    stdio: 'inherit',
  });
}
