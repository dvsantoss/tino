import { afterAll, describe, expect, it } from 'vitest';

import { prisma } from '@shared/database/prisma.js';

afterAll(async () => {
  await prisma.$disconnect();
});

describe('client do banco na API', () => {
  it('conecta e lê do banco usando o DATABASE_URL do ambiente', async () => {
    const [row] = await prisma.$queryRaw<{ ok: number }[]>`SELECT 1 AS ok`;

    expect(row?.ok).toBe(1);
    expect(await prisma.user.count()).toBeGreaterThanOrEqual(0);
  });
});
