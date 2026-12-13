import { tickStep } from '@/domains/budgets/utils/pace-chart';

export type TrendTick = { value: number; label: string };

// Centavos; min é 0 quando não há valor negativo
export type TrendScale = { min: number; max: number; ticks: TrendTick[] };

// Janela toda zerada: escala de 0 a R$ 1.000
const EMPTY_STEP = 25000;

// Centavos → "8k", "2,5k", "500", "1,2M" ou "−2k" (reais)
export function axisLabel(cents: number): string {
  const reais = Math.abs(cents) / 100;
  const sign = cents < 0 ? '−' : '';
  const decimal = (value: number) => String(value).replace('.', ',');
  if (reais >= 1_000_000) return `${sign}${decimal(Math.round(reais / 100_000) / 10)}M`;
  if (reais >= 1000) return `${sign}${decimal(reais / 1000)}k`;
  return `${sign}${reais}`;
}

// Topo e fundo em múltiplos de um passo redondo; as marcas são os múltiplos diferentes de zero
export function trendScale(values: number[]): TrendScale {
  const highest = Math.max(0, ...values);
  const lowest = Math.min(0, ...values);
  const range = highest - lowest;
  const step = range === 0 ? EMPTY_STEP : tickStep(range);
  const max = range === 0 ? EMPTY_STEP * 4 : Math.ceil(highest / step) * step;
  const min = Math.floor(lowest / step) * step;

  const ticks: TrendTick[] = [];
  for (let value = max; value >= min; value -= step) {
    if (value !== 0) ticks.push({ value, label: axisLabel(value) });
  }
  return { min, max, ticks };
}

// Posição de 0 (fundo) a 100 (topo) de um valor na escala
export function toPercent(value: number, { min, max }: TrendScale): number {
  return ((value - min) / (max - min)) * 100;
}
