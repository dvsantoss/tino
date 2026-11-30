import { CATEGORY_COLORS, CATEGORY_MESSAGES } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import {
  categoryFormSchema,
  subcategoryFormSchema,
  toCategoryFormErrors,
} from '@/domains/categories/schemas/category-form.schema';

const VALID = { name: 'Pets', type: 'EXPENSE', color: CATEGORY_COLORS.leisure };

describe('categoryFormSchema', () => {
  it('aceita categoria válida e tira os espaços do nome', () => {
    expect(categoryFormSchema.parse({ ...VALID, name: '  Pets ' })).toEqual(VALID);
  });

  it('usa as mesmas mensagens da API', () => {
    const result = categoryFormSchema.safeParse({ name: ' ', type: '', color: '#123456' });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(toCategoryFormErrors(result.error)).toEqual({
      name: CATEGORY_MESSAGES.nameRequired,
      type: CATEGORY_MESSAGES.typeRequired,
      color: CATEGORY_MESSAGES.colorInvalid,
    });
  });

  it('recusa nome acima do limite', () => {
    const result = categoryFormSchema.safeParse({ ...VALID, name: 'a'.repeat(41) });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(toCategoryFormErrors(result.error).name).toBe(CATEGORY_MESSAGES.nameTooLong);
  });
});

describe('subcategoryFormSchema', () => {
  it('pede só o nome', () => {
    expect(subcategoryFormSchema.parse({ name: ' Delivery ' })).toEqual({ name: 'Delivery' });
    expect(subcategoryFormSchema.safeParse({ name: '' }).success).toBe(false);
  });
});
