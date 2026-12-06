import { describe, expect, it } from 'vitest';

import {
  offsetSchema,
  PAGINATION_MESSAGES,
  pageQuery,
  toPage,
} from '@shared/pagination/pagination.js';

describe('offsetSchema', () => {
  const schema = offsetSchema;

  it('converte texto em inteiro e usa 0 quando ausente', () => {
    expect(schema.parse('50')).toBe(50);
    expect(schema.parse(undefined)).toBe(0);
  });

  it.each(['-1', '1.5', 'abc'])('recusa %j', (value) => {
    const result = schema.safeParse(value);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(PAGINATION_MESSAGES.offsetInvalid);
  });
});

describe('pageQuery', () => {
  it('pede uma linha a mais que a página', () => {
    expect(pageQuery(50, 50)).toEqual({ skip: 50, take: 51 });
  });
});

describe('toPage', () => {
  it('corta a linha extra e aponta a próxima página', () => {
    expect(toPage([1, 2, 3], 10, 2)).toEqual({ items: [1, 2], nextOffset: 12 });
  });

  it('sem linha extra, não há próxima página', () => {
    expect(toPage([1, 2], 10, 2)).toEqual({ items: [1, 2], nextOffset: null });
    expect(toPage([], 0, 2)).toEqual({ items: [], nextOffset: null });
  });
});
