import { formatBRL } from '@repo/shared';

// Premissas da simulação ilustrativa das telas de entrada (conteúdo do design, não dado do usuário)
export const INITIAL_DEPOSIT = 100_000;
export const MONTHLY_DEPOSIT = 20_000;
export const MONTHLY_RATE = 0.008;
export const MONTHS = 120;

export const MONTHLY_RATE_LABEL = '0,8% ao mês';

// Valor futuro com aporte mensal, em centavos inteiros
export function balanceAt(month: number): number {
  const growth = (1 + MONTHLY_RATE) ** month;
  return Math.round(INITIAL_DEPOSIT * growth + (MONTHLY_DEPOSIT * (growth - 1)) / MONTHLY_RATE);
}

export function savedAt(month: number): number {
  return INITIAL_DEPOSIT + MONTHLY_DEPOSIT * month;
}

export type OdometerChar = { char: string; isDigit: boolean; isLeadingZero: boolean };

// Largura fixa (00.000,00) para os dígitos não pularem; os zeros à esquerda ficam apagados
const ODOMETER_TEMPLATE = '00.000,00';

export function odometerChars(cents: number): OdometerChar[] {
  const text = formatBRL(cents, { withSymbol: false });
  const padded =
    ODOMETER_TEMPLATE.slice(0, Math.max(0, ODOMETER_TEMPLATE.length - text.length)) + text;

  let leading = true;
  return [...padded].map((char, index) => {
    const isDigit = /\d/.test(char);
    if ((isDigit && char !== '0') || char === ',') leading = false;
    // Os centavos nunca apagam, nem em 0,00
    const isLeadingZero = leading && index < padded.length - 3;
    return { char, isDigit, isLeadingZero };
  });
}

const CHART_WIDTH = 600;
const CHART_BASELINE = 88;
const CHART_HEIGHT = 84;

export type ChartPaths = { balance: string; saved: string; area: string };

// Caminhos do SVG (viewBox 600 × 90) até o mês atual, na escala do mês final
export function chartPaths(month: number): ChartPaths {
  const max = balanceAt(MONTHS);
  const x = (index: number) => ((index / MONTHS) * CHART_WIDTH).toFixed(1);
  const y = (cents: number) => (CHART_BASELINE - (cents / max) * CHART_HEIGHT).toFixed(1);

  const balance: string[] = [];
  const saved: string[] = [];
  for (let index = 0; index <= month; index++) {
    const command = index === 0 ? 'M' : 'L';
    balance.push(`${command}${x(index)} ${y(balanceAt(index))}`);
    saved.push(`${command}${x(index)} ${y(savedAt(index))}`);
  }

  const curve = balance.join(' ');
  return { balance: curve, saved: saved.join(' '), area: `${curve} L${x(month)} 90 L0 90 Z` };
}
