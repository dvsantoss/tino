import { describe, expect, it } from 'vitest';

import type { TransactionListItem } from '@/domains/transactions/services/transactions';
import { groupStatementDays } from '@/domains/transactions/utils/statement-days';

function item(id: string, date: string): TransactionListItem {
  return {
    id,
    type: 'EXPENSE',
    amount: -100,
    date,
    description: id,
    note: null,
    category: { label: 'Lazer', color: '#D9779C' },
    account: { id: 'checking', name: 'Conta corrente' },
    toAccount: null,
    tags: [],
  };
}

describe('groupStatementDays', () => {
  it('agrupa por dia na ordem das linhas, com o total do resumo', () => {
    const days = groupStatementDays(
      [item('a', '2026-11-22'), item('b', '2026-11-21'), item('c', '2026-11-21')],
      [
        { date: '2026-11-22', total: -100 },
        { date: '2026-11-21', total: -50000 },
      ],
    );

    expect(days.map(({ date, total, items }) => [date, total, items.map((i) => i.id)])).toEqual([
      ['2026-11-22', -100, ['a']],
      ['2026-11-21', -50000, ['b', 'c']],
    ]);
  });

  it('junta num dia só as linhas de um dia cortado entre duas páginas', () => {
    const firstPage = [item('a', '2026-11-21')];
    const secondPage = [item('b', '2026-11-21'), item('c', '2026-11-20')];

    const days = groupStatementDays([...firstPage, ...secondPage], []);

    expect(days.map((day) => day.items.length)).toEqual([2, 1]);
  });

  it('deixa sem total o dia que não está no resumo', () => {
    expect(groupStatementDays([item('a', '2026-11-21')], [])[0]?.total).toBeNull();
  });
});
