import { dayOfWeek, formatBRL, formatDate, parseIsoDate, type IsoDate } from '@repo/shared';

import type { DashboardDaily } from '@/domains/dashboard/services/dashboard';

export type IntensityLevel = 0 | 1 | 2 | 3 | 4;

export type CalendarDay = {
  date: IsoDate;
  day: number;
  // past = até o "hoje" da API, inclusive
  phase: 'past' | 'future';
  amount: number;
  // null no futuro: dia futuro não tem tom
  level: IntensityLevel | null;
};

export type SpendingCalendar = {
  // Semanas de domingo a sábado; null fora do mês
  weeks: (CalendarDay | null)[][];
  // Centavos por dia passado; null sem dia passado (mês futuro)
  average: number | null;
  // Algum dia do mês, passado ou futuro, com despesa
  hasExpense: boolean;
};

const WEEK = 7;
const LEVELS = 4;

// Tom pela posição do valor entre os dias com gasto: cada tom fica com cerca de 1/4 deles
export function intensityLevels(amounts: number[]): IntensityLevel[] {
  const spent = amounts.filter((amount) => amount > 0);
  return amounts.map((amount) => {
    if (amount <= 0) return 0;
    // Empate fica com a posição mais alta: valores iguais têm o mesmo tom
    const rank = spent.filter((other) => other <= amount).length;
    return Math.ceil((LEVELS * rank) / spent.length) as IntensityLevel;
  });
}

export function buildSpendingCalendar({ days, today }: DashboardDaily): SpendingCalendar {
  const past = days.filter((item) => item.date <= today);
  const levels = intensityLevels(past.map((item) => item.amount));

  const cells: (CalendarDay | null)[] = days.map((item, index) => {
    const isPast = item.date <= today;
    return {
      date: item.date,
      day: parseIsoDate(item.date).day,
      phase: isPast ? 'past' : 'future',
      amount: item.amount,
      level: isPast ? levels[index]! : null,
    };
  });
  const first = days[0];
  const leading = first ? dayOfWeek(first.date) : 0;
  const padded = [...Array<null>(leading).fill(null), ...cells];
  while (padded.length % WEEK !== 0) padded.push(null);

  const weeks: (CalendarDay | null)[][] = [];
  for (let start = 0; start < padded.length; start += WEEK) {
    weeks.push(padded.slice(start, start + WEEK));
  }

  const pastTotal = past.reduce((total, item) => total + item.amount, 0);
  return {
    weeks,
    average: past.length > 0 ? Math.round(pastTotal / past.length) : null,
    hasExpense: days.some((item) => item.amount > 0),
  };
}

function dayStatus({ phase, amount }: CalendarDay): string {
  if (phase === 'future') return amount > 0 ? `${formatBRL(amount)} previsto` : 'ainda vai chegar';
  return amount > 0 ? formatBRL(amount) : 'sem gastos';
}

// "05/11 · R$ 1.650,00"
export function dayTooltip(day: CalendarDay): string {
  return `${formatDate(day.date, 'numericDayMonth')} · ${dayStatus(day)}`;
}

// Leitor de tela: "5 de novembro, R$ 1.650,00"
export function dayLabel(day: CalendarDay): string {
  return `${formatDate(day.date, 'longDay')}, ${dayStatus(day)}`;
}
