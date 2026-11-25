import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';

import { defineConfig } from 'vitest/config';

if (existsSync('.env')) loadEnvFile('.env');

// Os testes usam o banco de teste, nunca o de desenvolvimento
const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!testDatabaseUrl)
  throw new Error('Defina TEST_DATABASE_URL em apps/api/.env (veja o .env.example)');

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    include: ['src/**/*.spec.ts'],
    env: { DATABASE_URL: testDatabaseUrl },
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.spec.ts', 'src/index.ts'],
    },
  },
});
