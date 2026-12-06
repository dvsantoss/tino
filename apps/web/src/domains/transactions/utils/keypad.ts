import { formatBRL, toCents } from '@repo/shared';

export const BACKSPACE_KEY = '⌫';

export const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', BACKSPACE_KEY];

// 9 dígitos: até R$ 9.999.999,99, abaixo do teto da API
const MAX_DIGITS = 9;

// Dígitos de centavos sem zeros à esquerda ("76000" = R$ 760,00); vazio é nenhum valor
export function pressKey(digits: string, key: string): string {
  if (key === BACKSPACE_KEY) return digits.slice(0, -1);
  const next = (digits + key).replace(/^0+/, '');
  return next.length > MAX_DIGITS ? digits : next;
}

// "76000" → "760,00"; vazio continua vazio, para o formulário pedir o valor
export function digitsToAmount(digits: string): string {
  return digits === '' ? '' : formatBRL(Number(digits), { sign: 'none', withSymbol: false });
}

// O caminho inverso, para o teclado continuar do valor que já está no formulário
export function amountToDigits(amount: string): string {
  const cents = toCents(amount);
  return cents === null || cents <= 0 ? '' : String(cents);
}

export function pressKeyOnAmount(amount: string, key: string): string {
  return digitsToAmount(pressKey(amountToDigits(amount), key));
}

// Campo do desktop: só os dígitos contam e entram pelos centavos ("123456" → "1.234,56")
export function formatTypedAmount(text: string): string {
  const digits = text.replace(/\D/g, '').replace(/^0+/, '').slice(0, MAX_DIGITS);
  return digitsToAmount(digits);
}
