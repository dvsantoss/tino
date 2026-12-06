import { QueryClient } from '@tanstack/react-query';

import { isNotFoundError } from '@/shared/lib/not-found';

// O mesmo limite do padrão do TanStack Query
const MAX_RETRIES = 3;

// 404 não melhora tentando de novo: desiste na hora para a tela 404 aparecer sem espera
export function shouldRetry(failureCount: number, error: unknown): boolean {
  return !isNotFoundError(error) && failureCount < MAX_RETRIES;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: { retry: shouldRetry } } });
}
