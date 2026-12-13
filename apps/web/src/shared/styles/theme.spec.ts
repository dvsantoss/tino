import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const STYLES_DIR = fileURLToPath(new URL('.', import.meta.url));
const SRC_DIR = join(STYLES_DIR, '..', '..');
const TOKENS_FILE = join(STYLES_DIR, 'globals.css');

const HEX = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/i;

// Tabela "Cores" da spec, com o Cinza de apoio já escurecido (Dúvida 3)
const SPEC_COLORS = {
  ink: '#16181D',
  paper: '#F2F1EE',
  mist: '#C8C4BA',
  muted: '#66635D',
  prose: '#45433E',
  line: '#D6D2C8',
  positive: '#17794A',
  alert: '#B4411A',
  surface: '#E8E6E0',
  'surface-active': '#E2DFD7',
  caution: '#9A5B0B',
  // Só desenho (miolo da moeda): fica fora dos pares de texto
  hatch: '#A39E92',
} as const;

type ColorToken = keyof typeof SPEC_COLORS;

// [texto, fundo]: os únicos pares de texto permitidos; os de fora ficam abaixo de 4,5:1
const TEXT_PAIRS: [ColorToken, ColorToken][] = [
  ['ink', 'paper'],
  ['ink', 'surface'],
  ['ink', 'surface-active'],
  ['paper', 'ink'],
  ['muted', 'paper'],
  ['muted', 'surface'],
  ['prose', 'paper'],
  ['prose', 'surface'],
  ['positive', 'paper'],
  ['alert', 'paper'],
  ['caution', 'paper'],
  ['alert', 'surface'],
];

function readThemeColors(): Map<string, string> {
  const css = readFileSync(TOKENS_FILE, 'utf8');
  const colors = new Map<string, string>();
  for (const [, name = '', hex = ''] of css.matchAll(/--color-([a-z-]+):\s*(#[0-9a-f]{6})\b/gi)) {
    colors.set(name, hex.toUpperCase());
  }
  return colors;
}

// Luminância relativa da WCAG 2.x
function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (lighter + 0.05) / (darker + 0.05);
}

describe('tokens de cor', () => {
  const colors = readThemeColors();

  it('são exatamente os da spec', () => {
    expect(Object.fromEntries(colors)).toEqual(SPEC_COLORS);
  });

  it.each(TEXT_PAIRS)('%s sobre %s tem contraste de pelo menos 4,5:1', (text, background) => {
    expect(contrast(SPEC_COLORS[text], SPEC_COLORS[background])).toBeGreaterThanOrEqual(4.5);
  });
});

// Tinta com transparência sobre Papel, como o navegador compõe `bg-ink/32`
function tint(alpha: number): string {
  const channel = (start: number) => {
    const [ink, paper] = [SPEC_COLORS.ink, SPEC_COLORS.paper].map((hex) =>
      parseInt(hex.slice(start, start + 2), 16),
    ) as [number, number];
    return Math.round(ink * alpha + paper * (1 - alpha))
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(1)}${channel(3)}${channel(5)}`;
}

// Tons do calendário de gastos: número em Tinta até o 3 e em Papel no 4
describe('tons de tinta', () => {
  it.each([
    ['ink', 0.06],
    ['ink', 0.16],
    ['ink', 0.32],
    ['paper', 0.62],
  ] as const)('%s sobre tinta a %s tem contraste de pelo menos 4,5:1', (text, alpha) => {
    expect(contrast(SPEC_COLORS[text], tint(alpha))).toBeGreaterThanOrEqual(4.5);
  });
});

describe('hex solto', () => {
  it('só aparece no arquivo de tokens', () => {
    const offenders: string[] = [];

    for (const entry of readdirSync(SRC_DIR, { recursive: true, encoding: 'utf8' })) {
      const file = join(SRC_DIR, entry);
      // O manifest é lido fora do CSS, então não pode usar as variáveis de cor
      if (
        !/\.(ts|tsx|css)$/.test(entry) ||
        /\.spec\.tsx?$/.test(entry) ||
        file === TOKENS_FILE ||
        entry === 'app/manifest.ts'
      ) {
        continue;
      }
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, index) => {
          if (HEX.test(line))
            offenders.push(`${relative(SRC_DIR, file)}:${index + 1}  ${line.trim()}`);
        });
    }

    expect(offenders).toEqual([]);
  });
});
