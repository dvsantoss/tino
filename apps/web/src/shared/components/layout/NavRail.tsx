'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { CoinMark } from '@/shared/components/CoinMark';
import { UserMenu, type SignOutProps } from '@/shared/components/layout/UserMenu';
import { cn } from '@/shared/utils/cn';
import { getActiveSection, NAV_ITEMS } from '@/shared/utils/navigation';

export type ShellUser = { name: string; email: string };

export function NavRail({ user, ...signOut }: SignOutProps & { user?: ShellUser }) {
  const activeSection = getActiveSection(usePathname());

  return (
    <nav
      aria-label="Principal"
      className="sticky top-0 hidden h-dvh w-16 flex-none flex-col items-center gap-1.5 border-r border-line px-3 py-4.5 md:flex"
    >
      <CoinMark label="tino" className="mb-4.5 size-10" />
      {NAV_ITEMS.map(({ section, href, label, icon: Icon }) => {
        const isActive = section === activeSection;
        return (
          <Link
            key={section}
            href={href}
            aria-label={label}
            title={label}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'focus-ring flex size-11 flex-none items-center justify-center',
              isActive ? 'bg-surface-active text-ink' : 'text-muted hover:text-ink',
            )}
          >
            <Icon />
          </Link>
        );
      })}
      {user && (
        <div className="mt-auto">
          <UserMenu user={user} {...signOut} />
        </div>
      )}
    </nav>
  );
}
