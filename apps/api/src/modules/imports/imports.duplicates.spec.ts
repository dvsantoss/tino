import { CATEGORY_COLORS, toDbDate } from '@repo/shared';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

import { findExistingDuplicates } from '@modules/imports/imports.duplicates.js';
import { prisma } from '@shared/database/prisma.js';

const email = `imports-duplicates-${crypto.randomUUID()}@test.local`;

describe('findExistingDuplicates', () => {
  let userId: string;
  let checkingId: string;
  let reserveId: string;

  beforeEach(async () => {
    userId = (await prisma.user.create({ data: { name: 'Ana', email, passwordHash: 'x' } })).id;
    checkingId = (
      await prisma.account.create({ data: { userId, name: 'Conta', type: 'CHECKING' } })
    ).id;
    reserveId = (
      await prisma.account.create({ data: { userId, name: 'Reserva', type: 'SAVINGS' } })
    ).id;
    const { id: categoryId } = await prisma.category.create({
      data: { userId, name: 'Mercado', type: 'EXPENSE', color: CATEGORY_COLORS.food },
    });
    await prisma.transaction.create({
      data: {
        userId,
        accountId: checkingId,
        categoryId,
        type: 'EXPENSE',
        amount: -6860,
        date: toDbDate('2026-11-10'),
        description: 'Mercado São Jorge',
      },
    });
  });

  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email } });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  const row = { date: '2026-11-10', amount: -6860, description: 'Mercado São Jorge' };

  it('acha a igual sem diferenciar acento, maiúscula ou espaços extras', async () => {
    const rows = [row, { ...row, description: '  MERCADO   sao jorge ' }];
    expect(await findExistingDuplicates(userId, checkingId, rows)).toEqual([0, 1]);
  });

  it('valor com outro sinal, outra data ou outra descrição não é duplicada', async () => {
    const rows = [
      { ...row, amount: 6860 },
      { ...row, date: '2026-11-11' },
      { ...row, description: 'Mercado Central' },
    ];
    expect(await findExistingDuplicates(userId, checkingId, rows)).toEqual([]);
  });

  it('outra conta não é duplicada', async () => {
    expect(await findExistingDuplicates(userId, reserveId, [row])).toEqual([]);
  });

  it('sem linhas, não consulta nada', async () => {
    expect(await findExistingDuplicates(userId, checkingId, [])).toEqual([]);
  });
});
