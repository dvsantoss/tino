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
    // DEV_USER_EMAIL fixo só para o env validar; os testes passam o e-mail dos próprios usuários
    env: {
      DATABASE_URL: testDatabaseUrl,
      DEV_USER_EMAIL: 'dev@test.local',
      // Segredo só dos testes; o de verdade fica no .env de cada máquina
      JWT_SECRET: 'segredo-de-teste-com-mais-de-32-caracteres',
      SESSION_TTL_SECONDS: '28800',
    },
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.spec.ts', 'src/index.ts'],
    },
  },
});
