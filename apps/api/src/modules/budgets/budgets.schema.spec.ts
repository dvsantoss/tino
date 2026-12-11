import { BUDGET_MESSAGES, MAX_BUDGET_AMOUNT } from '@repo/shared';
import { describe, expect, it } from 'vitest';
import type { ZodType } from 'zod';

import {
  copyBudgetsSchema,
  monthQuerySchema,
  monthsSummaryQuerySchema,
  saveBudgetsSchema,
} from '@modules/budgets/budgets.schema.js';

const FOOD = '0192f2c0-0000-7000-8000-000000000001';
const HOME = '0192f2c0-0000-7000-8000-000000000002';

function errorOf(schema: ZodType, input: unknown): string | undefined {
  const result = schema.safeParse(input);
  return result.success ? undefined : result.error.issues[0]?.message;
}

const save = (budgets: unknown[], month = '2026-11') => ({ months: [{ month, budgets }] });

describe('saveBudgetsSchema', () => {
  it('aceita um mês com orçamentos e um mês vazio', () => {
    const input = {
      months: [
        { month: '2026-11', budgets: [{ categoryId: FOOD, amount: 90000 }] },
        { month: '2026-12', budgets: [] },
      ],
    };
    expect(saveBudgetsSchema.parse(input)).toEqual(input);
  });

  it.each([
    [0, BUDGET_MESSAGES.amountRequired],
    [-100, BUDGET_MESSAGES.amountRequired],
    [10.5, BUDGET_MESSAGES.amountInvalid],
    ['900', BUDGET_MESSAGES.amountInvalid],
    [MAX_BUDGET_AMOUNT + 1, BUDGET_MESSAGES.amountTooLarge],
  ])('recusa o valor %s', (amount, message) => {
    expect(errorOf(saveBudgetsSchema, save([{ categoryId: FOOD, amount }]))).toBe(message);
  });

  it('aceita o valor máximo', () => {
    expect(
      errorOf(saveBudgetsSchema, save([{ categoryId: FOOD, amount: MAX_BUDGET_AMOUNT }])),
    ).toBe(undefined);
  });

  it('recusa valor ausente', () => {
    expect(errorOf(saveBudgetsSchema, save([{ categoryId: FOOD }]))).toBe(
      BUDGET_MESSAGES.amountRequired,
    );
  });

  it('recusa a mesma categoria duas vezes no mês', () => {
    const budgets = [
      { categoryId: FOOD, amount: 100 },
      { categoryId: FOOD, amount: 200 },
    ];
    expect(errorOf(saveBudgetsSchema, save(budgets))).toBe(BUDGET_MESSAGES.categoryRepeated);
  });

  it('aceita a mesma categoria em meses diferentes', () => {
    const budget = { categoryId: FOOD, amount: 100 };
    const input = {
      months: [
        { month: '2026-11', budgets: [budget] },
        { month: '2026-12', budgets: [budget] },
      ],
    };
    expect(errorOf(saveBudgetsSchema, input)).toBe(undefined);
  });

  it('recusa o mesmo mês duas vezes', () => {
    const input = {
      months: [save([]).months[0], save([{ categoryId: HOME, amount: 1 }]).months[0]],
    };
    expect(errorOf(saveBudgetsSchema, input)).toBe(BUDGET_MESSAGES.monthRepeated);
  });

  it('recusa nenhum mês e mais de 12', () => {
    expect(errorOf(saveBudgetsSchema, { months: [] })).toBe(BUDGET_MESSAGES.monthCountInvalid);
    const months = Array.from({ length: 13 }, (_, i) => ({
      month: `2027-${String((i % 12) + 1).padStart(2, '0')}`,
      budgets: [],
    }));
    expect(errorOf(saveBudgetsSchema, { months })).toBe(BUDGET_MESSAGES.monthCountInvalid);
  });

  it('recusa mês e categoria malformados', () => {
    expect(errorOf(saveBudgetsSchema, save([], '2026-13'))).toBe(BUDGET_MESSAGES.monthInvalid);
    expect(errorOf(saveBudgetsSchema, save([{ categoryId: 'x', amount: 1 }]))).toBe(
      BUDGET_MESSAGES.categoryNotFound,
    );
  });

  it('descarta campos extras, como um userId', () => {
    const parsed = saveBudgetsSchema.parse({
      userId: 'outro',
      months: [{ month: '2026-11', budgets: [{ categoryId: FOOD, amount: 1, userId: 'outro' }] }],
    });
    expect(parsed).toEqual(save([{ categoryId: FOOD, amount: 1 }]));
  });
});

describe('consultas', () => {
  it('lê o mês da query', () => {
    expect(monthQuerySchema.parse({ month: '2026-11' })).toEqual({ month: '2026-11' });
    expect(errorOf(monthQuerySchema, { month: '2026-11-01' })).toBe(BUDGET_MESSAGES.monthInvalid);
    expect(errorOf(monthQuerySchema, {})).toBe(BUDGET_MESSAGES.monthInvalid);
  });

  it('lê o resumo de 1 a 12 meses, com a quantidade em texto', () => {
    expect(monthsSummaryQuerySchema.parse({ from: '2026-12', count: '12' })).toEqual({
      from: '2026-12',
      count: 12,
    });
    for (const count of ['0', '13', '1.5', 'abc']) {
      expect(errorOf(monthsSummaryQuerySchema, { from: '2026-12', count })).toBe(
        BUDGET_MESSAGES.monthCountInvalid,
      );
    }
  });
});

describe('copyBudgetsSchema', () => {
  it('aceita destinos entre os 12 meses seguintes e não substitui por padrão', () => {
    expect(copyBudgetsSchema.parse({ from: '2026-11', to: ['2026-12', '2027-11'] })).toEqual({
      from: '2026-11',
      to: ['2026-12', '2027-11'],
      replace: false,
    });
  });

  it.each([['2026-11'], ['2026-10'], ['2027-12']])('recusa o destino %s', (month) => {
    expect(errorOf(copyBudgetsSchema, { from: '2026-11', to: [month] })).toBe(
      BUDGET_MESSAGES.copyTargetOutOfRange,
    );
  });

  it('recusa nenhum destino e destino repetido', () => {
    expect(errorOf(copyBudgetsSchema, { from: '2026-11', to: [] })).toBe(
      BUDGET_MESSAGES.copyTargetsRequired,
    );
    expect(errorOf(copyBudgetsSchema, { from: '2026-11', to: ['2026-12', '2026-12'] })).toBe(
      BUDGET_MESSAGES.monthRepeated,
    );
  });
});
