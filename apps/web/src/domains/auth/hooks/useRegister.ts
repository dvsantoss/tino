'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { register } from '@/domains/auth/services/auth';
import { CURRENT_USER_QUERY_KEY } from '@/shared/hooks/useCurrentUser';

// Conta criada: a sessão já está no cookie, então leva à Visão geral
export function useRegister() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: register,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: CURRENT_USER_QUERY_KEY });
      router.replace('/');
    },
  });
}
