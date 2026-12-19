import {
  IMPORT_FILE_NAME_MAX_LENGTH,
  IMPORT_MAX_ROWS,
  IMPORT_MESSAGES,
  isIsoDate,
  MAX_TRANSACTION_AMOUNT,
  TRANSACTION_DESCRIPTION_MAX_LENGTH,
  TRANSACTION_MESSAGES,
  TRANSACTION_NOTE_MAX_LENGTH,
} from '@repo/shared';
import { z } from 'zod';

import { tags } from '@modules/transactions/transactions.schema.js';

const date = z.string(IMPORT_MESSAGES.dateInvalid).refine(isIsoDate, IMPORT_MESSAGES.dateInvalid);

// Centavos com sinal, como no banco: o sinal decide entre despesa e receita
const amount = z
  .number(IMPORT_MESSAGES.amountInvalid)
  .int(IMPORT_MESSAGES.amountInvalid)
  .refine((value) => value !== 0, IMPORT_MESSAGES.amountZero)
  .refine((value) => Math.abs(value) <= MAX_TRANSACTION_AMOUNT, IMPORT_MESSAGES.amountTooLarge);

const description = z
  .string(IMPORT_MESSAGES.descriptionRequired)
  .trim()
  .min(1, IMPORT_MESSAGES.descriptionRequired)
  .max(TRANSACTION_DESCRIPTION_MAX_LENGTH, IMPORT_MESSAGES.descriptionTooLong);

const note = z
  .string(IMPORT_MESSAGES.noteTooLong)
  .trim()
  .max(TRANSACTION_NOTE_MAX_LENGTH, IMPORT_MESSAGES.noteTooLong)
  .nullish()
  .transform((value) => value || null);

const line = z
  .number(IMPORT_MESSAGES.lineInvalid)
  .int(IMPORT_MESSAGES.lineInvalid)
  .min(1, IMPORT_MESSAGES.lineInvalid);

// O número da linha por último: o motivo que o usuário entende vem antes
const rowSchema = z.object({
  date,
  amount,
  description,
  categoryId: z.uuid(IMPORT_MESSAGES.categoryRequired),
  note,
  line,
});

export type ImportRowInput = z.infer<typeof rowSchema>;

// O erro de uma linha sai com o número dela no arquivo: "Linha 12: Valor zerado"
function rowsOf<T extends z.ZodType>(schema: T) {
  return z
    .array(z.unknown(), IMPORT_MESSAGES.rowsRequired)
    .min(1, IMPORT_MESSAGES.rowsRequired)
    .max(IMPORT_MAX_ROWS, IMPORT_MESSAGES.rowsTooMany)
    .transform((rows, context) =>
      rows.map((row, index) => {
        const result = schema.safeParse(row);
        if (result.success) return result.data;
        const parsedLine = line.safeParse((row as { line?: unknown } | null)?.line);
        const lineNumber = parsedLine.success ? parsedLine.data : index + 1;
        context.addIssue({
          code: 'custom',
          message: IMPORT_MESSAGES.rowError(lineNumber, result.error.issues[0]?.message ?? ''),
        });
        return z.NEVER;
      }),
    );
}

const accountId = z.uuid(TRANSACTION_MESSAGES.accountRequired);

export const createImportSchema = z.object({
  accountId,
  fileName: z
    .string(IMPORT_MESSAGES.fileNameRequired)
    .trim()
    .min(1, IMPORT_MESSAGES.fileNameRequired)
    .max(IMPORT_FILE_NAME_MAX_LENGTH, IMPORT_MESSAGES.fileNameRequired),
  keepBalance: z.boolean(),
  tags,
  rows: rowsOf(rowSchema),
});

export type CreateImportInput = z.infer<typeof createImportSchema>;

const duplicateRowSchema = z.object({
  date,
  amount,
  description: z
    .string(IMPORT_MESSAGES.descriptionRequired)
    .max(TRANSACTION_DESCRIPTION_MAX_LENGTH),
});

export type DuplicateRowInput = z.infer<typeof duplicateRowSchema>;

export const checkDuplicatesSchema = z.object({
  accountId,
  rows: z
    .array(duplicateRowSchema, IMPORT_MESSAGES.rowsRequired)
    .max(IMPORT_MAX_ROWS, IMPORT_MESSAGES.rowsTooMany),
});

export type CheckDuplicatesInput = z.infer<typeof checkDuplicatesSchema>;

export const importParamsSchema = z.object({ id: z.uuid(IMPORT_MESSAGES.batchNotFound) });

export type ImportParams = z.infer<typeof importParamsSchema>;
