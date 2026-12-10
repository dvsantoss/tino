'use client';

import { useMutation } from '@tanstack/react-query';
import { useRef } from 'react';

import { logout } from '@/domains/auth/services/auth';
import { LOGIN_PATH } from '@/shared/lib/return-to';

export function useLogout() {
  // O isPending só muda no próximo render: a ref barra o segundo clique no mesmo instante
  const isRunning = useRef(false);

  const mutation = useMutation({
    // Sai mesmo se a API falhar: o navegador esquece o usuário de qualquer jeito
    mutationFn: () => logout().catch(() => undefined),
    onSettled: () => {
      isRunning.current = false;
      // Navegação completa: descarta o cache do usuário. Limpar o cache com a moldura
      // montada a faria buscar a sessão de novo e levar um 401
      window.location.replace(LOGIN_PATH);
    },
  });

  function signOut() {
    if (isRunning.current) return;
    isRunning.current = true;
    mutation.mutate();
  }

  return { signOut, isSigningOut: mutation.isPending };
}
