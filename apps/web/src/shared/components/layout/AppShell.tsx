'use client';

import type { ReactNode } from 'react';

import { NavRail, type ShellUser } from '@/shared/components/layout/NavRail';
import { TabBar } from '@/shared/components/layout/TabBar';
import type { SignOutProps } from '@/shared/components/layout/UserMenu';

type AppShellProps = SignOutProps & { user: ShellUser; children: ReactNode };

// Usuário e sair vêm por prop: quem liga ao domínio de auth é o SignedInShell
export function AppShell({ user, children, ...signOut }: AppShellProps) {
  return (
    <div className="flex min-h-dvh">
      <a
        href="#main-content"
        className="focus-ring absolute top-2 left-2 z-10 bg-ink px-3 py-2 text-paper not-focus:sr-only"
      >
        Pular para o conteúdo
      </a>
      <NavRail user={user} {...signOut} />
      <main
        id="main-content"
        tabIndex={-1}
        className="flex min-w-0 flex-1 flex-col outline-none max-md:pb-(--tab-bar-height)"
      >
        {children}
      </main>
      <TabBar {...signOut} />
    </div>
  );
}
