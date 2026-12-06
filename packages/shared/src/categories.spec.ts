import { describe, expect, it } from 'vitest';

import { CATEGORY_MESSAGES, CATEGORY_COLOR_VALUES, CATEGORY_TYPES } from './categories.ts';
import { CATEGORY_COLORS } from './category-colors.ts';

describe('categories', () => {
  it('lista os tipos na ordem das abas da tela', () => {
    expect(CATEGORY_TYPES).toEqual(['EXPENSE', 'INCOME']);
  });

  it('oferece exatamente as cores da paleta do design', () => {
    expect([...CATEGORY_COLOR_VALUES].sort()).toEqual(Object.values(CATEGORY_COLORS).sort());
  });

  it('monta as mensagens com os limites', () => {
    expect(CATEGORY_MESSAGES.nameTooLong).toBe('Use até 40 caracteres.');
  });
});
