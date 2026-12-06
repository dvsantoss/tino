import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { prisma } from '@shared/database/prisma.js';
import { startTestServer, type TestServer } from '@shared/testing/test-server.js';

const email = `me-${crypto.randomUUID()}@test.local`;

function createUser(name: string) {
  return prisma.user.create({ data: { name, email, passwordHash: 'x' } });
}

async function deleteUser() {
  await prisma.user.deleteMany({ where: { email } });
}

describe('GET /me', () => {
  let server: TestServer;

  beforeAll(async () => {
    server = await startTestServer({ devUserEmail: email });
  });

  afterEach(async () => {
    await deleteUser();
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await server.close();
    await prisma.$disconnect();
  });

  it('devolve id, nome e e-mail do usuário de desenvolvimento', async () => {
    const user = await createUser('Davi');

    const response = await fetch(`${server.baseUrl}/me`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: user.id, name: 'Davi', email });
  });

  it('acha o usuário recriado pelo seed sem reiniciar a API', async () => {
    const first = await createUser('Davi');
    await fetch(`${server.baseUrl}/me`);
    await deleteUser();
    const recreated = await createUser('Davi de novo');

    const response = await fetch(`${server.baseUrl}/me`);

    expect(recreated.id).not.toBe(first.id);
    expect(await response.json()).toMatchObject({ id: recreated.id, name: 'Davi de novo' });
  });

  it('explica como resolver quando o usuário não existe, e o /health continua no ar', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const message = `Usuário de desenvolvimento ${email} não encontrado. Rode pnpm db:seed.`;

    const response = await fetch(`${server.baseUrl}/me`);
    const health = await fetch(`${server.baseUrl}/health`);

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ message });
    expect(consoleError).toHaveBeenCalledWith(message);
    expect(health.status).toBe(200);
  });
});
