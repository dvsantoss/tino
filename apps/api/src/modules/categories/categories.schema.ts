import {
  CATEGORY_COLOR_VALUES,
  CATEGORY_MESSAGES,
  CATEGORY_NAME_MAX_LENGTH,
  CATEGORY_TYPES,
} from '@repo/shared';
import { z } from 'zod';

const name = z
  .string({ error: CATEGORY_MESSAGES.nameRequired })
  .trim()
  .min(1, CATEGORY_MESSAGES.nameRequired)
  .max(CATEGORY_NAME_MAX_LENGTH, CATEGORY_MESSAGES.nameTooLong);

const type = z.enum(CATEGORY_TYPES, { error: CATEGORY_MESSAGES.typeRequired });

const color = z.enum(CATEGORY_COLOR_VALUES, { error: CATEGORY_MESSAGES.colorInvalid });

const id = z.uuid(CATEGORY_MESSAGES.notFound);

// Categoria precisa de tipo e cor; subcategoria os herda do pai e só traz o nome
export const createCategorySchema = z
  .object({ name, parentId: id.optional(), type: type.optional(), color: color.optional() })
  .superRefine((input, context) => {
    if (input.parentId) return;
    if (!input.type)
      context.addIssue({ code: 'custom', path: ['type'], message: CATEGORY_MESSAGES.typeRequired });
    if (!input.color)
      context.addIssue({
        code: 'custom',
        path: ['color'],
        message: CATEGORY_MESSAGES.colorInvalid,
      });
  });

export const updateCategorySchema = z
  .object({ name, color })
  .partial()
  .refine((input) => Object.keys(input).length > 0, 'Informe ao menos um campo para alterar.');

export const categoryParamsSchema = z.object({ id });

export const deleteCategoryQuerySchema = z.object({
  moveTo: z.uuid(CATEGORY_MESSAGES.moveToInvalid).optional(),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
export type CategoryParams = z.infer<typeof categoryParamsSchema>;
export type DeleteCategoryQuery = z.infer<typeof deleteCategoryQuerySchema>;
