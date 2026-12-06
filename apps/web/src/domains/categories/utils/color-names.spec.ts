import { CATEGORY_COLOR_VALUES } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import { COLOR_OPTIONS } from '@/domains/categories/utils/color-names';

describe('COLOR_OPTIONS', () => {
  it('nomeia todas as cores da paleta, sem repetir nome', () => {
    expect(COLOR_OPTIONS.map((option) => option.value).sort()).toEqual(
      [...CATEGORY_COLOR_VALUES].sort(),
    );
    expect(new Set(COLOR_OPTIONS.map((option) => option.name)).size).toBe(COLOR_OPTIONS.length);
  });
});
