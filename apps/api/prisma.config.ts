import { defineConfig, env } from 'prisma/config';

// Prisma CLI configuration (migrate, generate). The API itself reads DATABASE_URL through AppConfig.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: env('DATABASE_URL') },
});
