import { addMonths, makeIsoDate, parseIsoDate } from '@repo/shared';

import {
  FOOD_BY_MONTH,
  LAST_SIX_MONTHS,
  MONTHLY_EXPENSE,
  MONTHLY_INCOME,
  RESERVE_TRANSFERS_HISTORY,
  SALARY,
} from './fixtures.js';
import {
  CURRENT_MONTH_EXPENSES,
  CURRENT_MONTH_INCOMES,
  CURRENT_MONTH_TRANSFERS,
} from './current-month.js';
import { sumBy, type PlannedExpense, type PlannedMonth } from './plan.js';

const HISTORY_MONTHS = 11;

// Valor de uma categoria no mês i (0 = 11 meses atrás); antes dos 6 últimos repete o primeiro
function categoryValue(category: string, index: number): number {
  const series = LAST_SIX_MONTHS[category];
  if (!series) throw new Error(`Categoria sem série: ${category}`);
  return series[Math.max(0, index - 6)] ?? 0;
}

// Divide um total em partes proporcionais aos pesos; a última leva o resto, para somar exato
function split(total: number, weights: number[]): number[] {
  const weightSum = weights.reduce((a, b) => a + b, 0);
  const parts = weights.map((w) => Math.floor((total * w) / weightSum / 10) * 10);
  parts[parts.length - 1] = total - parts.slice(0, -1).reduce((a, b) => a + b, 0);
  return parts;
}

function historyExpenses(index: number): PlannedExpense[] {
  const food = FOOD_BY_MONTH[index] ?? 0;
  const [market = 0, restaurants = 0, delivery = 0] = split(food, [60, 23, 17]);
  const housing = categoryValue('Moradia', index);
  const subscriptions = categoryValue('Assinaturas', index);
  const leisure = categoryValue('Lazer', index);
  const transport = categoryValue('Transporte', index);
  const health = categoryValue('Saúde', index);
  const other =
    (MONTHLY_EXPENSE[index] ?? 0) - food - housing - subscriptions - leisure - transport - health;
  if (other <= 0) throw new Error(`"Outros" ficaria sem valor no mês ${index}`);

  const many = (
    category: string,
    description: string,
    account: PlannedExpense['account'],
    total: number,
    days: number[],
  ) =>
    split(
      total,
      days.map(() => 1),
    ).map((amount, i) => ({
      day: days[i] ?? 1,
      category,
      description,
      account,
      amount,
    }));

  return [
    { day: 5, category: 'Moradia', description: 'Aluguel', account: 'checking', amount: 140000 },
    { day: 5, category: 'Moradia', description: 'Condomínio', account: 'checking', amount: 18000 },
    {
      day: 5,
      category: 'Moradia',
      description: 'Conta de luz',
      account: 'checking',
      amount: housing - 158000,
    },
    ...many('Mercado', 'Supermercado', 'checking', market, [6, 13, 20, 27]),
    ...many('Restaurantes', 'Restaurante', 'card', restaurants, [9, 16, 23]),
    ...many('Delivery', 'Delivery', 'card', delivery, [4, 11, 18, 25]),
    { day: 10, category: 'Assinaturas', description: 'Academia', account: 'card', amount: 8990 },
    {
      day: 10,
      category: 'Assinaturas',
      description: 'Streaming',
      account: 'digital',
      amount: subscriptions - 8990,
    },
    ...many('Lazer', 'Cinema e passeios', 'card', leisure, [12, 26]),
    {
      day: 14,
      category: 'Transporte',
      description: 'Combustível',
      account: 'card',
      amount: Math.round(transport * 0.6),
    },
    {
      day: 21,
      category: 'Transporte',
      description: 'Corrida por app',
      account: 'card',
      amount: transport - Math.round(transport * 0.6),
    },
    { day: 19, category: 'Saúde', description: 'Farmácia', account: 'digital', amount: health },
    {
      day: 24,
      category: 'Outros',
      description: 'Compras diversas',
      account: 'wallet',
      amount: other,
    },
  ];
}

const spentOn = (expenses: PlannedExpense[], account: PlannedExpense['account']) =>
  sumBy(
    expenses.filter((e) => e.account === account),
    (e) => e.amount,
  );

/**
 * Os 12 meses do seed, do mais antigo ao atual.
 * Conta digital e carteira recebem por mês o que gastaram; a fatura do cartão é paga no dia 8 do mês seguinte.
 */
export function buildMonths(current: { year: number; month: number }): PlannedMonth[] {
  const months: PlannedMonth[] = [];

  for (let index = 0; index <= HISTORY_MONTHS; index++) {
    const { year, month } = parseIsoDate(
      addMonths(makeIsoDate(current.year, current.month, 1), index - HISTORY_MONTHS),
    );
    const isCurrent = index === HISTORY_MONTHS;

    const expenses = isCurrent ? CURRENT_MONTH_EXPENSES : historyExpenses(index);
    const extraIncome = (MONTHLY_INCOME[index] ?? 0) - SALARY;
    const incomes = isCurrent
      ? CURRENT_MONTH_INCOMES
      : [
          {
            day: 5,
            category: 'Salário',
            description: 'Salário',
            account: 'checking' as const,
            amount: SALARY,
          },
          ...(extraIncome > 0
            ? [
                {
                  day: 15,
                  category: 'Freelas',
                  description: 'Freela',
                  account: 'checking' as const,
                  amount: extraIncome,
                },
              ]
            : []),
        ];

    const previous = months[index - 1];
    const transfers = [
      {
        day: 2,
        from: 'checking' as const,
        to: 'digital' as const,
        amount: spentOn(expenses, 'digital'),
        description: 'Transferência para a conta digital',
      },
      {
        day: 3,
        from: 'checking' as const,
        to: 'wallet' as const,
        amount: spentOn(expenses, 'wallet'),
        description: 'Saque',
      },
      ...(previous
        ? [
            {
              day: 8,
              from: 'checking' as const,
              to: 'card' as const,
              amount: spentOn(previous.expenses, 'card'),
              description: 'Pagamento da fatura do cartão',
            },
          ]
        : []),
      ...(isCurrent
        ? CURRENT_MONTH_TRANSFERS
        : [
            {
              day: 16,
              from: 'checking' as const,
              to: 'reserve' as const,
              amount: RESERVE_TRANSFERS_HISTORY[index] ?? 0,
              description: 'Para reserva de emergência',
            },
          ]),
    ];

    months.push({ year, month, expenses, incomes, transfers });
  }

  return months;
}
