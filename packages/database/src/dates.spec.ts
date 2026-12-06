import { fromDbDate, toDbDate } from '@repo/shared';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { createTestClient, uniqueEmail } from './testing/test-client.js';

const prisma = createTestClient();
const originalTz = process.env.TZ;
let userId: string;
let accountId: string;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: { name: 'Teste', email: uniqueEmail('dates'), passwordHash: '!' },
  });
  userId = user.id;
  const account = await prisma.account.create({
    data: { userId, name: 'Conta', type: 'CHECKING' },
  });
  accountId = account.id;
});

afterEach(() => {
  process.env.TZ = originalTz;
});

afterAll(async () => {
  await prisma.transaction.deleteMany({ where: { userId } });
  await prisma.user.delete({ where: { id: userId } });
  await prisma.$disconnect();
});

describe('data de transação sem fuso', () => {
  it('continua sendo o mesmo dia gravando e lendo em fusos diferentes', async () => {
    process.env.TZ = 'America/Sao_Paulo'; // UTC−3
    const created = await prisma.transaction.create({
      data: {
        userId,
        accountId,
        type: 'EXPENSE',
        amount: -6860,
        date: toDbDate('2026-11-22'),
        description: 'Supermercado',
      },
    });

    process.env.TZ = 'Pacific/Kiritimati'; // UTC+14
    const read = await prisma.transaction.findUniqueOrThrow({ where: { id: created.id } });
    const [row] = await prisma.$queryRaw<{ date: string }[]>`
      SELECT date::text AS date FROM transactions WHERE id = ${created.id}::uuid`;

    expect(row?.date).toBe('2026-11-22');
    expect(fromDbDate(read.date)).toBe('2026-11-22');
  });

  it('mostra a armadilha: ler o dia pelo fuso local desloca a data', () => {
    process.env.TZ = 'America/Sao_Paulo';

    // new Date('YYYY-MM-DD') é meia-noite UTC, que em São Paulo ainda é o dia anterior
    expect(new Date('2026-11-22').getDate()).toBe(21);
    expect(fromDbDate(toDbDate('2026-11-22'))).toBe('2026-11-22');
  });
});
