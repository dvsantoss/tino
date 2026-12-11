import { formatDate, makeIsoDate, parseIsoDate, type IsoDate } from '@repo/shared';

import type { BudgetProgress } from '@/domains/budgets/services/budgets';
import type { ProgressSummary } from '@/domains/budgets/utils/budget-progress';

// viewBox 0 0 600 200, como o NetWorthChart; o zero fica em 195 e o topo da escala em 10
const WIDTH = 600;
const HEIGHT = 200;
const ZERO_Y = 195;
const PLOT_HEIGHT = 185;
// Folga acima do maior valor, para a linha do limite não colar no topo
const HEADROOM = 1.07;
const DATE_DAYS = [1, 8, 15, 22];

export type PaceTick = { label: string; top: string };

// Um ponto por dia, para o hover: até hoje é gasto; depois, gasto + comprometido
export type PacePoint = {
  day: number;
  date: IsoDate;
  isToday: boolean;
  kind: 'spent' | 'committed';
  total: number;
  ideal: number;
  x: number;
  y: number;
};
export type PaceDate = { date: IsoDate; label: string; isToday: boolean };

export type PaceChartData = {
  spent: string;
  area: string;
  committed: string;
  ideal: string;
  limit: string;
  today: string;
  limitTop: string;
  ticks: PaceTick[];
  dates: PaceDate[];
  points: PacePoint[];
};

const round = (value: number) => Math.round(value * 10) / 10;

// Passo "redondo" (1, 2 ou 5 × 10^n centavos, no mínimo R$ 1) para umas 4 marcas abaixo do topo
export function tickStep(max: number): number {
  const raw = max / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  const nice = [1, 2, 5, 10].find((factor) => factor * power >= raw / 1.5) ?? 10;
  return Math.max(nice * power, 100);
}

// Centavos → "4k", "2,5k" ou "500" (reais)
export function tickLabel(cents: number): string {
  const reais = cents / 100;
  if (reais < 1000) return String(reais);
  return `${String(reais / 1000).replace('.', ',')}k`;
}

export function buildPaceChart(
  progress: Pick<BudgetProgress, 'daily'>,
  summary: ProgressSummary,
): PaceChartData {
  const { phase, today, daysInMonth: days, budgeted } = summary;
  const { year, month } = parseIsoDate(summary.lastDay);
  const max = Math.max(budgeted, summary.spent + summary.committed, 1) * HEADROOM;
  const x = (day: number) => round((day / days) * WIDTH);
  const y = (value: number) => round(ZERO_Y - (value / max) * PLOT_HEIGHT);

  const byDay = new Map<number, number>();
  for (const { date, amount } of progress.daily) {
    const { day } = parseIsoDate(date);
    byDay.set(day, (byDay.get(day) ?? 0) + amount);
  }

  // O gasto vai até hoje (o mês inteiro no passado; nada no futuro)
  const lastSpentDay = phase === 'past' ? days : phase === 'current' ? parseIsoDate(today).day : 0;
  let total = 0;
  const points = [`M0 ${y(0)}`];
  for (let day = 1; day <= lastSpentDay; day += 1) {
    total += byDay.get(day) ?? 0;
    points.push(`L${x(day)} ${y(total)}`);
  }
  const spent = lastSpentDay > 0 ? points.join(' ') : '';
  const area = spent ? `${spent} L${x(lastSpentDay)} ${HEIGHT} L0 ${HEIGHT} Z` : '';

  // Comprometido: degrau no dia de cada lançamento, a partir do gasto de hoje
  const spentTotal = total;
  const steps: string[] = [];
  for (let day = lastSpentDay + 1; day <= days; day += 1) {
    const amount = byDay.get(day);
    if (!amount) continue;
    total += amount;
    steps.push(`H${x(day)} V${y(total)}`);
  }
  const committed = steps.length
    ? `M${x(lastSpentDay)} ${y(spentTotal)} ${steps.join(' ')} H${WIDTH}`
    : '';

  const step = tickStep(max);
  const ticks: PaceTick[] = [];
  for (let value = step; value < max; value += step) {
    ticks.push({ label: tickLabel(value), top: `${(y(value) / HEIGHT) * 100}%` });
  }

  const todayDay = phase === 'current' ? parseIsoDate(today).day : null;
  const dateDays = [...new Set([...DATE_DAYS, days])].filter(
    (day) => todayDay === null || Math.abs(day - todayDay) > 2 || day === todayDay,
  );
  if (todayDay !== null && !dateDays.includes(todayDay)) dateDays.push(todayDay);
  const dates = dateDays
    .sort((a, b) => a - b)
    .map((day) => {
      const date = makeIsoDate(year, month, day);
      return { date, label: formatDate(date, 'numericDayMonth'), isToday: day === todayDay };
    });

  let running = 0;
  const pacePoints = Array.from({ length: days }, (_, index): PacePoint => {
    const day = index + 1;
    running += byDay.get(day) ?? 0;
    return {
      day,
      date: makeIsoDate(year, month, day),
      isToday: day === todayDay,
      kind: day <= lastSpentDay ? 'spent' : 'committed',
      total: running,
      ideal: Math.round((budgeted * day) / days),
      x: x(day),
      y: y(running),
    };
  });

  return {
    spent,
    area,
    committed,
    ideal: `M0 ${y(0)} L${WIDTH} ${y(budgeted)}`,
    limit: `M0 ${y(budgeted)} H${WIDTH}`,
    today: todayDay === null ? '' : `M${x(todayDay)} 0 V${HEIGHT}`,
    limitTop: `${(y(budgeted) / HEIGHT) * 100}%`,
    ticks: ticks.reverse(),
    dates,
    points: pacePoints,
  };
}

// Dia mais próximo de uma posição horizontal (px) num gráfico de `width` px, entre 1 e `days`
export function nearestDay(offsetX: number, width: number, days: number): number {
  if (width <= 0) return 1;
  return Math.min(Math.max(Math.round((offsetX / width) * days), 1), days);
}
