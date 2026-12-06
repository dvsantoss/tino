export type SignDisplay = 'auto' | 'always' | 'none';

export type FormatBRLOptions = {
  /** auto: "−" só no negativo · always: "+" ou "−" · none: só o módulo */
  sign?: SignDisplay;
  withCents?: boolean;
  withSymbol?: boolean;
};

const MINUS = '\u2212'; // "−" tipográfico do design, não o hífen
const NBSP = '\u00A0'; // impede quebra de linha entre "R$" e o número

const AMOUNT = /^([-−+]?)\s*(?:R\$\s*)?([-−+]?)(\S+)$/;
const PLAIN_INTEGER = /^\d+$/;
const GROUPED_INTEGER = /^\d{1,3}(?:\.\d{3})+$/;
const COMMA_DECIMAL = /^([\d.]+),(\d{1,2})$/;
// Sem vírgula, ponto seguido de 1 ou 2 dígitos é decimal ("12.30"); de 3, é milhar ("1.234")
const DOT_DECIMAL = /^(\d+)\.(\d{1,2})$/;

/** Texto em reais ("R$ 1.234,56", "−12,30", "+760") → centavos inteiros; null se não for dinheiro */
export function toCents(text: string): number | null {
  const match = AMOUNT.exec(text.trim());
  if (!match) return null;
  const [, signBefore = '', signAfter = '', amount = ''] = match;
  if (signBefore && signAfter) return null;

  const decimal = COMMA_DECIMAL.exec(amount) ?? DOT_DECIMAL.exec(amount);
  const integerPart = decimal ? (decimal[1] ?? '') : amount;
  const fractionPart = decimal ? (decimal[2] ?? '') : '';
  if (!PLAIN_INTEGER.test(integerPart) && !GROUPED_INTEGER.test(integerPart)) return null;

  // Soma de inteiros: nunca passa por 0.29, que em ponto flutuante vira 28.999…
  const cents = Number(integerPart.replaceAll('.', '')) * 100 + Number(fractionPart.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents)) return null;

  const sign = signBefore || signAfter;
  const negative = sign !== '' && sign !== '+';
  return negative && cents !== 0 ? -cents : cents;
}

/** Centavos → "R$ 1.234,56", com sinal, centavos e símbolo opcionais */
export function formatBRL(
  cents: number,
  { sign = 'auto', withCents = true, withSymbol = true }: FormatBRLOptions = {},
): string {
  if (!Number.isSafeInteger(cents)) {
    throw new RangeError(`Valor em centavos deve ser inteiro: ${String(cents)}`);
  }

  const absolute = Math.abs(cents);
  // Sem centavos, arredonda ao real mais próximo, com ,50 para longe do zero
  const reais = withCents ? Math.floor(absolute / 100) : Math.floor((absolute + 50) / 100);
  const number = withCents
    ? `${groupThousands(reais)},${String(absolute % 100).padStart(2, '0')}`
    : groupThousands(reais);

  const showsZero = withCents ? absolute === 0 : reais === 0;
  const prefix =
    showsZero || sign === 'none' ? '' : cents < 0 ? MINUS : sign === 'always' ? '+' : '';

  return `${prefix}${withSymbol ? `R$${NBSP}` : ''}${number}`;
}

function groupThousands(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
