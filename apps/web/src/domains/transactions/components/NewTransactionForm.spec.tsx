// @vitest-environment jsdom
import { CATEGORY_COLORS, TRANSACTION_MESSAGES } from '@repo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  NOT_ENOUGH_ACCOUNTS_MESSAGE,
  SAVED_MESSAGE,
} from '@/domains/transactions/components/NewTransactionForm';
import { NewTransactionPanel } from '@/domains/transactions/components/NewTransactionPanel';
import { LAST_ACCOUNT_STORAGE_KEY } from '@/domains/transactions/utils/default-account';
import { account, category } from '@/shared/testing/fixtures';

const service = vi.hoisted(() => ({ createTransaction: vi.fn() }));

vi.mock('@/domains/transactions/services/transactions', () => service);
vi.mock('@/shared/hooks/useMediaQuery', () => ({ useMediaQuery: () => true }));

const CHECKING = account({ id: 'checking', name: 'Conta corrente' });
const CARD = account({ id: 'card', name: 'Cartão principal', type: 'CREDIT_CARD' });
const LEISURE = category({ id: 'leisure', name: 'Lazer', color: CATEGORY_COLORS.leisure });
const SHOWS = category({ id: 'shows', name: 'Shows', parentId: 'leisure' });
const HEALTH = category({ id: 'health', name: 'Saúde' });
const SALARY = category({ id: 'salary', name: 'Salário', type: 'INCOME' });
const CATEGORIES = [LEISURE, SHOWS, HEALTH, SALARY];

// Meio-dia de 22/11 em São Paulo
const NOW = new Date('2026-11-22T15:00:00Z');

const RESERVE = account({ id: 'reserve', name: 'Reserva' });
const KNOWN_TAGS = [{ id: 'trip', name: 'Viagem-Recife', transactionCount: 2 }];

function renderPanel(
  props: Partial<{
    createAnother: boolean;
    categories: typeof CATEGORIES;
    accounts: (typeof CHECKING)[];
  }> = {},
) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const onClose = vi.fn();
  const onCreateAnotherChange = vi.fn();
  render(
    <QueryClientProvider client={queryClient}>
      <NewTransactionPanel
        accounts={props.accounts ?? [CHECKING, CARD]}
        categories={props.categories ?? CATEGORIES}
        knownTags={KNOWN_TAGS}
        initialAccountId="checking"
        titleId="title"
        createAnother={props.createAnother ?? false}
        onCreateAnotherChange={onCreateAnotherChange}
        onClose={onClose}
      />
    </QueryClientProvider>,
  );
  return { onClose, onCreateAnotherChange, user: userEvent.setup() };
}

const amountInput = () => screen.getByLabelText('Valor');
const typeButton = (name: string) =>
  within(screen.getByRole('group', { name: 'Tipo' })).getByRole('button', { name });
const chip = (group: string, name: string) =>
  within(screen.getByRole('group', { name: group })).getByRole('button', { name });

