// @vitest-environment jsdom
import { CATEGORY_COLORS } from '@repo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BudgetsScreen } from '@/domains/budgets/components/BudgetsScreen';
import type {
  BudgetProgress,
  CategoryProgress,
  MonthBudgets,
} from '@/domains/budgets/services/budgets';
import { category } from '@/shared/testing/fixtures';

const service = vi.hoisted(() => ({
  getBudgets: vi.fn(),
  getBudgetProgress: vi.fn(),
  getBudgetMonths: vi.fn(),
  saveBudgets: vi.fn(),
  copyBudgets: vi.fn(),
}));
const categoriesService = vi.hoisted(() => ({ listCategories: vi.fn() }));
const media = vi.hoisted(() => ({ isDesktop: true }));
const navigation = vi.hoisted(() => ({ params: new URLSearchParams(), push: vi.fn() }));

vi.mock('@/domains/budgets/services/budgets', () => service);
vi.mock('@/domains/categories/services/categories', () => categoriesService);
vi.mock('@/shared/hooks/useMediaQuery', () => ({ useMediaQuery: () => media.isDesktop }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => navigation.params,
  useRouter: () => ({ push: navigation.push, replace: vi.fn() }),
  usePathname: () => '/orcamentos',
}));

const NBSP = ' ';
const FOOD = category({ id: 'food', name: 'Alimentação' });
const MARKET = category({ id: 'market', name: 'Mercado', parentId: 'food' });
const HOUSING = category({ id: 'housing', name: 'Moradia', color: CATEGORY_COLORS.housing });
const LEISURE = category({ id: 'leisure', name: 'Lazer' });
const SALARY = category({ id: 'salary', name: 'Salário', type: 'INCOME' });

// Hoje é dezembro de 2026; o mês anterior é novembro
const BY_MONTH: Record<string, MonthBudgets['budgets']> = {
  '2026-12': [
    { categoryId: 'housing', amount: 170000 },
    { categoryId: 'food', amount: 90000 },
  ],
  '2026-11': [{ categoryId: 'food', amount: 80000 }],
  '2027-01': [{ categoryId: 'housing', amount: 170000 }],
};

type ProgressOverrides = Partial<Omit<BudgetProgress, 'categories'>> & {
  categories?: Partial<CategoryProgress>[];
};

function progress(month: string, overrides: ProgressOverrides = {}): BudgetProgress {
  const { categories = [], ...rest } = overrides;
  return {
    month,
    today: '2026-12-10',
    daily: [],
    commitments: [],
    nextMonthCommitted: 0,
    ...rest,
    categories: categories.map((item) => ({
      categoryId: 'food',
      spent: 0,
      committed: 0,
      history: [],
      ...item,
    })),
  };
}

// Dezembro: Moradia em 97% com a internet que vai estourar, Alimentação passou, Lazer sem orçamento
const DECEMBER = progress('2026-12', {
  categories: [
    { categoryId: 'housing', spent: 165000, committed: 9990 },
    {
      categoryId: 'food',
      spent: 102040,
      history: ['07', '08', '09', '10', '11', '12'].map((month, index) => ({
        month: `2026-${month}`,
        spent: index === 2 ? 95000 : 80000,
        budget: 90000,
      })),
    },
    { categoryId: 'leisure', spent: 26000, committed: 80000 },
  ],
  daily: [
    { date: '2026-12-05', amount: 165000 },
    { date: '2026-12-08', amount: 102040 },
    { date: '2026-12-28', amount: 9990 },
  ],
  commitments: [
    { id: 't1', date: '2026-12-15', description: 'Passagem', amount: 80000, categoryId: 'leisure' },
    { id: 't2', date: '2026-12-28', description: 'Internet', amount: 9990, categoryId: 'housing' },
  ],
  nextMonthCommitted: 165000,
});

const PROGRESS_BY_MONTH: Record<string, BudgetProgress> = {
  '2026-12': DECEMBER,
  '2026-11': progress('2026-11', { categories: [{ categoryId: 'food', spent: 70000 }] }),
  '2027-01': progress('2027-01', {
    categories: [{ categoryId: 'housing', committed: 165000 }],
    daily: [{ date: '2027-01-05', amount: 165000 }],
    commitments: [
      {
        id: 't3',
        date: '2027-01-05',
        description: 'Aluguel',
        amount: 165000,
        categoryId: 'housing',
      },
    ],
  }),
};

// Texto visível com espaço comum no lugar do NBSP do formatBRL
const text = (element: Element | null) => (element?.textContent ?? '').replaceAll(NBSP, ' ');

