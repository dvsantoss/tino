// @vitest-environment jsdom
import { CATEGORY_COLORS, CATEGORY_MESSAGES, TAG_MESSAGES } from '@repo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type AxiosResponse } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CategoriesScreen } from '@/domains/categories/components/CategoriesScreen';
import type { Category } from '@/domains/categories/services/categories';

const service = vi.hoisted(() => ({
  listCategories: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
  deleteCategory: vi.fn(),
  getCategoryDetail: vi.fn(),
}));

const tagsService = vi.hoisted(() => ({
  listTags: vi.fn(),
  renameTag: vi.fn(),
  deleteTag: vi.fn(),
}));

vi.mock('@/domains/categories/services/categories', () => service);
vi.mock('@/domains/tags/services/tags', () => tagsService);

const TAGS = [
  { id: 'trip', name: 'viagem', transactionCount: 3 },
  { id: 'work', name: 'trabalho', transactionCount: 1 },
  { id: 'old', name: 'antiga', transactionCount: 0 },
];

function category(overrides: Partial<Category> & Pick<Category, 'id' | 'name'>): Category {
  return {
    parentId: null,
    type: 'EXPENSE',
    color: CATEGORY_COLORS.food,
    transactionCount: 0,
    monthCount: 0,
    monthTotal: 0,
    ...overrides,
  };
}

const HOUSING = category({
  id: 'housing',
  name: 'Moradia',
  color: CATEGORY_COLORS.housing,
  monthCount: 3,
  monthTotal: 165000,
  transactionCount: 9,
});
const FOOD = category({
  id: 'food',
  name: 'Alimentação',
  monthCount: 19,
  monthTotal: 102040,
  transactionCount: 40,
});
const MARKET = category({
  id: 'market',
  name: 'Mercado',
  parentId: 'food',
  monthCount: 6,
  monthTotal: 61230,
});
const DELIVERY = category({
  id: 'delivery',
  name: 'Delivery',
  parentId: 'food',
  monthCount: 8,
  monthTotal: 16940,
});
const LEISURE = category({ id: 'leisure', name: 'Lazer' });
const SALARY = category({
  id: 'salary',
  name: 'Salário',
  type: 'INCOME',
  color: CATEGORY_COLORS.income,
  monthCount: 1,
  monthTotal: 500000,
});
const ALL = [LEISURE, DELIVERY, SALARY, FOOD, MARKET, HOUSING];

function apiError(status: number): AxiosError {
  const response = { status, data: { message: 'Erro' } } as AxiosResponse;
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, response);
}

function dialog() {
  return within(screen.getByRole('dialog'));
}

function renderScreen() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <CategoriesScreen />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

// A lista só existe depois do carregamento
async function findList() {
  return within(await screen.findByRole('region', { name: 'Lista de categorias' }));
}

function list() {
  return within(screen.getByRole('region', { name: 'Lista de categorias' }));
}