describe('NewTransactionForm (desktop)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    service.createTransaction.mockResolvedValue({ id: 't1' });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it('abre com Despesa e Hoje marcados, a conta sugerida e o foco no valor', async () => {
    renderPanel();

    expect(screen.getByRole('heading', { name: 'Nova transação' })).toBeDefined();
    expect(typeButton('Despesa').getAttribute('aria-pressed')).toBe('true');
    expect(typeButton('Receita').getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('button', { name: 'Hoje' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByLabelText<HTMLSelectElement>('Conta').value).toBe('checking');
    expect(screen.getByLabelText('Descrição')).toBeDefined();
    expect(typeButton('Transferência').getAttribute('aria-pressed')).toBe('false');
    await waitFor(() => expect(document.activeElement).toBe(amountInput()));
  });

  it('põe vírgula e ponto sozinho enquanto digito o valor', async () => {
    const { user } = renderPanel();

    await user.type(amountInput(), '7');
    expect(screen.getByLabelText<HTMLInputElement>('Valor').value).toBe('0,07');
    await user.type(amountInput(), '6000');
    expect(screen.getByLabelText<HTMLInputElement>('Valor').value).toBe('760,00');
    await user.type(amountInput(), '{Backspace}');
    expect(screen.getByLabelText<HTMLInputElement>('Valor').value).toBe('76,00');
    await user.type(amountInput(), '0000');
    expect(screen.getByLabelText<HTMLInputElement>('Valor').value).toBe('760.000,00');
  });

  it('não salva com valor vazio ou zerado e mostra o erro no valor', async () => {
    const { user } = renderPanel();
    await user.click(chip('Categoria', 'Saúde'));

    await user.click(screen.getByRole('button', { name: /Salvar/ }));
    expect(screen.getByText(TRANSACTION_MESSAGES.amountRequired)).toBeDefined();

    await user.type(amountInput(), '0,00');
    await user.click(screen.getByRole('button', { name: /Salvar/ }));

    expect(amountInput().getAttribute('aria-invalid')).toBe('true');
    expect(service.createTransaction).not.toHaveBeenCalled();
  });

  it('exige a categoria', async () => {
    const { user } = renderPanel();
    await user.type(amountInput(), '10');

    await user.click(screen.getByRole('button', { name: /Salvar/ }));

    expect(screen.getByText(TRANSACTION_MESSAGES.categoryRequired)).toBeDefined();
    expect(service.createTransaction).not.toHaveBeenCalled();
  });

  it('salva a despesa com valor positivo, guarda a conta e fecha', async () => {
    const { user, onClose } = renderPanel();
    await user.type(amountInput(), '760,00');
    await user.type(screen.getByLabelText('Descrição'), 'Ingresso festival');
    await user.selectOptions(screen.getByLabelText('Conta'), 'card');
    await user.click(screen.getByRole('button', { name: 'Ontem' }));
    await user.click(chip('Categoria', 'Lazer'));
    // A tag existente com outra grafia e uma nova
    await user.type(screen.getByRole('combobox', { name: 'Tags' }), 'viagem-recife{Enter}show,');

    await user.click(screen.getByRole('button', { name: /Salvar/ }));

    expect(service.createTransaction.mock.calls[0]?.[0]).toEqual({
      type: 'EXPENSE',
      amount: 76000,
      description: 'Ingresso festival',
      date: '2026-11-21',
      accountId: 'card',
      categoryId: 'leisure',
      tags: ['Viagem-Recife', 'show'],
    });
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(window.localStorage.getItem(LAST_ACCOUNT_STORAGE_KEY)).toBe('card');
  });

  it('lança em subcategoria e volta para a categoria tocando de novo', async () => {
    const { user } = renderPanel();
    await user.type(amountInput(), '40');
    await user.click(chip('Categoria', 'Lazer'));

    expect(screen.getByText('Subcategoria')).toBeDefined();
    await user.click(chip('Subcategoria de Lazer', 'Shows'));
    expect(chip('Subcategoria de Lazer', 'Shows').getAttribute('aria-pressed')).toBe('true');
    expect(chip('Categoria', 'Lazer').getAttribute('aria-pressed')).toBe('true');
    await user.click(screen.getByRole('button', { name: /Salvar/ }));

    expect(service.createTransaction.mock.calls[0]?.[0]).toMatchObject({
      categoryId: 'shows',
      description: undefined,
    });
  });

  it('desmarca a subcategoria ao tocar nela de novo', async () => {
    const { user } = renderPanel();
    await user.click(chip('Categoria', 'Lazer'));
    await user.click(chip('Subcategoria de Lazer', 'Shows'));

    await user.click(chip('Subcategoria de Lazer', 'Shows'));

    expect(chip('Subcategoria de Lazer', 'Shows').getAttribute('aria-pressed')).toBe('false');
  });

  it('não mostra subcategorias de categoria sem elas', async () => {
    const { user } = renderPanel();

    await user.click(chip('Categoria', 'Saúde'));

    expect(screen.queryByRole('group', { name: /Subcategoria/ })).toBeNull();
    expect(screen.queryByText('Subcategoria')).toBeNull();
  });

  it('na receita, só lista categorias de receita, troca o sinal e limpa a escolha', async () => {
    const { user } = renderPanel();
    await user.click(chip('Categoria', 'Lazer'));

    await user.click(typeButton('Receita'));

    const chips = within(screen.getByRole('group', { name: 'Categoria' })).getAllByRole('button');
    expect(chips.map((button) => button.textContent)).toEqual(['Salário']);
    expect(chips[0]?.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByText('+R$')).toBeDefined();
  });

  it('salva com Ctrl+Enter', async () => {
    const { user } = renderPanel();
    await user.type(amountInput(), '12,50');
    await user.click(chip('Categoria', 'Saúde'));

    await user.type(amountInput(), '{Control>}{Enter}{/Control}');

    await waitFor(() => expect(service.createTransaction).toHaveBeenCalledTimes(1));
    expect(service.createTransaction.mock.calls[0]?.[0]).toMatchObject({ amount: 1250 });
  });

  it('escolhe outra data pelo calendário', async () => {
    const { user } = renderPanel();
    await user.type(amountInput(), '5');
    await user.click(chip('Categoria', 'Saúde'));

    fireEvent.change(screen.getByLabelText('Outra data'), { target: { value: '2026-10-05' } });

    expect(screen.getByRole('button', { name: 'Hoje' }).getAttribute('aria-pressed')).toBe('false');
    expect(
      screen.getByRole('button', { name: 'Escolher outra data' }).getAttribute('aria-pressed'),
    ).toBe('true');
    expect(screen.getByText('5 out')).toBeDefined();
    await user.click(screen.getByRole('button', { name: /Salvar/ }));
    expect(service.createTransaction.mock.calls[0]?.[0]).toMatchObject({ date: '2026-10-05' });
  });

  it('com "Criar outra", mantém tipo, conta, data e tags, limpa o resto e avisa', async () => {
    const { user, onClose } = renderPanel({ createAnother: true });
    await user.click(typeButton('Receita'));
    await user.type(amountInput(), '5000');
    await user.type(screen.getByLabelText('Descrição'), 'Salário');
    await user.selectOptions(screen.getByLabelText('Conta'), 'card');
    await user.click(screen.getByRole('button', { name: 'Ontem' }));
    await user.click(chip('Categoria', 'Salário'));
    await user.type(screen.getByRole('combobox', { name: 'Tags' }), 'bonus{Enter}');

    await user.click(screen.getByRole('button', { name: /Salvar/ }));

    expect(await screen.findByText(SAVED_MESSAGE)).toBeDefined();
    expect(screen.getByRole('button', { name: 'Remover #bonus' })).toBeDefined();
    expect(onClose).not.toHaveBeenCalled();
    expect((amountInput() as HTMLInputElement).value).toBe('');
    expect(screen.getByLabelText<HTMLInputElement>('Descrição').value).toBe('');
    expect(chip('Categoria', 'Salário').getAttribute('aria-pressed')).toBe('false');
    expect(typeButton('Receita').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByLabelText<HTMLSelectElement>('Conta').value).toBe('card');
    expect(screen.getByRole('button', { name: 'Ontem' }).getAttribute('aria-pressed')).toBe('true');
    expect(document.activeElement).toBe(amountInput());
  });

  it('marca e desmarca "Criar outra depois de salvar"', async () => {
    const { user, onCreateAnotherChange } = renderPanel();

    await user.click(screen.getByLabelText('Criar outra depois de salvar'));

    expect(onCreateAnotherChange).toHaveBeenCalledWith(true);
  });

  it('mostra o erro da API e mantém o que foi digitado', async () => {
    service.createTransaction.mockRejectedValue(
      new AxiosError('400', '400', undefined, undefined, {
        status: 400,
        data: { message: TRANSACTION_MESSAGES.accountArchived },
      } as AxiosResponse),
    );
    const { user, onClose } = renderPanel();
    await user.type(amountInput(), '99,90');
    await user.click(chip('Categoria', 'Saúde'));

    await user.click(screen.getByRole('button', { name: /Salvar/ }));

    expect((await screen.findByRole('alert')).textContent).toBe(
      TRANSACTION_MESSAGES.accountArchived,
    );
    expect((amountInput() as HTMLInputElement).value).toBe('99,90');
    expect(chip('Categoria', 'Saúde').getAttribute('aria-pressed')).toBe('true');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('troca falha de rede por uma mensagem genérica', async () => {
    service.createTransaction.mockRejectedValue(new AxiosError('Network Error'));
    const { user } = renderPanel();
    await user.type(amountInput(), '1');
    await user.click(chip('Categoria', 'Saúde'));

    await user.click(screen.getByRole('button', { name: /Salvar/ }));

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Não foi possível salvar. Tente de novo.',
    );
  });

  it('sem categoria do tipo, mostra o caminho para criar', async () => {
    const { user } = renderPanel({ categories: [LEISURE] });

    await user.click(typeButton('Receita'));

    expect(screen.getByText(/Você ainda não tem categorias de receita/)).toBeDefined();
    expect(screen.getByRole('link', { name: 'Criar categoria' }).getAttribute('href')).toBe(
      '/categorias',
    );
  });

  it('fecha pelo Cancelar e pelo ×', async () => {
    const { user, onClose } = renderPanel();

    // O DialogHeader também tem o Cancelar do celular, escondido por CSS; este é o do rodapé
    const [, footerCancel] = screen.getAllByRole('button', { name: 'Cancelar' });
    await user.click(footerCancel!);
    await user.click(screen.getByRole('button', { name: 'Fechar' }));

    expect(onClose).toHaveBeenCalledTimes(2);
  });

  describe('transferência', () => {
    const optionsOf = (label: string) =>
      Array.from(screen.getByLabelText<HTMLSelectElement>(label).options)
        .filter((option) => !option.disabled)
        .map((option) => option.textContent);

    it('troca categoria e conta por De e Para, com o valor sem sinal', async () => {
      const { user } = renderPanel({ accounts: [CHECKING, CARD, RESERVE] });

      await user.click(typeButton('Transferência'));

      expect(typeButton('Transferência').getAttribute('aria-pressed')).toBe('true');
      expect(screen.queryByRole('group', { name: 'Categoria' })).toBeNull();
      expect(screen.queryByLabelText('Conta')).toBeNull();
      expect(screen.getByLabelText<HTMLSelectElement>('De').value).toBe('checking');
      expect(screen.getByLabelText<HTMLSelectElement>('Para').value).toBe('');
      expect(optionsOf('Para')).toEqual(['Cartão principal', 'Reserva']);
      expect(screen.getByText('R$')).toBeDefined();
      expect(screen.queryByText('−R$')).toBeNull();
    });

    it('salva a transferência com origem e destino', async () => {
      const { user, onClose } = renderPanel({ accounts: [CHECKING, CARD, RESERVE] });

      await user.click(typeButton('Transferência'));
      await user.type(amountInput(), '150000');
      await user.selectOptions(screen.getByLabelText('Para'), 'reserve');
      await user.click(screen.getByRole('button', { name: /Salvar/ }));

      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(service.createTransaction.mock.calls[0]?.[0]).toEqual({
        type: 'TRANSFER',
        amount: 150000,
        description: undefined,
        date: '2026-11-22',
        accountId: 'checking',
        toAccountId: 'reserve',
        tags: [],
      });
    });

    it('pede o destino e o limpa quando a origem vira a mesma conta', async () => {
      const { user } = renderPanel({ accounts: [CHECKING, CARD, RESERVE] });

      await user.click(typeButton('Transferência'));
      await user.type(amountInput(), '1000');
      await user.click(screen.getByRole('button', { name: /Salvar/ }));
      expect(screen.getByText(TRANSACTION_MESSAGES.toAccountRequired)).toBeDefined();

      await user.selectOptions(screen.getByLabelText('Para'), 'reserve');
      await user.selectOptions(screen.getByLabelText('De'), 'reserve');

      expect(screen.getByLabelText<HTMLSelectElement>('Para').value).toBe('');
      expect(optionsOf('Para')).toEqual(['Conta corrente', 'Cartão principal']);
      expect(service.createTransaction).not.toHaveBeenCalled();
    });

    it('volta para despesa sem levar o destino e pede a categoria de novo', async () => {
      const { user } = renderPanel({ accounts: [CHECKING, CARD, RESERVE] });

      await user.click(chip('Categoria', 'Saúde'));
      await user.click(typeButton('Transferência'));
      await user.selectOptions(screen.getByLabelText('Para'), 'reserve');
      await user.click(typeButton('Despesa'));

      expect(screen.getByLabelText<HTMLSelectElement>('Conta').value).toBe('checking');
      expect(chip('Categoria', 'Saúde').getAttribute('aria-pressed')).toBe('false');
    });

    it('com uma conta ativa só, avisa e não deixa salvar', async () => {
      const { user } = renderPanel({ accounts: [CHECKING] });

      await user.click(typeButton('Transferência'));

      expect(screen.getByText(NOT_ENOUGH_ACCOUNTS_MESSAGE, { exact: false })).toBeDefined();
      expect(screen.getByRole('link', { name: 'Criar conta' }).getAttribute('href')).toBe(
        '/contas',
      );
      expect(screen.getByRole<HTMLButtonElement>('button', { name: /Salvar/ }).disabled).toBe(true);
    });
  });
});
