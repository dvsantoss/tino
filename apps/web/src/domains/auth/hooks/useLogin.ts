'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { SESSION_QUERY_KEY } from '@/domains/auth/hooks/useSession';
import { login } from '@/domains/auth/services/auth';
import { consumeReturnTo } from '@/shared/lib/return-to';

// Sessão aberta no cookie: guarda o usuário e volta para a página que a pessoa tentou abrir
export function useLogin() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: login,
    onSuccess: (user) => {
      queryClient.setQueryData(SESSION_QUERY_KEY, user);
      // Lido na hora, sem useSearchParams: a página continua estática
      router.replace(consumeReturnTo(new URLSearchParams(window.location.search)));
    },
  });
}
