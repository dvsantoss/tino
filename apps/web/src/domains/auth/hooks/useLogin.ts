'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { login } from '@/domains/auth/services/auth';
import { CURRENT_USER_QUERY_KEY } from '@/shared/hooks/useCurrentUser';

// Sessão aberta no cookie: atualiza o usuário atual e leva à Visão geral
export function useLogin() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: login,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CURRENT_USER_QUERY_KEY });
      router.replace('/');
    },
  });
}
