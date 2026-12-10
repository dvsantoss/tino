'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { SESSION_QUERY_KEY } from '@/domains/auth/hooks/useSession';
import { register } from '@/domains/auth/services/auth';

// Conta criada: a sessão já está no cookie, então leva à Visão geral
export function useRegister() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: register,
    onSuccess: (user) => {
      queryClient.setQueryData(SESSION_QUERY_KEY, user);
      router.replace('/');
    },
  });
}
