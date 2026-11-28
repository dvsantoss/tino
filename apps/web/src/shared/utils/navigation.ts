import type { ComponentType } from 'react';

import {
  BankIcon,
  BudgetIcon,
  ChartIcon,
  GridIcon,
  ListIcon,
  type IconProps,
} from '@/shared/components/icons';

export type NavSection = 'overview' | 'transactions' | 'accounts' | 'budgets' | 'categories';

export type NavItem = {
  section: NavSection;
  href: string;
  label: string;
  tabLabel?: string;
  inMoreMenu?: boolean;
  icon: ComponentType<IconProps>;
};

// Ordem do rail; na tab bar, os itens marcados com inMoreMenu ficam dentro do "Mais"
export const NAV_ITEMS: readonly NavItem[] = [
  { section: 'overview', href: '/', label: 'Visão geral', tabLabel: 'Início', icon: ChartIcon },
  { section: 'transactions', href: '/transacoes', label: 'Transações', icon: ListIcon },
  { section: 'accounts', href: '/contas', label: 'Contas', inMoreMenu: true, icon: BankIcon },
  { section: 'budgets', href: '/orcamentos', label: 'Orçamentos', icon: BudgetIcon },
  {
    section: 'categories',
    href: '/categorias',
    label: 'Categorias',
    inMoreMenu: true,
    icon: GridIcon,
  },
];

export const NEW_TRANSACTION_HREF = '/transacoes/nova';

function matchesHref(pathname: string, href: string): boolean {
  // A raiz só vale como rota exata; as outras valem também para as subrotas
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function getActiveSection(pathname: string): NavSection | null {
  return NAV_ITEMS.find(({ href }) => matchesHref(pathname, href))?.section ?? null;
}
