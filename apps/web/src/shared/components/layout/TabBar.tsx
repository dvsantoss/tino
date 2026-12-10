'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { PlusIcon } from '@/shared/components/icons';
import { MoreMenu } from '@/shared/components/layout/MoreMenu';
import { useNewTransaction } from '@/shared/components/layout/NewTransactionContext';
import { tabBarItemClassName } from '@/shared/components/layout/tabBarItem';
import type { SignOutProps } from '@/shared/components/layout/UserMenu';
import { getActiveSection, NAV_ITEMS, type NavItem } from '@/shared/utils/navigation';

const TAB_ITEMS = NAV_ITEMS.filter(({ inMoreMenu }) => !inMoreMenu);
// O botão + fica no centro, depois de Início e Transações
const ITEMS_BEFORE_PLUS = 2;

export function TabBar(signOut: SignOutProps) {
  const activeSection = getActiveSection(usePathname());
  const { open: openNewTransaction } = useNewTransaction();

  const renderItem = ({ section, href, label, tabLabel, icon: Icon }: NavItem) => {
    const isActive = section === activeSection;
    return (
      <Link
        key={section}
        href={href}
        aria-current={isActive ? 'page' : undefined}
        className={tabBarItemClassName(isActive)}
      >
        <Icon size={20} />
        {tabLabel ?? label}
      </Link>
    );
  };

  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 grid grid-cols-5 items-center border-t border-line bg-paper px-2 pt-2 pb-(--tab-bar-bottom-padding) md:hidden"
    >
      {TAB_ITEMS.slice(0, ITEMS_BEFORE_PLUS).map(renderItem)}
      <div className="flex justify-center">
        <button
          type="button"
          aria-label="Nova transação"
          onClick={openNewTransaction}
          className="focus-ring flex size-13 items-center justify-center bg-ink text-paper"
        >
          <PlusIcon size={22} strokeWidth={1.8} />
        </button>
      </div>
      {TAB_ITEMS.slice(ITEMS_BEFORE_PLUS).map(renderItem)}
      <MoreMenu activeSection={activeSection} {...signOut} />
    </nav>
  );
}
