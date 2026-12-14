// @vitest-environment jsdom
import { TRANSACTION_MESSAGES } from '@repo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NOT_ENOUGH_ACCOUNTS_MESSAGE } from '@/domains/transactions/components/NewTransactionForm';
import { NewTransactionPanel } from '@/domains/transactions/components/NewTransactionPanel';
import { account, category } from '@/shared/testing/fixtures';

const service = vi.hoisted(() => ({ createTransaction: vi.fn() }));

vi.mock('@/domains/transactions/services/transactions', () => service);
vi.mock('@/shared/hooks/useMediaQuery', () => ({ useMediaQuery: () => false }));

const CHECKING = account({ id: 'checking', name: 'Conta corrente' });
const CARD = account({ id: 'card', name: 'Cartão principal', type: 'CREDIT_CARD' });
const LEISURE = category({ id: 'leisure', name: 'Lazer' });
const SHOWS = category({ id: 'shows', name: 'Shows', parentId: 'leisure' });
const SALARY = category({ id: 'salary', name: 'Salário', type: 'INCOME' });

// Meio-dia de 22/11 em São Paulo
const NOW = new Date('2026-11-22T15:00:00Z');

const RESERVE = account({ id: 'reserve', name: 'Reserva' });

function renderPanel(accounts = [CHECKING, CARD]) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const onClose = vi.fn();
  render(
    <QueryClientProvider client={queryClient}>
      <NewTransactionPanel
        accounts={accounts}
        categories={[LEISURE, SHOWS, SALARY]}
        knownTags={[{ id: 'trip', name: 'viagem', transactionCount: 1 }]}
        initialAccountId="checking"
        titleId="title"
        // Marcado no desktop, não vale no celular
        createAnother
        onCreateAnotherChange={vi.fn()}
        onClose={onClose}
      />
    </QueryClientProvider>,
  );
  return { onClose, user: userEvent.setup() };
}

async function pressKeys(user: ReturnType<typeof userEvent.setup>, keys: string[]) {
  for (const key of keys) await user.click(screen.getByRole('button', { name: key }));
}

const rowValue = (label: RegExp) => screen.getByRole('button', { name: label }).textContent;

