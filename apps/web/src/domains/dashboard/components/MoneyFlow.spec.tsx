// @vitest-environment jsdom
import type { UseQueryResult } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { MoneyFlow } from '@/domains/dashboard/components/MoneyFlow';
import type { DashboardFlow, FlowItem } from '@/domains/dashboard/services/dashboard';

const NBSP = ' ';
const brl = (text: string) => text.replace('R$ ', `R$${NBSP}`);

const items = (rows: [string, string, number][]): FlowItem[] =>
  rows.map(([name, color, amount]) => ({ id: name, name, color, amount }));

// Exemplo do artboard (novembro 2026)
function flow(overrides: Partial<DashboardFlow> = {}): DashboardFlow {
  return {
    month: '2026-11',
    income: items([
      ['Salário', '#17794A', 580000],
      ['Freelas', '#17794A', 105000],
    ]),
    expenses: items([
      ['Moradia', '#6E7FD9', 165000],
      ['Alimentação', '#E0A44A', 102040],
      ['Transporte', '#4FA3C7', 48600],
      ['Lazer', '#D9779C', 41200],
      ['Saúde', '#9B85D6', 29800],
      ['Outros', '#A3A39E', 26000],
      ['Assinaturas', '#4FB3A2', 18600],
    ]),
    subcategoryExpenses: items([
      ['Aluguel', '#6E7FD9', 150000],
      ['Moradia', '#6E7FD9', 15000],
      ['Alimentação', '#E0A44A', 102040],
      ['Transporte', '#4FA3C7', 48600],
      ['Lazer', '#D9779C', 41200],
    ]),
    ...overrides,
  };
}

function query(overrides: Partial<UseQueryResult<DashboardFlow>> = {}) {
  return {
    data: flow(),
    isError: false,
    refetch: vi.fn(),
    ...overrides,
  } as unknown as UseQueryResult<DashboardFlow>;
}

const ACCOUNT = '0197a0b2-0000-7000-8000-000000000002';

function renderWidget(result = query()) {
  render(
    <MoneyFlow query={result} month="2026-11" accountIds={[ACCOUNT]} currentMonth="2026-12" />,
  );
  return screen.getByRole('region', { name: 'Para onde foi o dinheiro' });
}

const svgTexts = (widget: HTMLElement) =>
  [...widget.querySelectorAll('svg text')].map((node) => node.textContent);

