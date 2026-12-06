import { AxiosError, type AxiosResponse } from 'axios';
import { describe, expect, it } from 'vitest';

import { createQueryClient, shouldRetry } from '@/shared/lib/query-client';

function apiError(status: number): AxiosError {
  const response = { status, data: { message: 'Erro' } } as AxiosResponse;
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, response);
}

describe('shouldRetry', () => {
  it('desiste na primeira falha quando a API responde 404', () => {
    expect(shouldRetry(0, apiError(404))).toBe(false);
  });

  it('nos outros erros, tenta de novo até 3 vezes, como o padrão', () => {
    expect([0, 1, 2, 3].map((failures) => shouldRetry(failures, apiError(500)))).toEqual([
      true,
      true,
      true,
      false,
    ]);
    expect(shouldRetry(0, new AxiosError('Network Error', 'ERR_NETWORK'))).toBe(true);
  });
});

describe('createQueryClient', () => {
  it('usa a regra de retentativa nas queries', () => {
    expect(createQueryClient().getDefaultOptions().queries?.retry).toBe(shouldRetry);
  });
});
