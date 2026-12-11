import { toCents } from '@repo/shared';

import { digitsToAmount, MAX_AMOUNT_DIGITS } from '@/shared/utils/amount-input';

export const BACKSPACE_KEY = '⌫';

export const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', BACKSPACE_KEY];

// Dígitos de centavos sem zeros à esquerda ("76000" = R$ 760,00); vazio é nenhum valor
export function pressKey(digits: string, key: string): string {
  if (key === BACKSPACE_KEY) return digits.slice(0, -1);
  const next = (digits + key).replace(/^0+/, '');
  return next.length > MAX_AMOUNT_DIGITS ? digits : next;
}

// O caminho inverso, para o teclado continuar do valor que já está no formulário
export function amountToDigits(amount: string): string {
  const cents = toCents(amount);
  return cents === null || cents <= 0 ? '' : String(cents);
}

export function pressKeyOnAmount(amount: string, key: string): string {
  return digitsToAmount(pressKey(amountToDigits(amount), key));
}
