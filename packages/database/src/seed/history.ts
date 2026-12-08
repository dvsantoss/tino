import { addMonths, makeIsoDate, parseIsoDate } from '@repo/shared';

import {
  type AccountKey,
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

type Entry = {
  description: string;
  account: AccountKey;
  day: number;
  weight: number;
  category?: string;
};

// Catálogos que se revezam mês a mês, para o histórico não repetir os mesmos lançamentos
const LEISURE: Entry[] = [
  { description: 'Cinema', account: 'card', day: 6, weight: 3 },
  { description: 'Bar com amigos', account: 'card', day: 13, weight: 5 },
  { description: 'Livro', account: 'card', day: 9, weight: 2 },
  { description: 'Passeio no parque', account: 'wallet', day: 20, weight: 1 },
  { description: 'App de jogo', account: 'card', day: 2, weight: 1 },
  { description: 'Museu', account: 'wallet', day: 27, weight: 2 },
];
const SHOW: Entry = {
  description: 'Ingresso de show',
  account: 'card',
  day: 18,
  weight: 8,
  category: 'Shows e eventos',
};
const TRANSPORT_EXTRA: Entry[] = [
  { description: 'Pedágio', account: 'card', day: 25, weight: 1 },
  { description: 'Lava-rápido', account: 'card', day: 26, weight: 2 },
  {
    description: 'Recarga do cartão de transporte',
    account: 'digital',
    day: 1,
    weight: 3,
  },
];
const MARKET_EXTRA: Entry[] = [
  { description: 'Feira', account: 'wallet', day: 10, weight: 1 },
  { description: 'Atacado', account: 'checking', day: 2, weight: 4 },
  { description: 'Hortifruti', account: 'wallet', day: 23, weight: 1 },
];
const DELIVERY: Entry[] = [
  { description: 'Pizza', account: 'card', day: 4, weight: 3 },
  { description: 'Lanche', account: 'card', day: 11, weight: 2 },
  { description: 'Delivery jantar', account: 'card', day: 18, weight: 3 },
  { description: 'Açaí', account: 'card', day: 25, weight: 1 },
  { description: 'Sushi', account: 'card', day: 15, weight: 4 },
  { description: 'Hambúrguer', account: 'card', day: 28, weight: 2 },
];
const OTHERS: Entry[] = [
  { description: 'Roupas', account: 'card', day: 11, weight: 5 },
  { description: 'Presente', account: 'card', day: 14, weight: 3 },
  { description: 'Eletrônicos', account: 'card', day: 19, weight: 8 },
  { description: 'Corte de cabelo', account: 'wallet', day: 24, weight: 1 },
  { description: 'Lavanderia', account: 'wallet', day: 16, weight: 1 },
  { description: 'Papelaria', account: 'wallet', day: 8, weight: 1 },
  { description: 'Manutenção da casa', account: 'checking', day: 22, weight: 6 },
  { description: 'Pet shop', account: 'card', day: 27, weight: 2 },
];

// `count` itens do catálogo a partir de uma posição que anda a cada mês
function rotate(entries: Entry[], index: number, count: number): Entry[] {
  return Array.from({ length: count }, (_, i) => entries[(index * 2 + i) % entries.length]!);
}

// Reparte o total da categoria entre os lançamentos; o peso muda com o mês para os valores variarem
function spread(category: string, total: number, entries: Entry[], index: number) {
  const amounts = split(
    total,
    entries.map((e, i) => e.weight * (4 + ((index * 5 + i * 3) % 5))),
  );
  return entries.map((e, i): PlannedExpense => ({
    day: e.day,
    category: e.category ?? category,
    description: e.description,
    account: e.account,
    amount: amounts[i] ?? 0,
  }));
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

  const weekly = (description: string, account: AccountKey, days: number[], weight: number) =>
    days.map((day): Entry => ({ description, account, day, weight }));

  return [
    { day: 5, category: 'Moradia', description: 'Aluguel', account: 'checking', amount: 140000 },
    { day: 5, category: 'Moradia', description: 'Condomínio', account: 'checking', amount: 18000 },
    ...spread(
      'Moradia',
      housing - 158000,
      [
        { description: 'Conta de luz', account: 'checking', day: 5, weight: 3 },
        { description: 'Conta de água', account: 'checking', day: 12, weight: 1 },
      ],
      index,
    ),
    { day: 10, category: 'Assinaturas', description: 'Academia', account: 'card', amount: 8990 },
    ...spread(
      'Assinaturas',
      subscriptions - 8990,
      [
        { description: 'Streaming', account: 'digital', day: 10, weight: 3 },
        { description: 'App de música', account: 'digital', day: 18, weight: 2 },
      ],
      index,
    ),
    ...spread(
      'Lazer',
      leisure,
      [...rotate(LEISURE, index, 3), ...(index % 3 === 1 ? [SHOW] : [])],
      index,
    ),
    ...spread(
      'Transporte',
      transport,
      [
        ...weekly('Combustível', 'card', [3, 17], 6),
        ...weekly('Corrida por app', 'card', [8, 22], 2),
        { description: 'Estacionamento', account: 'card', day: 12, weight: 1 },
        ...rotate(TRANSPORT_EXTRA, index, 1),
      ],
      index,
    ),
    ...spread(
      'Saúde',
      health,
      [
        ...weekly('Farmácia', 'digital', [7, 21], 2),
        health >= 20000
          ? { description: 'Consulta', account: 'checking', day: 15, weight: 8 }
          : { description: 'Vitaminas', account: 'digital', day: 26, weight: 1 },
      ],
      index,
    ),
    ...spread(
      'Mercado',
      market,
      [
        ...weekly('Supermercado', 'checking', [6, 13, 20, 27], 5),
        ...rotate(MARKET_EXTRA, index, 1),
      ],
      index,
    ),
    ...spread(
      'Restaurantes',
      restaurants,
      [
        ...weekly('Restaurante', 'card', [9, 23], 4),
        { description: 'Padaria', account: 'wallet', day: 4, weight: 1 },
        { description: 'Café', account: 'wallet', day: 16, weight: 1 },
      ],
      index,
    ),
    ...spread('Delivery', delivery, rotate(DELIVERY, index, 4), index),
    ...spread('Outros', other, rotate(OTHERS, index, 4), index),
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