describe('MoneyFlow', () => {
  it('mostra a alternância e o diagrama do exemplo do artboard', () => {
    const widget = renderWidget();

    const toggle = within(widget).getByRole('group', { name: 'Detalhe dos destinos' });
    expect(
      within(toggle).getByRole('button', { name: 'Categorias' }).getAttribute('aria-pressed'),
    ).toBe('true');
    expect(
      within(toggle).getByRole('button', { name: 'Subcategorias' }).getAttribute('aria-pressed'),
    ).toBe('false');
    expect(within(toggle).queryByRole('button', { name: 'Contas' })).toBeNull();
    expect(svgTexts(widget)).toEqual(
      [
        'Salário',
        'R$ 5.800',
        'Freelas · R$ 1.050',
        'Entradas',
        'R$ 6.850',
        'Moradia · R$ 1.650',
        'Alimentação · R$ 1.020',
        'Transporte · R$ 486',
        'Lazer · R$ 412',
        'Saúde, outros e assinaturas · R$ 744',
        'Sobrou · R$ 2.538',
      ].map(brl),
    );
  });

  it('pinta barras e faixas com a cor do destino, "Sobrou" em verde e fontes em tinta', () => {
    const widget = renderWidget();

    const destinations = within(widget).getAllByTestId('sankey-destination');
    expect(destinations[0]!.style.fill).toBe('rgb(110, 127, 217)');
    expect(destinations[4]!.style.fill).toBe('rgb(163, 163, 158)');
    expect(destinations[5]!.getAttribute('class')).toContain('fill-positive');
    const bands = within(widget).getAllByTestId('sankey-band');
    expect(bands).toHaveLength(8);
    expect(bands[0]!.getAttribute('class')).toContain('fill-ink/10');
    expect(bands[2]!.getAttribute('fill-opacity')).toBe('0.3');
    expect(bands[7]!.getAttribute('class')).toContain('fill-positive/30');
    for (const source of within(widget).getAllByTestId('sankey-source')) {
      expect(source.getAttribute('class')).toContain('fill-ink');
    }
  });

  it('em "Subcategorias", troca os destinos e volta', async () => {
    const user = userEvent.setup();
    const widget = renderWidget();

    await user.click(within(widget).getByRole('button', { name: 'Subcategorias' }));

    expect(
      within(widget).getByRole('button', { name: 'Subcategorias' }).getAttribute('aria-pressed'),
    ).toBe('true');
    expect(svgTexts(widget)).toContain(brl('Aluguel · R$ 1.500'));
    expect(svgTexts(widget)).toContain(brl('Moradia · R$ 150'));
    expect(svgTexts(widget).some((text) => text?.startsWith('Saúde'))).toBe(false);

    await user.click(within(widget).getByRole('button', { name: 'Categorias' }));

    expect(svgTexts(widget)).toContain(brl('Moradia · R$ 1.650'));
  });

  it('com despesas maiores que as receitas, mostra "Do saldo" e não mostra "Sobrou"', () => {
    const widget = renderWidget(
      query({ data: flow({ income: items([['Salário', '#17794A', 400000]]) }) }),
    );

    expect(svgTexts(widget)).toContain(brl('Do saldo · R$ 312'));
    expect(svgTexts(widget).some((text) => text?.startsWith('Sobrou'))).toBe(false);
  });

  it('descreve o fluxo para leitor de tela, com a imagem e a tabela', () => {
    const widget = renderWidget();

    expect(
      within(widget).getByRole('group', {
        name: brl('Fluxo de novembro: R$ 6.850 de entradas divididos entre 6 destinos'),
      }),
    ).toBeTruthy();
    const table = within(widget).getByRole('table', {
      name: 'Para onde foi o dinheiro em novembro',
    });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(8);
    expect(rows[0]!.textContent).toBe(brl('SalárioEntradasR$ 5.800,00'));
    expect(rows[7]!.textContent).toBe(brl('EntradasSobrouR$ 2.537,60'));
  });

  it('sem receita nem despesa no mês, mostra a mensagem sem diagrama e sem alternância', () => {
    const widget = renderWidget(
      query({ data: flow({ income: [], expenses: [], subcategoryExpenses: [] }) }),
    );

    expect(within(widget).getByText('Nenhuma receita ou despesa em novembro.')).toBeTruthy();
    expect(widget.querySelector('svg')).toBeNull();
    expect(within(widget).queryByRole('group')).toBeNull();
  });

  it('enquanto carrega, mostra o aviso no espaço do widget', () => {
    const widget = renderWidget(query({ data: undefined }));

    expect(within(widget).getByRole('status').textContent).toBe(
      'Carregando para onde foi o dinheiro…',
    );
  });

  it('no erro, mostra a mensagem e tenta de novo', async () => {
    const user = userEvent.setup();
    const result = query({ data: undefined, isError: true });
    const widget = renderWidget(result);

    const alert = within(widget).getByRole('alert');
    expect(alert.textContent).toContain('Não foi possível carregar para onde foi o dinheiro.');
    await user.click(within(alert).getByRole('button', { name: 'Tentar de novo' }));
    expect(result.refetch).toHaveBeenCalled();
  });

  it('cada parte é um link para o extrato do mês e das contas, com o resumo como nome', () => {
    const widget = renderWidget();
    const hrefOf = (name: RegExp) =>
      within(widget).getByRole('link', { name }).getAttribute('href');
    const month = `de=2026-11-01&ate=2026-11-30&conta=${ACCOUNT}`;

    expect(hrefOf(/^Moradia · /)).toBe(`/transacoes?${month}&categoria=Moradia`);
    expect(hrefOf(/^Saúde, outros e assinaturas · /)).toBe(
      `/transacoes?${month}&categoria=Sa%C3%BAde,Outros,Assinaturas`,
    );
    expect(hrefOf(/^Salário · /)).toBe(`/transacoes?${month}&categoria=Sal%C3%A1rio`);
    expect(hrefOf(/^Entradas · /)).toBe(`/transacoes?${month}&tipo=receita`);
    expect(hrefOf(/^Sobrou · /)).toBe(`/transacoes?${month}&tipo=despesa,receita`);
    expect(
      within(widget)
        .getByRole('link', { name: /^Moradia · / })
        .getAttribute('aria-label'),
    ).toBe(brl('Moradia · R$ 1.650,00 · 24,1% das entradas'));
  });

  it('ao passar o cursor, destaca a faixa e mostra o cartão; ao sair, volta', async () => {
    const user = userEvent.setup();
    const widget = renderWidget();
    const bands = () => within(widget).getAllByTestId('sankey-band');

    await user.hover(within(widget).getByText('Moradia · R$ 1.650'));

    expect(within(widget).getByTestId('sankey-tooltip').textContent).toBe(
      brl('Moradia · R$ 1.650,00 · 24,1% das entradas'),
    );
    // Moradia fica como está; as outras mantêm a cor, mais clara
    expect(bands()[2]!.getAttribute('fill-opacity')).toBe('0.3');
    expect(bands()[2]!.style.fill).toBe('rgb(110, 127, 217)');
    expect(bands()[3]!.getAttribute('fill-opacity')).toBe('0.15');
    expect(bands()[3]!.style.fill).toBe('rgb(224, 164, 74)');
    expect(bands()[0]!.getAttribute('class')).toBe('fill-ink/5');
    expect(bands()[7]!.getAttribute('class')).toBe('fill-positive/15');

    await user.unhover(within(widget).getByText('Moradia · R$ 1.650'));

    expect(within(widget).queryByTestId('sankey-tooltip')).toBeNull();
    expect(bands().some((band) => band.hasAttribute('data-dimmed'))).toBe(false);
    expect(bands()[3]!.getAttribute('fill-opacity')).toBe('0.3');
  });

  it('o Tab passa pelos rótulos e mostra o cartão; o meio mostra o total sem esmaecer', async () => {
    const user = userEvent.setup();
    const widget = renderWidget();

    // Categorias e Subcategorias vêm antes dos rótulos
    await user.tab();
    await user.tab();
    await user.tab();
    expect(document.activeElement?.getAttribute('aria-label')).toMatch(/^Salário · /);
    expect(within(widget).getByTestId('sankey-tooltip').textContent).toBe(
      brl('Salário · R$ 5.800,00 · 84,7% das entradas'),
    );

    await user.tab();
    await user.tab();
    expect(within(widget).getByTestId('sankey-tooltip').textContent).toBe(
      brl('Entradas · R$ 6.850,00'),
    );
    expect(
      within(widget)
        .getAllByTestId('sankey-band')
        .some((band) => band.hasAttribute('data-dimmed')),
    ).toBe(false);
  });
});
