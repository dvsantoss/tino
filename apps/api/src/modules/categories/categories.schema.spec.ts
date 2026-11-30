import { CATEGORY_COLORS, CATEGORY_MESSAGES } from '@repo/shared';
import { describe, expect, it } from 'vitest';
import type { ZodType } from 'zod';

import {
  categoryParamsSchema,
  createCategorySchema,
  deleteCategoryQuerySchema,
  updateCategorySchema,
} from '@modules/categories/categories.schema.js';

const PARENT_ID = '0192f2c0-0000-7000-8000-000000000001';
const VALID = { name: 'Mercado', type: 'EXPENSE', color: CATEGORY_COLORS.food };

function errorOf(schema: ZodType, input: unknown): string | undefined {
  const result = schema.safeParse(input);
  return result.success ? undefined : result.error.issues[0]?.message;
}

describe('createCategorySchema', () => {
  it('aceita categoria com nome, tipo e cor e tira os espaços do nome', () => {
    expect(createCategorySchema.parse({ ...VALID, name: '  Casa ' })).toEqual({
      ...VALID,
      name: 'Casa',
    });
  });

  it('aceita subcategoria só com nome e pai', () => {
    expect(createCategorySchema.parse({ name: 'Delivery', parentId: PARENT_ID })).toEqual({
      name: 'Delivery',
      parentId: PARENT_ID,
    });
  });

  it('exige tipo e cor quando não há pai', () => {
    expect(errorOf(createCategorySchema, { name: 'Casa', color: VALID.color })).toBe(
      CATEGORY_MESSAGES.typeRequired,
    );
    expect(errorOf(createCategorySchema, { name: 'Casa', type: 'EXPENSE' })).toBe(
      CATEGORY_MESSAGES.colorInvalid,
    );
  });

  it('recusa nome vazio, longo, tipo desconhecido e cor fora da paleta', () => {
    expect(errorOf(createCategorySchema, { ...VALID, name: '   ' })).toBe(
      CATEGORY_MESSAGES.nameRequired,
    );
    expect(errorOf(createCategorySchema, { ...VALID, name: 'a'.repeat(41) })).toBe(
      CATEGORY_MESSAGES.nameTooLong,
    );
    expect(errorOf(createCategorySchema, { ...VALID, type: 'TRANSFER' })).toBe(
      CATEGORY_MESSAGES.typeRequired,
    );
    expect(errorOf(createCategorySchema, { ...VALID, color: '#123456' })).toBe(
      CATEGORY_MESSAGES.colorInvalid,
    );
  });

  it('descarta campos que não são da categoria, como o id do usuário', () => {
    expect(createCategorySchema.parse({ ...VALID, userId: 'outro' })).not.toHaveProperty('userId');
  });
});

describe('updateCategorySchema', () => {
  it('aceita só o nome ou só a cor', () => {
    expect(updateCategorySchema.safeParse({ name: 'Casa' }).success).toBe(true);
    expect(updateCategorySchema.safeParse({ color: CATEGORY_COLORS.health }).success).toBe(true);
  });

  it('recusa o corpo vazio e descarta o tipo', () => {
    expect(updateCategorySchema.safeParse({}).success).toBe(false);
    expect(updateCategorySchema.safeParse({ type: 'INCOME' }).success).toBe(false);
  });
});

describe('categoryParamsSchema e deleteCategoryQuerySchema', () => {
  it('recusa id malformado como não encontrado', () => {
    expect(errorOf(categoryParamsSchema, { id: 'abc' })).toBe(CATEGORY_MESSAGES.notFound);
  });

  it('aceita o destino ausente ou uuid e recusa o resto', () => {
    expect(deleteCategoryQuerySchema.safeParse({}).success).toBe(true);
    expect(deleteCategoryQuerySchema.safeParse({ moveTo: PARENT_ID }).success).toBe(true);
    expect(errorOf(deleteCategoryQuerySchema, { moveTo: 'x' })).toBe(
      CATEGORY_MESSAGES.moveToInvalid,
    );
  });
});
