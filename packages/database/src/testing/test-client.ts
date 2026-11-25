import { createPrismaClient } from '../client.js';

export function createTestClient() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error('TEST_DATABASE_URL não definida');
  return createPrismaClient(url);
}

// E-mail único por teste, para os testes não colidirem entre si
export function uniqueEmail(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}@test.local`;
}
