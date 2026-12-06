import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

import { defineConfig } from 'prisma/config';

// O Prisma 7 não carrega o .env sozinho
if (existsSync('.env')) loadEnvFile('.env');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx src/seed/index.ts',
  },
  datasource: {
    // Opcional: o `prisma generate` do pnpm install roda antes de existir o .env
    url: process.env.DATABASE_URL,
  },
});
