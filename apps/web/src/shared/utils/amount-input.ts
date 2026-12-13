import { formatBRL, toCents } from '@repo/shared';

// 9 dígitos: até R$ 9.999.999,99, abaixo do teto da API
export const MAX_AMOUNT_DIGITS = 9;
const MAX_AMOUNT_CENTS = 10 ** MAX_AMOUNT_DIGITS - 1;

// "76000" → "760,00"; vazio continua vazio, para o formulário pedir o valor
export function digitsToAmount(digits: string): string {
  return digits === '' ? '' : formatBRL(Number(digits), { sign: 'none', withSymbol: false });
}

// Só os dígitos contam e entram pelos centavos ("123456" → "1.234,56")
export function formatTypedAmount(text: string): string {
  const digits = text.replace(/\D/g, '').replace(/^0+/, '').slice(0, MAX_AMOUNT_DIGITS);
  return digitsToAmount(digits);
}

// Soma ao valor do campo (vazio conta como zero), sem passar do limite de dígitos
export function addToAmount(amount: string, cents: number): string {
  const current = toCents(amount) ?? 0;
  return digitsToAmount(String(Math.min(Math.max(current, 0) + cents, MAX_AMOUNT_CENTS)));
}

const LEADING_MINUS = /^\s*[-−]/;

// Como o formatTypedAmount, mas o "−" do começo fica: saldo pode ser negativo
export function formatTypedSignedAmount(text: string): string {
  const amount = formatTypedAmount(text);
  return LEADING_MINUS.test(text) ? `−${amount}` : amount;
}
