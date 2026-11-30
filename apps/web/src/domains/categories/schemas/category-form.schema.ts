import {
  CATEGORY_COLOR_VALUES,
  CATEGORY_MESSAGES,
  CATEGORY_NAME_MAX_LENGTH,
  CATEGORY_TYPES,
} from '@repo/shared';
import { z } from 'zod';

const name = z
  .string()
  .trim()
  .min(1, CATEGORY_MESSAGES.nameRequired)
  .max(CATEGORY_NAME_MAX_LENGTH, CATEGORY_MESSAGES.nameTooLong);

// Mesmas regras da API
export const categoryFormSchema = z.object({
  name,
  type: z.enum(CATEGORY_TYPES, { error: CATEGORY_MESSAGES.typeRequired }),
  color: z.enum(CATEGORY_COLOR_VALUES, { error: CATEGORY_MESSAGES.colorInvalid }),
});

// Subcategoria só tem nome: tipo e cor vêm do pai
export const subcategoryFormSchema = z.object({ name });

export type CategoryFormValues = z.input<typeof categoryFormSchema>;

export type CategoryFormField = keyof CategoryFormValues;

export type CategoryFormErrors = Partial<Record<CategoryFormField, string>>;

// Primeira mensagem de cada campo, para mostrar embaixo dele
export function toCategoryFormErrors(error: z.ZodError): CategoryFormErrors {
  const { fieldErrors } = z.flattenError(error) as {
    fieldErrors: Partial<Record<CategoryFormField, string[]>>;
  };
  return {
    name: fieldErrors.name?.[0],
    type: fieldErrors.type?.[0],
    color: fieldErrors.color?.[0],
  };
}
