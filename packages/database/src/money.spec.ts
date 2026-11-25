import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { NonIntegerMoneyError } from './money-guard.js';
import { createTestClient, uniqueEmail } from './testing/test-client.js';

const prisma = createTestClient();
let userId: string;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: { name: 'Teste', email: uniqueEmail('money'), passwordHash: '!' },
  });
  userId = user.id;
});

afterAll(async () => {
  await prisma.transaction.deleteMany({ where: { userId } });
  await prisma.user.delete({ where: { id: userId } });
  await prisma.$disconnect();
});

describe('dinheiro em centavos', () => {
  it('guarda o valor como inteiro de centavos', async () => {
    const account = await prisma.account.create({
      data: { userId, name: 'Conta', type: 'CHECKING', initialBalance: 123456 },
    });

    expect(account.initialBalance).toBe(123456);
  });

  it('recusa valor com casas decimais em vez de truncar', async () => {
    await expect(
      prisma.account.create({
        data: { userId, name: 'Conta', type: 'CHECKING', initialBalance: 10.5 },
      }),
    ).rejects.toThrow(NonIntegerMoneyError);
  });

  it('recusa casas decimais também em escrita em lote e em atualização', async () => {
    const account = await prisma.account.create({
      data: { userId, name: 'Conta', type: 'CHECKING' },
    });
    const tx = { userId, accountId: account.id, type: 'EXPENSE' as const, date: new Date() };

    await expect(
      prisma.transaction.createMany({
        data: [
          { ...tx, amount: -1000, description: 'ok' },
          { ...tx, amount: -0.5, description: 'x' },
        ],
      }),
    ).rejects.toThrow(NonIntegerMoneyError);
    await expect(
      prisma.account.update({
        where: { id: account.id },
        data: { initialBalance: { increment: 1.5 } },
      }),
    ).rejects.toThrow(NonIntegerMoneyError);
    expect(await prisma.transaction.count({ where: { userId } })).toBe(0);
  });
});