describe('MobileNewTransactionForm', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    service.createTransaction.mockResolvedValue({ id: 't1' });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('abre como Nova despesa, com a conta sugerida, Hoje e sem a opção de criar outra', () => {
    renderPanel();

    expect(screen.getByRole('heading', { name: 'Nova despesa' })).toBeDefined();
    expect(rowValue(/^Conta/)).toContain('Conta corrente');
    expect(rowValue(/^Data/)).toContain('Hoje, 22 nov');
    expect(screen.queryByLabelText('Criar outra depois de salvar')).toBeNull();
  });

  it('monta o valor em centavos pelo teclado e apaga', async () => {
    const { user } = renderPanel();

    await pressKeys(user, ['7', '6', '0', '0', '0']);
    expect(screen.getByText('760,00')).toBeDefined();

    await pressKeys(user, ['Apagar']);
    expect(screen.getByText('76,00')).toBeDefined();
  });

  it('troca o título e o sinal na receita', async () => {
    const { user } = renderPanel();

    await user.click(screen.getByRole('button', { name: 'Receita' }));

    expect(screen.getByRole('heading', { name: 'Nova receita' })).toBeDefined();
    expect(screen.getByText('+R$')).toBeDefined();
  });

  it('escolhe a subcategoria no passo de categoria e volta ao formulário', async () => {
    const { user } = renderPanel();

    await user.click(screen.getByRole('button', { name: /^Categoria/ }));
    expect(screen.getByRole('heading', { name: 'Categoria' })).toBeDefined();
    await user.click(screen.getByRole('button', { name: 'Lazer › Shows' }));

    expect(screen.getByRole('heading', { name: 'Nova despesa' })).toBeDefined();
    expect(rowValue(/^Categoria/)).toContain('Lazer › Shows');
  });

  it('volta do passo sem escolher', async () => {
    const { user } = renderPanel();
    await user.click(screen.getByRole('button', { name: /^Conta/ }));

    await user.click(screen.getByRole('button', { name: 'Voltar' }));

    expect(rowValue(/^Conta/)).toContain('Conta corrente');
  });

  it('escolhe conta e data nos passos', async () => {
    const { user } = renderPanel();

    await user.click(screen.getByRole('button', { name: /^Conta/ }));
    await user.click(screen.getByRole('button', { name: 'Cartão principal' }));
    await user.click(screen.getByRole('button', { name: /^Data/ }));
    await user.click(screen.getByRole('button', { name: /Ontem, 21 nov/ }));

    expect(rowValue(/^Conta/)).toContain('Cartão principal');
    expect(rowValue(/^Data/)).toContain('Ontem, 21 nov');

    await user.click(screen.getByRole('button', { name: /^Data/ }));
    fireEvent.change(screen.getByLabelText('Outra data'), { target: { value: '2026-11-03' } });
    expect(rowValue(/^Data/)).toContain('3 nov');
  });

  it('salva pelo cabeçalho e fecha mesmo com "Criar outra" marcado no desktop', async () => {
    const { user, onClose } = renderPanel();
    await pressKeys(user, ['4', '00']);
    await user.type(screen.getByLabelText('Descrição'), 'Show');
    await user.click(screen.getByRole('button', { name: /^Categoria/ }));
    await user.click(screen.getByRole('button', { name: 'Lazer › Shows' }));
    await user.click(screen.getByRole('combobox', { name: 'Tags' }));
    await user.click(screen.getByRole('option', { name: '#viagem' }));

    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(service.createTransaction.mock.calls[0]?.[0]).toEqual({
      type: 'EXPENSE',
      amount: 400,
      description: 'Show',
      date: '2026-11-22',
      accountId: 'checking',
      categoryId: 'shows',
      tags: ['viagem'],
    });
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it('não salva sem valor', async () => {
    const { user } = renderPanel();

    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(screen.getByText(TRANSACTION_MESSAGES.amountRequired)).toBeDefined();
    expect(service.createTransaction).not.toHaveBeenCalled();
  });

  describe('transferência', () => {
    it('vira "Transferência" com De e Para no lugar de Categoria e Conta, sem sinal', async () => {
      const { user } = renderPanel([CHECKING, CARD, RESERVE]);

      await user.click(screen.getByRole('button', { name: 'Transferência' }));

      expect(screen.getByRole('heading', { name: 'Transferência' })).toBeDefined();
      expect(screen.queryByRole('button', { name: /^Categoria/ })).toBeNull();
      expect(rowValue(/^De(?!spesa)/)).toContain('Conta corrente');
      expect(rowValue(/^Para/)).toContain('Escolher');
      expect(screen.getByText('R$')).toBeDefined();
    });

    it('escolhe o destino numa lista sem a origem e salva', async () => {
      const { user, onClose } = renderPanel([CHECKING, CARD, RESERVE]);

      await user.click(screen.getByRole('button', { name: 'Transferência' }));
      await pressKeys(user, ['5', '0', '0', '0', '0']);
      await user.click(screen.getByRole('button', { name: /^Para/ }));

      expect(screen.getByRole('heading', { name: 'Para' })).toBeDefined();
      expect(screen.queryByRole('button', { name: 'Conta corrente' })).toBeNull();
      await user.click(screen.getByRole('button', { name: 'Reserva' }));

      expect(rowValue(/^Para/)).toContain('Reserva');
      await user.click(screen.getByRole('button', { name: 'Salvar' }));

      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(service.createTransaction.mock.calls[0]?.[0]).toEqual({
        type: 'TRANSFER',
        amount: 50000,
        description: undefined,
        date: '2026-11-22',
        accountId: 'checking',
        toAccountId: 'reserve',
        tags: [],
      });
    });

    it('mostra o erro do destino ao salvar sem escolher', async () => {
      const { user } = renderPanel([CHECKING, CARD, RESERVE]);

      await user.click(screen.getByRole('button', { name: 'Transferência' }));
      await pressKeys(user, ['1', '0', '0']);
      await user.click(screen.getByRole('button', { name: 'Salvar' }));

      expect(screen.getByText(TRANSACTION_MESSAGES.toAccountRequired)).toBeDefined();
      expect(service.createTransaction).not.toHaveBeenCalled();
    });

    it('com uma conta ativa só, avisa e não deixa salvar', async () => {
      const { user } = renderPanel([CHECKING]);

      await user.click(screen.getByRole('button', { name: 'Transferência' }));

      expect(screen.getByText(NOT_ENOUGH_ACCOUNTS_MESSAGE, { exact: false })).toBeDefined();
      expect(screen.queryByRole('button', { name: /^De(?!spesa)/ })).toBeNull();
      expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Salvar' }).disabled).toBe(true);
    });
  });
});
