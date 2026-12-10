'use client';

import Link from 'next/link';
import { useId, useRef } from 'react';

import { MoreIcon, SignOutIcon } from '@/shared/components/icons';
import { tabBarItemClassName } from '@/shared/components/layout/tabBarItem';
import type { SignOutProps } from '@/shared/components/layout/UserMenu';
import { cn } from '@/shared/utils/cn';
import { NAV_ITEMS, type NavSection } from '@/shared/utils/navigation';

const MORE_ITEMS = NAV_ITEMS.filter(({ inMoreMenu }) => inMoreMenu);

// Popover nativo: Esc, toque fora e a volta do foco ao botão vêm do navegador
export function MoreMenu({
  activeSection,
  onSignOut,
  isSigningOut,
}: SignOutProps & { activeSection: NavSection | null }) {
  const panelId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const isActive = MORE_ITEMS.some(({ section }) => section === activeSection);

  return (
    <>
      <button type="button" popoverTarget={panelId} className={tabBarItemClassName(isActive)}>
        <MoreIcon size={20} />
        Mais
      </button>
      <div
        ref={panelRef}
        id={panelId}
        popover="auto"
        className="fixed inset-x-0 top-auto bottom-(--tab-bar-height) m-0 h-auto w-full max-w-none border-0 border-t border-line bg-paper p-0 text-ink md:hidden"
      >
        <ul className="divide-y divide-line">
          {MORE_ITEMS.map(({ section, href, label, icon: Icon }) => {
            const isCurrent = section === activeSection;
            return (
              <li key={section}>
                <Link
                  href={href}
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={() => panelRef.current?.hidePopover()}
                  className={cn(
                    'focus-ring flex h-13 items-center gap-3 px-5',
                    isCurrent ? 'bg-surface-active' : 'hover:bg-surface',
                  )}
                >
                  <Icon size={20} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          onClick={onSignOut}
          disabled={isSigningOut}
          className="focus-ring flex h-13 w-full items-center gap-3 border-t border-line px-5 hover:bg-surface"
        >
          <SignOutIcon size={20} />
          {isSigningOut ? 'Saindo…' : 'Sair'}
        </button>
      </div>
    </>
  );
}
