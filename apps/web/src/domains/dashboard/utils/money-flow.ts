import { CATEGORY_COLORS, formatBRL } from '@repo/shared';

import type { DashboardFlow, FlowItem } from '@/domains/dashboard/services/dashboard';
import { formatCategoryShare } from '@/domains/dashboard/utils/category-share';

export type FlowDetail = 'categories' | 'subcategories';

export type FlowNodeKind = 'category' | 'group' | 'leftover' | 'from-balance';

// color null = cor de token: tinta nas fontes, verde no "Sobrou"; categoryIds = o que o clique filtra no extrato
export type FlowNode = {
  id: string;
  kind: FlowNodeKind;
  label: string;
  amount: number;
  color: string | null;
  categoryIds: string[];
};

export type MoneyFlow = {
  sources: FlowNode[];
  destinations: FlowNode[];
  // Altura da coluna do meio: a maior entre receitas e despesas
  total: number;
  income: number;
  expense: number;
};

export const FLOW_DETAIL_LABELS: Record<FlowDetail, string> = {
  categories: 'Categorias',
  subcategories: 'Subcategorias',
};

export const MAX_DESTINATIONS = 5;
export const MAX_SOURCES = 3;
const GROUP_COLOR = CATEGORY_COLORS.other;
const GROUP_NAMES_LIMIT = 3;

const byAmount = (a: FlowItem, b: FlowItem) =>
  b.amount - a.amount || a.name.localeCompare(b.name, 'pt-BR');

const sum = (items: { amount: number }[]) => items.reduce((total, item) => total + item.amount, 0);

const lowerFirst = (text: string) => text.charAt(0).toLocaleLowerCase('pt-BR') + text.slice(1);

// "Saúde", "Saúde e outros", "Saúde, outros e assinaturas"; acima de 3, "Outras N categorias"
export function groupLabel(names: string[], noun: string): string {
  if (names.length > GROUP_NAMES_LIMIT) return `Outras ${names.length} ${noun}`;
  const [first = '', ...rest] = names;
  if (rest.length === 0) return first;
  const tail = rest.map(lowerFirst);
  return `${[first, ...tail.slice(0, -1)].join(', ')} e ${tail.at(-1)}`;
}

// Até max itens, todos; acima disso, os keep maiores e um grupo com o resto
function groupSmallest(
  items: FlowItem[],
  max: number,
  toNode: (item: FlowItem) => FlowNode,
  group: (rest: FlowItem[]) => FlowNode,
): FlowNode[] {
  const ordered = [...items].sort(byAmount);
  if (ordered.length <= max) return ordered.map(toNode);
  const keep = max - 1;
  return [...ordered.slice(0, keep).map(toNode), group(ordered.slice(keep))];
}

// Nós do diagrama; null quando o período não tem receita nem despesa
export function buildMoneyFlow(flow: DashboardFlow, detail: FlowDetail): MoneyFlow | null {
  const expenseItems = detail === 'categories' ? flow.expenses : flow.subcategoryExpenses;
  const income = sum(flow.income);
  const expense = sum(expenseItems);
  if (income === 0 && expense === 0) return null;

  const noun = detail === 'categories' ? 'categorias' : 'subcategorias';
  const destinations = groupSmallest(
    expenseItems,
    MAX_DESTINATIONS,
    (item) => ({
      id: item.id,
      kind: 'category',
      label: item.name,
      amount: item.amount,
      color: item.color,
      categoryIds: [item.id],
    }),
    (rest) => ({
      id: 'group',
      kind: 'group',
      label: groupLabel(
        rest.map((item) => item.name),
        noun,
      ),
      amount: sum(rest),
      color: GROUP_COLOR,
      categoryIds: rest.map((item) => item.id),
    }),
  );
  const sources = groupSmallest(
    flow.income,
    MAX_SOURCES,
    (item) => ({
      id: item.id,
      kind: 'category',
      label: item.name,
      amount: item.amount,
      color: null,
      categoryIds: [item.id],
    }),
    (rest) => ({
      id: 'group',
      kind: 'group',
      label: 'Outras receitas',
      amount: sum(rest),
      color: null,
      categoryIds: rest.map((item) => item.id),
    }),
  );

  if (income > expense) {
    destinations.push({
      id: 'leftover',
      kind: 'leftover',
      label: 'Sobrou',
      amount: income - expense,
      color: null,
      categoryIds: [],
    });
  } else if (expense > income) {
    sources.push({
      id: 'from-balance',
      kind: 'from-balance',
      label: 'Do saldo',
      amount: expense - income,
      color: GROUP_COLOR,
      categoryIds: [],
    });
  }

  return { sources, destinations, total: Math.max(income, expense), income, expense };
}

// Cartão do hover: "Moradia · R$ 1.650,00 · 24,1% das entradas"; o meio é o total
export function flowTooltip(node: FlowNode | null, total: number): string {
  if (!node) return `Entradas · ${formatBRL(total)}`;
  const share = formatCategoryShare(node.amount / total, 'tenths');
  return `${node.label} · ${formatBRL(node.amount)} · ${share} das entradas`;
}