function apiError(status: number, message = 'Erro'): AxiosError {
  const response = { status, data: { message } } as AxiosResponse;
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, response);
}

function renderScreen() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <BudgetsScreen />
    </QueryClientProvider>,
  );
  return userEvent.setup();
}

const dialog = () => within(screen.getByRole('dialog'));

// O foco vai para o primeiro campo um quadro depois de abrir: digitar antes perderia teclas
async function openEditForm(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: 'Editar orçamento' }));
  await waitFor(() => expect(document.activeElement).toBe(dialog().getByLabelText('Moradia')));
}

describe('BudgetsScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-10T12:00:00Z') });
    media.isDesktop = true;
    navigation.params = new URLSearchParams();
    categoriesService.listCategories.mockResolvedValue([FOOD, MARKET, HOUSING, LEISURE, SALARY]);
    service.getBudgets.mockImplementation((month: string) =>
      Promise.resolve({ month, budgets: BY_MONTH[month] ?? [] }),
    );
    service.getBudgetProgress.mockImplementation((month: string) =>
      Promise.resolve(PROGRESS_BY_MONTH[month] ?? progress(month)),
    );
    service.saveBudgets.mockImplementation((months: MonthBudgets[]) => Promise.resolve(months));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('mostra o mês e as categorias de despesa com orçado, gasto, restante e percentual', async () => {
    renderScreen();

    const table = await screen.findByRole('table');
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows.map(text)).toEqual([
      'MoradiaR$ 1.700,00R$ 1.650,00+ R$ 99,90 comprometido−R$ 49,9097%',
      'AlimentaçãoMercadoR$ 900,00R$ 1.020,40−R$ 120,40113%',
      'Lazersem orçamento definido—R$ 260,00+ R$ 800,00 comprometido—Definir orçamento',
    ]);
    expect(screen.getByText('dez 2026')).toBeTruthy();
    expect(screen.queryByText('Salário')).toBeNull();
    expect(screen.queryByText('Total orçado')).toBeNull();
    expect(service.getBudgets).toHaveBeenCalledWith('2026-12');
    expect(service.getBudgetProgress).toHaveBeenCalledWith('2026-12');
  });

  it('"Definir orçamento" abre o formulário no campo da categoria e salva o mês inteiro', async () => {
    const user = renderScreen();

    await user.click(await screen.findByRole('button', { name: 'Definir orçamento' }));
    const field = dialog().getByLabelText('Lazer');
    await waitFor(() => expect(document.activeElement).toBe(field));
    await user.type(field, '50000');
    await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[1]!);

    await waitFor(() =>
      expect(service.saveBudgets).toHaveBeenCalledWith([
        {
          month: '2026-12',
          budgets: [
            { categoryId: 'housing', amount: 170000 },
            { categoryId: 'food', amount: 90000 },
            { categoryId: 'leisure', amount: 50000 },
          ],
        },
      ]),
    );
  });

  it('apagar o valor tira o orçamento da categoria', async () => {
    const user = renderScreen();

    await openEditForm(user);
    await user.clear(dialog().getByLabelText('Alimentação'));
    await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[1]!);

    await waitFor(() =>
      expect(service.saveBudgets).toHaveBeenCalledWith([
        { month: '2026-12', budgets: [{ categoryId: 'housing', amount: 170000 }] },
      ]),
    );
  });

  it('o valor ganha vírgula e milhar enquanto se digita', async () => {
    const user = renderScreen();

    await openEditForm(user);
    const field = dialog().getByLabelText<HTMLInputElement>('Lazer');
    await user.type(field, '123456');
    expect(field.value).toBe('1.234,56');
    await user.type(field, 'abc');
    expect(field.value).toBe('1.234,56');
  });

  it('o "+" soma R$ 10 a cada toque, também no campo vazio', async () => {
    const user = renderScreen();

    await openEditForm(user);
    const plus = dialog().getByRole('button', { name: 'Somar R$ 10 em Lazer' });
    await user.click(plus);
    await user.click(plus);
    await user.click(plus);
    expect(dialog().getByLabelText<HTMLInputElement>('Lazer').value).toBe('30,00');
    await user.click(dialog().getByRole('button', { name: 'Somar R$ 10 em Moradia' }));
    expect(dialog().getByLabelText<HTMLInputElement>('Moradia').value).toBe('1.710,00');
    await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[1]!);

    await waitFor(() =>
      expect(service.saveBudgets).toHaveBeenCalledWith([
        {
          month: '2026-12',
          budgets: [
            { categoryId: 'housing', amount: 171000 },
            { categoryId: 'food', amount: 90000 },
            { categoryId: 'leisure', amount: 3000 },
          ],
        },
      ]),
    );
  });

  it('falha ao salvar mostra o erro sem perder o digitado', async () => {
    service.saveBudgets.mockRejectedValueOnce(apiError(500));
    const user = renderScreen();

    await openEditForm(user);
    const field = dialog().getByLabelText<HTMLInputElement>('Lazer');
    await user.type(field, '32100');
    await user.click(dialog().getAllByRole('button', { name: 'Salvar' })[1]!);

    expect((await dialog().findByRole('alert')).textContent).toBe(
      'Não foi possível salvar. Tente de novo.',
    );
    expect(field.value).toBe('321,00');
  });

  it('pergunta antes de descartar o que foi digitado', async () => {
    const user = renderScreen();

    await openEditForm(user);
    await user.type(dialog().getByLabelText('Lazer'), '10');
    await user.click(dialog().getByRole('button', { name: 'Fechar' }));

    expect(dialog().getByRole('group', { name: 'Descartar as alterações?' })).toBeTruthy();
    await user.click(dialog().getByRole('button', { name: 'Continuar editando' }));
    expect(dialog().getByLabelText<HTMLInputElement>('Lazer').value).toBe('0,10');
  });

  // Dentro da lista rolável, a pergunta ficava fora da vista e o modal parecia não fechar
  it('a pergunta de descartar fica fora da lista rolável e "Descartar" fecha', async () => {
    const user = renderScreen();

    await openEditForm(user);
    await user.type(dialog().getByLabelText('Lazer'), '10');
    await user.click(dialog().getByRole('button', { name: 'Fechar' }));

    const scrollArea = dialog().getByRole('list').parentElement!;
    const question = dialog().getByRole('group', { name: 'Descartar as alterações?' });
    expect(scrollArea.contains(question)).toBe(false);

    await user.click(dialog().getByRole('button', { name: 'Descartar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('troca de mês pela URL', async () => {
    const user = renderScreen();

    await user.click(await screen.findByRole('button', { name: 'Próximo mês' }));
    expect(navigation.push).toHaveBeenCalledWith('/orcamentos?mes=2027-01', { scroll: false });
  });

  it('lê o mês da URL e mostra um mês sem orçamento com todas as linhas a definir', async () => {
    navigation.params = new URLSearchParams('mes=2027-02');
    renderScreen();

    expect(await screen.findAllByRole('button', { name: 'Definir orçamento' })).toHaveLength(3);
    expect(screen.getByText('fev 2027')).toBeTruthy();
    expect(service.getBudgets).toHaveBeenCalledWith('2027-02');
  });

  it('"Copiar do mês anterior" fica desabilitado sem orçamento no mês anterior', async () => {
    navigation.params = new URLSearchParams('mes=2026-11');
    renderScreen();

    await screen.findByRole('table');
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: 'Copiar do mês anterior' }).disabled,
    ).toBe(true);
  });

  it('"Copiar do mês anterior" fica habilitado com orçamento no mês anterior', async () => {
    renderScreen();

    await waitFor(() =>
      expect(
        screen.getByRole<HTMLButtonElement>('button', { name: 'Copiar do mês anterior' }).disabled,
      ).toBe(false),
    );
  });

  it('mostra erro com "Tentar de novo"', async () => {
    service.getBudgets.mockRejectedValue(apiError(500));
    const user = renderScreen();

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Não foi possível carregar os orçamentos.',
    );
    service.getBudgets.mockResolvedValue({ month: '2026-12', budgets: [] });
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(await screen.findByRole('table')).toBeTruthy();
  });

  it('sem categorias de despesa, leva para Categorias', async () => {
    categoriesService.listCategories.mockResolvedValue([SALARY]);
    renderScreen();

    expect(
      (await screen.findByRole('link', { name: 'Criar categorias' })).getAttribute('href'),
    ).toBe('/categorias');
  });

  it('no celular mostra a lista, o mês abaixo da topbar e o "Editar"', async () => {
    media.isDesktop = false;
    renderScreen();

    const list = await screen.findByRole('region', { name: 'Orçamento por categoria' });
    expect(list.textContent).toContain('Moradia');
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByRole('button', { name: 'Editar' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mês anterior' })).toBeTruthy();
  });

  describe('ritmo do mês', () => {
    const pace = async () => screen.findByRole('region', { name: 'Ritmo do mês' });
    const cards = (region: HTMLElement) =>
      within(region)
        .getAllByRole('term')
        .map((term) => `${text(term)} ${text(term.nextElementSibling)}`);

    it('no mês atual estourado, diz quanto passou, a distância do ritmo e os 4 cartões', async () => {
      renderScreen();
      const region = await pace();

      expect(text(region)).toContain('Passou do orçamento em');
      expect(within(region).getByTestId('free-amount').textContent).toBe('170,30');
      expect(within(region).getByTestId('free-amount').className).toContain('text-alert');
      expect(text(region)).toContain('Você está R$ 1.831,69 acima do ritmo ideal.');
      expect(text(region)).not.toContain('por dia');
      expect(cards(region)).toEqual([
        'Orçado R$ 2.600,00',
        'Gasto R$ 2.670,40',
        'Comprometido R$ 99,90',
        'Ideal até hoje R$ 838,71',
      ]);
      expect(within(region).getByTestId('pace-chart')).toBeTruthy();
    });

    it('com livre positivo, mostra até quando e o valor por dia contando hoje', async () => {
      service.getBudgetProgress.mockResolvedValue({
        ...DECEMBER,
        categories: DECEMBER.categories.map((item) =>
          item.categoryId === 'food' ? { ...item, spent: 30000 } : item,
        ),
      });
      renderScreen();
      const region = await pace();

      expect(text(region)).toContain('Livre para gastar até 31/12');
      expect(within(region).getByTestId('free-amount').textContent).toBe('550,10');
      expect(text(region)).toContain(
        'Cerca de R$ 25 por dia. Você está R$ 1.111,29 acima do ritmo ideal.',
      );
    });

    it('com livre exatamente zero, segue "Livre para gastar", sem valor diário', async () => {
      // Orçado 2.600,00 = 1.650,00 + 99,90 de Moradia + 850,10 de Alimentação
      service.getBudgetProgress.mockResolvedValue({
        ...DECEMBER,
        categories: DECEMBER.categories.map((item) =>
          item.categoryId === 'food' ? { ...item, spent: 85010 } : item,
        ),
      });
      renderScreen();
      const region = await pace();

      expect(text(region)).toContain('Livre para gastar até 31/12');
      expect(within(region).getByTestId('free-amount').textContent).toBe('0,00');
      expect(within(region).getByTestId('free-amount').className).not.toContain('text-alert');
      expect(text(region)).not.toContain('por dia');
    });

    it('no mês passado, diz quanto sobrou, sem frase, ideal nem marcador de hoje', async () => {
      navigation.params = new URLSearchParams('mes=2026-11');
      renderScreen();
      const region = await pace();

      expect(text(region)).toContain('Sobrou em novembro');
      expect(within(region).getByTestId('free-amount').textContent).toBe('100,00');
      expect(text(region)).not.toContain('ritmo ideal');
      expect(cards(region)).toEqual([
        'Orçado R$ 800,00',
        'Gasto R$ 700,00',
        'Comprometido R$ 0,00',
      ]);
      expect(screen.queryByTestId('bar-today')).toBeNull();
    });

    it('no mês futuro, tudo é comprometido e o valor por dia usa o mês inteiro', async () => {
      navigation.params = new URLSearchParams('mes=2027-01');
      renderScreen();
      const region = await pace();

      expect(text(region)).toContain('Livre para gastar em janeiro');
      expect(within(region).getByTestId('free-amount').textContent).toBe('50,00');
      expect(text(region)).toContain('Cerca de R$ 2 por dia.');
      expect(cards(region)).toEqual([
        'Orçado R$ 1.700,00',
        'Gasto R$ 0,00',
        'Comprometido R$ 1.650,00',
      ]);
      const housing = within(screen.getByRole('table')).getByRole('row', { name: /Moradia/ });
      expect(text(housing)).toContain('R$ 0,00+ R$ 1.650,00 comprometido');
    });

    it('no mês sem orçamento, convida a definir', async () => {
      navigation.params = new URLSearchParams('mes=2027-02');
      renderScreen();
      const region = await pace();

      expect(text(region)).toContain(
        'Defina o orçamento de fevereiro para ver quanto ainda pode gastar.',
      );
      expect(within(region).getByRole('button', { name: 'Editar orçamento' })).toBeTruthy();
      expect(within(region).queryByTestId('free-amount')).toBeNull();
    });

    it('falha no acompanhamento mostra "Tentar de novo" e busca de novo', async () => {
      service.getBudgetProgress.mockRejectedValue(apiError(500));
      const user = renderScreen();

      expect(text(await screen.findByRole('alert'))).toContain(
        'Não foi possível carregar os orçamentos.',
      );
      service.getBudgetProgress.mockResolvedValue(DECEMBER);
      await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
      expect(await pace()).toBeTruthy();
    });
  });

  describe('tabela', () => {
    it('desenha o gasto, o comprometido hachurado e o marcador de hoje na barra', async () => {
      renderScreen();
      const table = await screen.findByRole('table');
      const housing = within(table).getByRole('row', { name: /Moradia/ });
      const food = within(table).getByRole('row', { name: /Alimentação/ });

      expect(parseFloat(within(housing).getByTestId('bar-spent').style.width)).toBeCloseTo(
        (165000 / 170000) * 100,
      );
      expect(within(housing).getByTestId('bar-committed').className).toContain('bg-hatch-stripes');
      expect(parseFloat(within(housing).getByTestId('bar-today').style.left)).toBeCloseTo(
        (10 / 31) * 100,
      );
      expect(within(food).getByTestId('bar-spent').className).toContain('bg-alert');
      expect(within(food).queryByTestId('bar-committed')).toBeNull();
    });

    it('pinta restante e percentual pelo nível', async () => {
      renderScreen();
      const table = await screen.findByRole('table');
      const cells = (name: RegExp) =>
        within(within(table).getByRole('row', { name })).getAllByRole('cell');

      expect(cells(/Moradia/)[3]!.className).toContain('text-caution');
      expect(cells(/Alimentação/)[3]!.className).toContain('text-alert');
    });

    it('mostra os 6 meses, destacando os que passaram do orçamento', async () => {
      renderScreen();
      const food = within(await screen.findByRole('table')).getByRole('row', {
        name: /Alimentação/,
      });
      const bars = [
        ...within(food).getByTestId('history-bars').querySelectorAll<HTMLElement>('[data-tone]'),
      ];

      expect(bars.map((bar) => bar.dataset.tone)).toEqual([
        'base',
        'base',
        'over',
        'base',
        'base',
        'current-alert',
      ]);
    });
  });

  describe('pede atenção', () => {
    const attention = async () => screen.findByRole('region', { name: 'Pede atenção' });

    it('lista o que passou, o que vai passar, o sem orçamento e o próximo mês, nessa ordem', async () => {
      renderScreen();
      const items = within(await attention())
        .getAllByRole('listitem')
        .map(text);

      expect(items).toEqual([
        'PASSOUAlimentação passou R$ 120,40 do orçamento, com 21 dias ainda pela frente.',
        'VAI PASSARMoradia já usou 97%. Internet de R$ 99,90 vence dia 28 e vai estourar em R$ 49,90.',
        'SEM ORÇAMENTOLazer tem R$ 800,00 lançados para 15/12 e não tem orçamento.',
        'PRÓXIMO MÊSJaneiro já tem R$ 1.650,00 comprometidos.',
      ]);
      expect(text(await attention())).toContain(
        'Se uma não for acontecer, exclua-a em Transações.',
      );
    });

    it('sem nada em risco, diz que está tudo em dia', async () => {
      navigation.params = new URLSearchParams('mes=2026-11');
      renderScreen();

      expect(text(await attention())).toContain('Nada pede atenção em novembro.');
      expect(within(await attention()).queryAllByRole('listitem')).toHaveLength(0);
    });
  });

  it('o formulário mostra o já comprometido ao lado de cada categoria', async () => {
    const user = renderScreen();
    await openEditForm(user);
    const itemOf = (name: string) => dialog().getByLabelText(name).closest('li');

    expect(text(itemOf('Moradia'))).toContain('já comprometido: R$ 99,90');
    expect(text(itemOf('Lazer'))).toContain('já comprometido: R$ 800,00');
    expect(text(itemOf('Alimentação'))).not.toContain('já comprometido');
  });

  it('no celular mostra o livre, os 3 cartões, a lista com barra e o "Pede atenção"', async () => {
    media.isDesktop = false;
    renderScreen();

    const region = await screen.findByRole('region', { name: 'Ritmo do mês' });
    expect(text(region)).toContain('Você está R$ 1.832 acima do ritmo ideal.');
    expect(text(screen.getByRole('region', { name: 'Totais' }))).toBe(
      'Orçado2.600Gasto2.670Usado103%',
    );
    const items = within(screen.getByRole('region', { name: 'Orçamento por categoria' }))
      .getAllByRole('listitem')
      .map(text);
    expect(items[0]).toBe(
      'Moradiapassou R$ 49,90R$ 1.650,00 de R$ 1.700,00 · 97% · + R$ 99,90 comprometido',
    );
    expect(items[2]).toBe('LazerR$ 260,00 gasto · + R$ 800,00 comprometidoDefinir orçamento');
    expect(screen.getAllByTestId('budget-progress-bar')).toHaveLength(2);
    expect(screen.getByRole('region', { name: 'Pede atenção' })).toBeTruthy();
  });
});
