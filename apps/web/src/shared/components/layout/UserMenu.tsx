'use client';

import { useId } from 'react';

import { SignOutIcon } from '@/shared/components/icons';

export type SignOutProps = {
  onSignOut: () => void;
  isSigningOut: boolean;
};

type UserMenuProps = SignOutProps & { user: { name: string; email: string } };

// Popover nativo: Esc, clique fora e a volta do foco ao avatar vêm do navegador
export function UserMenu({ user, onSignOut, isSigningOut }: UserMenuProps) {
  const panelId = useId();

  return (
    <>
      <button
        type="button"
        popoverTarget={panelId}
        aria-label={`Conta: ${user.name}`}
        title={user.name}
        className="focus-ring flex size-8 items-center justify-center rounded-full border border-line bg-surface-active text-[13px]"
      >
        <span aria-hidden="true">{user.name.trim().charAt(0).toUpperCase()}</span>
      </button>
      <div
        id={panelId}
        popover="auto"
        className="fixed top-auto right-auto bottom-4 left-18 m-0 h-auto w-64 border border-line bg-paper p-0 text-ink"
      >
        <div className="flex flex-col gap-0.5 border-b border-line px-4 py-3">
          <span className="truncate">{user.name}</span>
          <span className="type-note truncate text-muted">{user.email}</span>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          disabled={isSigningOut}
          className="focus-ring flex h-11 w-full items-center gap-3 px-4 hover:bg-surface"
        >
          <SignOutIcon />
          {isSigningOut ? 'Saindo…' : 'Sair'}
        </button>
      </div>
    </>
  );
}
