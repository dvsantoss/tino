// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NewTransactionButton } from '@/domains/transactions/components/NewTransactionButton';
import {
  NewTransactionHost,
  NO_ACCOUNT_MESSAGE,
} from '@/domains/transactions/components/NewTransactionHost';
import { LAST_ACCOUNT_STORAGE_KEY } from '@/domains/transactions/utils/default-account';
import { NewTransactionProvider } from '@/shared/components/layout/NewTransactionContext';
import { account, category } from '@/shared/testing/fixtures';

const accountsService = vi.hoisted(() => ({ listAccounts: vi.fn() }));
const categoriesService = vi.hoisted(() => ({ listCategories: vi.fn() }));
const transactionsService = vi.hoisted(() => ({ createTransaction: vi.fn() }));
const router = vi.hoisted(() => ({ pathname: '/' }));

vi.mock('@/domains/accounts/services/accounts', () => accountsService);
vi.mock('@/domains/categories/services/categories', () => categoriesService);
vi.mock('@/domains/transactions/services/transactions', () => transactionsService);
vi.mock('@/shared/hooks/useMediaQuery', () => ({ useMediaQuery: () => true }));
vi.mock('next/navigation', () => ({ usePathname: () => router.pathname }));

const CHECKING = account({ id: 'checking', name: 'Conta corrente' });
const CARD = account({ id: 'card', name: 'Cartão principal', type: 'CREDIT_CARD' });
const OLD = account({ id: 'old', name: 'Conta antiga', archived: true });

function renderHost() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const tree = () => (
    <QueryClientProvider client={queryClient}>
      <NewTransactionProvider>
        <input aria-label="Busca" />
        <NewTransactionButton />
        <NewTransactionHost />
      </NewTransactionProvider>
    </QueryClientProvider>
  );
  const view = render(tree());
  // Mesma árvore: o estado do provider continua, só a rota muda
  const rerenderTree = () => view.rerender(tree());
  return { rerenderTree, user: userEvent.setup() };
}

const dialog = () => document.querySelector('dialog');

describe('NewTransactionHost', () => {
  beforeEach(() => {
    router.pathname = '/';
    accountsService.listAccounts.mockResolvedValue([CARD, OLD, CHECKING]);
    categoriesService.listCategories.mockResolvedValue([category({ id: 'food', name: 'Mercado' })]);
  });

  afterEach(() => {
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it('abre pelo botão Nova transação, com só as contas ativas', async () => {
    const { user } = renderHost();
    expect(dialog()?.open).toBe(false);

    await user.click(screen.getByRole('button', { name: 'Nova transação' }));

    expect(dialog()?.open).toBe(true);
    const select = await screen.findByLabelText('Conta');
    const options = within(select)
      .getAllByRole('option')
      .map((option) => option.textContent);
    expect(options).toEqual(['Conta corrente', 'Cartão principal']);
  });

  it('abre com a tecla N fora de campo e não carrega nada antes', async () => {
    const { user } = renderHost();
    expect(accountsService.listAccounts).not.toHaveBeenCalled();

    await user.keyboard('n');

    expect(dialog()?.open).toBe(true);
    expect(await screen.findByLabelText('Valor')).toBeDefined();
  });

  it('não abre com N digitado num campo', async () => {
    const { user } = renderHost();

    await user.type(screen.getByLabelText('Busca'), 'n');

    expect(dialog()?.open).toBe(false);
    expect(screen.getByLabelText<HTMLInputElement>('Busca').value).toBe('n');
  });

  it('sugere a última conta usada', async () => {
    window.localStorage.setItem(LAST_ACCOUNT_STORAGE_KEY, 'card');
    const { user } = renderHost();

    await user.keyboard('n');

    expect((await screen.findByLabelText<HTMLSelectElement>('Conta')).value).toBe('card');
  });

  it('sem conta ativa, mostra o caminho para criar uma', async () => {
    accountsService.listAccounts.mockResolvedValue([OLD]);
    const { user } = renderHost();

    await user.keyboard('n');

    expect(await screen.findByText(new RegExp(NO_ACCOUNT_MESSAGE))).toBeDefined();
    expect(screen.getByRole('link', { name: 'Criar conta' }).getAttribute('href')).toBe('/contas');
    expect(screen.queryByLabelText('Valor')).toBeNull();
  });

  it('mostra o erro de carregamento e tenta de novo', async () => {
    categoriesService.listCategories.mockRejectedValueOnce(new Error('falhou'));
    const { user } = renderHost();
    await user.keyboard('n');

    await user.click(await screen.findByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByLabelText('Valor')).toBeDefined();
    expect(categoriesService.listCategories).toHaveBeenCalledTimes(2);
  });

  it('fecha pelo × e começa limpo na próxima abertura', async () => {
    const { user } = renderHost();
    await user.keyboard('n');
    await user.type(await screen.findByLabelText('Valor'), '12');

    await user.click(screen.getByRole('button', { name: 'Fechar' }));
    expect(dialog()?.open).toBe(false);

    await user.click(screen.getByRole('button', { name: 'Nova transação' }));
    expect((await screen.findByLabelText<HTMLInputElement>('Valor')).value).toBe('');
  });

  it('fecha ao navegar para outra tela', async () => {
    const { user, rerenderTree } = renderHost();
    await user.keyboard('n');
    await screen.findByLabelText('Valor');

    rerenderTree();
    expect(dialog()?.open).toBe(true);

    router.pathname = '/contas';
    rerenderTree();

    await waitFor(() => expect(dialog()?.open).toBe(false));
  });
});
