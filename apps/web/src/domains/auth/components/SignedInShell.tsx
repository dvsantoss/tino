'use client';

import type { ReactNode } from 'react';

import { useLogout } from '@/domains/auth/hooks/useLogout';
import { AppShell } from '@/shared/components/layout/AppShell';

// Liga o "Sair" da moldura (shared) ao logout do domínio de auth
export function SignedInShell({ children }: { children: ReactNode }) {
  const { signOut, isSigningOut } = useLogout();

  return (
    <AppShell onSignOut={signOut} isSigningOut={isSigningOut}>
      {children}
    </AppShell>
  );
}