describe('CategoriesScreen', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    service.listCategories.mockResolvedValue(ALL);
    tagsService.listTags.mockResolvedValue(TAGS);
    // O painel completo tem os próprios testes; aqui basta um detalhe vazio
    service.getCategoryDetail.mockImplementation((id: string) =>
      Promise.resolve({
        id,
        month: '2026-11-01',
        months: [],
        typeMonthTotal: 0,
        budget: null,
        subcategories: [],
        places: [],
      }),
    );
  });

  it('avisa enquanto carrega', () => {
    service.listCategories.mockReturnValue(new Promise(() => {}));
    renderScreen();

    expect(screen.getByRole('status').textContent).toContain('Carregando categorias');
  });

  it('mostra o erro e tenta de novo', async () => {
    service.listCategories.mockRejectedValueOnce(new Error('falhou'));
    const user = renderScreen();

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Não foi possível carregar as categorias.',
    );

    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect((await findList()).getByRole('button', { name: /Moradia/ })).toBeTruthy();
  });

  it('mostra as abas com a contagem de categorias do tipo', async () => {
    renderScreen();

    expect(await screen.findByRole('tab', { name: 'Despesas · 3' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Receitas · 1' })).toBeTruthy();
  });

  it('lista a aba de despesas do maior total para o menor, com lançamentos e total do mês', async () => {
    renderScreen();

    const moradia = (await findList()).getByRole('button', { name: /Moradia/ });
    const buttons = list()
      .getAllByRole('button', { pressed: undefined })
      .filter((button) => button.hasAttribute('aria-pressed'))
      .map((button) => button.textContent);

    expect(moradia.textContent).toMatch(/Moradia3R\$\s1\.650,00/);
    expect(buttons[0]).toMatch(/^Moradia/);
    expect(buttons[1]).toMatch(/^Alimentação19R\$\s1\.020,40/);
    expect(buttons.at(-1)).toMatch(/^Lazer0R\$\s0,00/);
    expect(list().queryByRole('button', { name: /Salário/ })).toBeNull();
  });

  it('começa com a primeira categoria selecionada e mostra o painel dela', async () => {
    renderScreen();

    const panel = await screen.findByRole('region', { name: 'Detalhes de Moradia' });

    expect(within(panel).getByText(/R\$\s1\.650,00/)).toBeTruthy();
    expect(within(panel).getByRole('button', { name: 'Editar' })).toBeTruthy();
    expect(within(panel).getByRole('button', { name: 'Excluir' })).toBeTruthy();
  });

  it('abre as subcategorias só da categoria selecionada', async () => {
    const user = renderScreen();
    await findList();
    expect(list().queryByRole('button', { name: /Mercado/ })).toBeNull();

    await user.click(list().getByRole('button', { name: /Alimentação/ }));

    const market = list().getByRole('button', { name: /Mercado/ });
    expect(market.textContent).toMatch(/Mercado6R\$\s612,30/);
    expect(list().getByRole('button', { name: /Delivery/ })).toBeTruthy();
    expect(list().getByRole('button', { name: '+ subcategoria' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Detalhes de Alimentação' })).toBeTruthy();
  });

  it('seleciona uma subcategoria e mantém a categoria dela aberta', async () => {
    const user = renderScreen();
    await user.click((await findList()).getByRole('button', { name: /Alimentação/ }));

    await user.click(list().getByRole('button', { name: /Mercado/ }));

    expect(screen.getByRole('region', { name: 'Detalhes de Mercado' })).toBeTruthy();
    expect(list().getByRole('button', { name: /Delivery/ })).toBeTruthy();
  });

  it('alterna entre as abas e seleciona a primeira da aba', async () => {
    const user = renderScreen();
    await user.click(await screen.findByRole('tab', { name: 'Receitas · 1' }));

    expect(list().getByRole('button', { name: /Salário/ })).toBeTruthy();
    expect(list().queryByRole('button', { name: /Moradia/ })).toBeNull();
    expect(screen.getByRole('region', { name: 'Detalhes de Salário' })).toBeTruthy();
  });

  it('mostra o estado vazio da aba sem categorias, sem painel', async () => {
    service.listCategories.mockResolvedValue([HOUSING]);
    const user = renderScreen();

    await user.click(await screen.findByRole('tab', { name: 'Receitas · 0' }));

    expect(list().getByText('Nenhuma categoria de receita')).toBeTruthy();
    expect(list().getByRole('button', { name: 'Nova categoria' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: /Detalhes de/ })).toBeNull();
  });
  describe('formulário', () => {
    it('cria uma categoria com nome, tipo e cor, seleciona a nova e fecha o formulário', async () => {
      const created = category({
        id: 'pets',
        name: 'Pets',
        color: CATEGORY_COLORS.leisure,
        monthTotal: 0,
      });
      service.createCategory.mockResolvedValue(created);
      service.listCategories.mockResolvedValueOnce(ALL).mockResolvedValue([...ALL, created]);
      const user = renderScreen();

      await user.click(await screen.findByRole('button', { name: 'Nova categoria' }));
      await user.type(dialog().getByLabelText('Nome'), '  Pets ');
      await user.click(dialog().getByRole('radio', { name: 'Rosa' }));
      await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[0]!);

      // O TanStack Query passa um segundo argumento (contexto) ao mutationFn
      await waitFor(() => expect(service.createCategory).toHaveBeenCalled());
      expect(service.createCategory.mock.calls[0]?.[0]).toEqual({
        name: 'Pets',
        type: 'EXPENSE',
        color: CATEGORY_COLORS.leisure,
      });
      expect(await screen.findByRole('region', { name: 'Detalhes de Pets' })).toBeTruthy();
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('cria uma receita pela aba de receitas', async () => {
      service.createCategory.mockResolvedValue(
        category({ id: 'x', name: 'Bônus', type: 'INCOME' }),
      );
      const user = renderScreen();
      await user.click(await screen.findByRole('tab', { name: 'Receitas · 1' }));

      await user.click(screen.getByRole('button', { name: 'Nova categoria' }));

      expect(dialog().getByLabelText<HTMLSelectElement>('Tipo').value).toBe('INCOME');
    });

    it('cria uma subcategoria só com o nome, dentro da categoria', async () => {
      service.createCategory.mockResolvedValue(
        category({ id: 'feira', name: 'Feira', parentId: 'food' }),
      );
      const user = renderScreen();
      await user.click((await findList()).getByRole('button', { name: /Alimentação/ }));

      await user.click(list().getByRole('button', { name: '+ subcategoria' }));

      expect(dialog().getByText('Dentro de Alimentação')).toBeTruthy();
      expect(dialog().queryByLabelText('Tipo')).toBeNull();
      expect(dialog().queryByRole('radiogroup')).toBeNull();
      expect(dialog().queryByText('Cor')).toBeNull();

      await user.type(dialog().getByLabelText('Nome'), 'Feira');
      await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[0]!);

      await waitFor(() => expect(service.createCategory).toHaveBeenCalled());
      expect(service.createCategory.mock.calls[0]?.[0]).toEqual({
        name: 'Feira',
        parentId: 'food',
      });
    });

    it('edita nome e cor de uma categoria, com o tipo fixo', async () => {
      service.updateCategory.mockResolvedValue({ ...HOUSING, name: 'Casa' });
      const user = renderScreen();
      await user.click(
        within(await screen.findByRole('region', { name: 'Detalhes de Moradia' })).getByRole(
          'button',
          { name: 'Editar' },
        ),
      );

      expect(dialog().getByText('Editar categoria')).toBeTruthy();
      expect(dialog().queryByLabelText('Tipo')).toBeNull();
      expect(dialog().getByLabelText<HTMLInputElement>('Nome').value).toBe('Moradia');
      expect(dialog().getByRole<HTMLInputElement>('radio', { name: 'Índigo' }).checked).toBe(true);

      await user.clear(dialog().getByLabelText('Nome'));
      await user.type(dialog().getByLabelText('Nome'), 'Casa');
      await user.click(dialog().getByRole('radio', { name: 'Verde-água' }));
      await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[0]!);

      await waitFor(() =>
        expect(service.updateCategory).toHaveBeenCalledWith('housing', {
          name: 'Casa',
          color: CATEGORY_COLORS.subscriptions,
        }),
      );
    });

    it('edita só o nome de uma subcategoria', async () => {
      service.updateCategory.mockResolvedValue({ ...MARKET, name: 'Feira' });
      const user = renderScreen();
      await user.click((await findList()).getByRole('button', { name: /Alimentação/ }));
      await user.click(list().getByRole('button', { name: /Mercado/ }));

      await user.click(
        within(screen.getByRole('region', { name: 'Detalhes de Mercado' })).getByRole('button', {
          name: 'Editar',
        }),
      );
      expect(dialog().getByText('Editar subcategoria')).toBeTruthy();
      expect(dialog().queryByText('Cor')).toBeNull();

      await user.clear(dialog().getByLabelText('Nome'));
      await user.type(dialog().getByLabelText('Nome'), 'Feira');
      await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[0]!);

      await waitFor(() =>
        expect(service.updateCategory).toHaveBeenCalledWith('market', { name: 'Feira' }),
      );
    });

    it('mostra o erro do campo quando o nome está vazio, sem chamar a API', async () => {
      const user = renderScreen();
      await user.click(await screen.findByRole('button', { name: 'Nova categoria' }));

      await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[0]!);

      expect(dialog().getByText(CATEGORY_MESSAGES.nameRequired)).toBeTruthy();
      expect(service.createCategory).not.toHaveBeenCalled();
    });

    it('transforma o 409 em erro no campo nome e mantém o que foi digitado', async () => {
      service.createCategory.mockRejectedValue(apiError(409));
      const user = renderScreen();
      await user.click(await screen.findByRole('button', { name: 'Nova categoria' }));
      await user.type(dialog().getByLabelText('Nome'), 'Lazer');

      await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[0]!);

      expect(await dialog().findByText(CATEGORY_MESSAGES.nameTaken)).toBeTruthy();
      expect(dialog().getByLabelText<HTMLInputElement>('Nome').value).toBe('Lazer');
    });

    it('mostra o erro de falha ao salvar sem perder o digitado e deixa tentar de novo', async () => {
      service.createCategory.mockRejectedValueOnce(apiError(500));
      service.createCategory.mockResolvedValue(category({ id: 'pets', name: 'Pets' }));
      const user = renderScreen();
      await user.click(await screen.findByRole('button', { name: 'Nova categoria' }));
      await user.type(dialog().getByLabelText('Nome'), 'Pets');

      await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[0]!);

      expect((await dialog().findByRole('alert')).textContent).toContain('Não foi possível salvar');
      expect(dialog().getByLabelText<HTMLInputElement>('Nome').value).toBe('Pets');

      await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[0]!);

      await waitFor(() => expect(service.createCategory).toHaveBeenCalledTimes(2));
    });
  });
  describe('exclusão', () => {
    async function openDeletion(user: ReturnType<typeof renderScreen>, name: RegExp | string) {
      await user.click((await findList()).getByRole('button', { name }));
      await user.click(
        within(await screen.findByRole('region', { name: /^Detalhes de/ })).getByRole('button', {
          name: 'Excluir',
        }),
      );
    }

    it('só confirma quando a categoria não tem transações e as subcategorias saem junto', async () => {
      service.deleteCategory.mockResolvedValue(undefined);
      const user = renderScreen();

      await openDeletion(user, /Lazer/);

      expect(dialog().getByText('Excluir Lazer?')).toBeTruthy();
      expect(dialog().queryByLabelText('Mover transações para')).toBeNull();
      await user.click(dialog().getByRole('button', { name: 'Excluir' }));

      await waitFor(() => expect(service.deleteCategory).toHaveBeenCalled());
      expect(service.deleteCategory.mock.calls[0]?.[0]).toBe('leisure');
      expect(service.deleteCategory.mock.calls[0]?.[1]).toBeUndefined();
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('avisa das subcategorias que saem junto', async () => {
      const user = renderScreen();

      await openDeletion(user, /Alimentação/);

      expect(dialog().getByText('As subcategorias também serão excluídas.')).toBeTruthy();
    });

    it('com transações, pede o destino e só habilita Excluir depois de escolher', async () => {
      service.deleteCategory.mockResolvedValue(undefined);
      const user = renderScreen();

      await openDeletion(user, /Alimentação/);

      expect(dialog().getByText(/40 transações serão movidas/)).toBeTruthy();
      const confirm = dialog().getByRole<HTMLButtonElement>('button', { name: 'Excluir' });
      expect(confirm.disabled).toBe(true);

      await user.selectOptions(dialog().getByLabelText('Mover transações para'), 'leisure');
      expect(confirm.disabled).toBe(false);
      await user.click(confirm);

      await waitFor(() => expect(service.deleteCategory).toHaveBeenCalled());
      expect(service.deleteCategory.mock.calls[0]?.slice(0, 2)).toEqual(['food', 'leisure']);
    });

    it('lista como destino só categorias do mesmo tipo, sem a excluída nem as subcategorias', async () => {
      const user = renderScreen();

      await openDeletion(user, /Alimentação/);

      const options = within(dialog().getByLabelText('Mover transações para'))
        .getAllByRole('option')
        .map((option) => option.textContent);
      expect(options).toEqual(['Escolha uma categoria', 'Lazer', 'Moradia']);
    });

    it('rotula a subcategoria de destino com o nome do pai', async () => {
      const user = renderScreen();
      await user.click((await findList()).getByRole('button', { name: /Moradia/ }));

      await user.click(
        within(screen.getByRole('region', { name: 'Detalhes de Moradia' })).getByRole('button', {
          name: 'Excluir',
        }),
      );

      const options = within(dialog().getByLabelText('Mover transações para'))
        .getAllByRole('option')
        .map((option) => option.textContent);
      expect(options).toContain('Alimentação › Mercado');
    });

    it('orienta a criar outra categoria quando não há destino', async () => {
      service.listCategories.mockResolvedValue([HOUSING]);
      const user = renderScreen();

      await openDeletion(user, /Moradia/);

      expect(dialog().getByRole('alert').textContent).toContain('Crie outra categoria de despesa');
      expect(dialog().getByRole<HTMLButtonElement>('button', { name: 'Excluir' }).disabled).toBe(
        true,
      );
    });

    it('mostra o erro de falha ao excluir e mantém o diálogo aberto', async () => {
      service.deleteCategory.mockRejectedValue(apiError(500));
      const user = renderScreen();
      await openDeletion(user, /Lazer/);

      await user.click(dialog().getByRole('button', { name: 'Excluir' }));

      expect((await dialog().findByRole('alert')).textContent).toContain(
        'Não foi possível excluir',
      );
    });

    it('volta a seleção para a primeira da lista depois de excluir a selecionada', async () => {
      service.deleteCategory.mockResolvedValue(undefined);
      service.listCategories
        .mockResolvedValueOnce(ALL)
        .mockResolvedValue(ALL.filter((item) => item.id !== 'leisure'));
      const user = renderScreen();
      await openDeletion(user, /Lazer/);

      await user.click(dialog().getByRole('button', { name: 'Excluir' }));

      expect(await screen.findByRole('region', { name: 'Detalhes de Moradia' })).toBeTruthy();
    });
  });

  describe('aba Tags', () => {
    function apiError(status: number, message: string): AxiosError {
      const response = { status, data: { message } } as AxiosResponse;
      return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, response);
    }

    async function openTags(user: ReturnType<typeof userEvent.setup>) {
      await user.click(await screen.findByRole('tab', { name: 'Tags · 3' }));
      return within(screen.getByRole('list', { name: 'Tags' }));
    }

    it('lista as tags com a contagem, sem o painel da categoria', async () => {
      const user = renderScreen();
      const tags = await openTags(user);

      expect(screen.getByRole('tab', { name: 'Tags · 3' }).getAttribute('aria-selected')).toBe(
        'true',
      );
      expect(tags.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
        '#viagem3RenomearExcluir',
        '#trabalho1RenomearExcluir',
        '#antiga0RenomearExcluir',
      ]);
      expect(screen.queryByRole('heading', { name: 'Moradia' })).toBeNull();
    });

    it('mostra o vazio sem tags', async () => {
      tagsService.listTags.mockResolvedValue([]);
      const user = renderScreen();

      await user.click(await screen.findByRole('tab', { name: 'Tags · 0' }));

      expect(screen.getByText(/Nenhuma tag ainda/)).toBeTruthy();
    });

    it('renomeia, e o nome de outra tag aparece como erro no campo', async () => {
      tagsService.renameTag
        .mockRejectedValueOnce(apiError(409, TAG_MESSAGES.nameTaken('trabalho')))
        .mockResolvedValue({ id: 'trip', name: 'viagem-recife' });
      const user = renderScreen();
      const tags = await openTags(user);

      await user.click(tags.getByRole('button', { name: 'Renomear #viagem' }));
      const name = dialog().getByLabelText('Nome');
      await user.clear(name);
      await user.type(name, 'trabalho');
      await user.click(dialog().getAllByRole('button', { name: 'Salvar' }).at(-1)!);

      expect(await dialog().findByText('Já existe a tag #trabalho.')).toBeTruthy();

      await user.clear(name);
      await user.type(name, 'viagem recife');
      await user.click(dialog().getAllByRole('button', { name: 'Salvar' }).at(-1)!);

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(tagsService.renameTag.mock.calls.at(-1)).toEqual(['trip', 'viagem-recife']);
    });

    it('não manda nome inválido para a API', async () => {
      const user = renderScreen();
      const tags = await openTags(user);

      await user.click(tags.getByRole('button', { name: 'Renomear #viagem' }));
      await user.clear(dialog().getByLabelText('Nome'));
      await user.type(dialog().getByLabelText('Nome'), 'viagem!');
      await user.click(dialog().getAllByRole('button', { name: 'Salvar' }).at(-1)!);

      expect(dialog().getByText(TAG_MESSAGES.nameInvalid)).toBeTruthy();
      expect(tagsService.renameTag).not.toHaveBeenCalled();
    });

    it('exclui depois de confirmar, avisando quantas transações perdem a tag', async () => {
      tagsService.deleteTag.mockResolvedValue(undefined);
      const user = renderScreen();
      const tags = await openTags(user);

      await user.click(tags.getByRole('button', { name: 'Excluir #viagem' }));

      expect(dialog().getByText('Excluir #viagem?')).toBeTruthy();
      expect(dialog().getByText('Ela sai de 3 transações; as transações continuam.')).toBeTruthy();
      await user.click(dialog().getByRole('button', { name: 'Excluir' }));

      await waitFor(() => expect(tagsService.deleteTag).toHaveBeenCalled());
      expect(tagsService.deleteTag.mock.calls[0]?.[0]).toBe('trip');
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('voltar a uma aba de categoria mostra as categorias de novo', async () => {
      const user = renderScreen();
      await openTags(user);

      await user.click(screen.getByRole('tab', { name: 'Despesas · 3' }));

      expect(screen.queryByRole('list', { name: 'Tags' })).toBeNull();
      expect(list().getByText('Moradia')).toBeTruthy();
    });
  });
});
