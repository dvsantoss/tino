'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useRef } from 'react';

import { logout } from '@/domains/auth/services/auth';

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();
  // O isPending só muda no próximo render: a ref barra o segundo clique no mesmo instante
  const isRunning = useRef(false);

  const mutation = useMutation({
    // Sai mesmo se a API falhar: o navegador esquece o usuário de qualquer jeito
    mutationFn: () => logout().catch(() => undefined),
    onSettled: () => {
      isRunning.current = false;
      // Não deixa dados do usuário anterior em cache
      queryClient.clear();
      router.replace('/entrar');
    },
  });

  function signOut() {
    if (isRunning.current) return;
    isRunning.current = true;
    mutation.mutate();
  }

  return { signOut, isSigningOut: mutation.isPending };
}
