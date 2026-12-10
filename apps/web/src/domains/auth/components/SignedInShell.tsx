'use client';

import type { ReactNode } from 'react';

import { useLogout } from '@/domains/auth/hooks/useLogout';
import { useSession } from '@/domains/auth/hooks/useSession';
import { AppShell } from '@/shared/components/layout/AppShell';

// A moldura só aparece com o usuário da sessão; sem ele, o 401 do api.ts já leva ao login
export function SignedInShell({ children }: { children: ReactNode }) {
  const { data: user } = useSession();
  const { signOut, isSigningOut } = useLogout();

  if (!user) return null;

  return (
    <AppShell user={user} onSignOut={signOut} isSigningOut={isSigningOut}>
      {children}
    </AppShell>
  );
}
