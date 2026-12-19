import {
  IMPORT_MESSAGES,
  isIsoDate,
  makeIsoDate,
  MAX_TRANSACTION_AMOUNT,
  toCents,
  TRANSACTION_DESCRIPTION_MAX_LENGTH,
  TRANSACTION_NOTE_MAX_LENGTH,
  type IsoDate,
} from '@repo/shared';

const BR_DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;

// "DD/MM/AAAA" ou "AAAA-MM-DD" → ISO; null se o dia não existe
export function parseImportDate(text: string): IsoDate | null {
  const value = text.trim();
  if (isIsoDate(value)) return value;
  const match = BR_DATE.exec(value);
  if (!match) return null;
  try {
    return makeIsoDate(Number(match[3]), Number(match[2]), Number(match[1]));
  } catch {
    return null;
  }
}

// "-68,60", "68.60" ou "R$ -68,60" → centavos com sinal; null se não for dinheiro
export function parseImportAmount(text: string): number | null {
  return toCents(text);
}

export type RowFields = { date: string; amount: string; description: string; note: string };

// O primeiro problema da linha, nas mesmas regras do lançamento manual; null se está tudo certo
export function rowFieldError({ date, amount, description, note }: RowFields): string | null {
  if (parseImportDate(date) === null) return IMPORT_MESSAGES.dateInvalid;

  const cents = parseImportAmount(amount);
  if (cents === null) return IMPORT_MESSAGES.amountInvalid;
  if (cents === 0) return IMPORT_MESSAGES.amountZero;
  if (Math.abs(cents) > MAX_TRANSACTION_AMOUNT) return IMPORT_MESSAGES.amountTooLarge;

  const text = description.trim();
  if (text === '') return IMPORT_MESSAGES.descriptionRequired;
  if (text.length > TRANSACTION_DESCRIPTION_MAX_LENGTH) return IMPORT_MESSAGES.descriptionTooLong;

  if (note.trim().length > TRANSACTION_NOTE_MAX_LENGTH) return IMPORT_MESSAGES.noteTooLong;
  return null;
}
