import { describe, expect, it } from 'vitest';

import { getActiveSection, NAV_ITEMS, NEW_TRANSACTION_HREF } from '@/shared/utils/navigation';

describe('getActiveSection', () => {
  it('ativa a Visão geral só na raiz', () => {
    expect(getActiveSection('/')).toBe('overview');
  });

  it('ativa a seção pela rota exata', () => {
    expect(getActiveSection('/transacoes')).toBe('transactions');
    expect(getActiveSection('/contas')).toBe('accounts');
    expect(getActiveSection('/orcamentos')).toBe('budgets');
    expect(getActiveSection('/categorias')).toBe('categories');
  });

  it('mantém a seção ativa nas subrotas', () => {
    expect(getActiveSection(NEW_TRANSACTION_HREF)).toBe('transactions');
    expect(getActiveSection('/contas/123')).toBe('accounts');
  });

  it('não confunde rotas com o mesmo começo', () => {
    expect(getActiveSection('/contasx')).toBeNull();
  });

  it('devolve null para rota fora da navegação', () => {
    expect(getActiveSection('/design')).toBeNull();
  });
});

describe('NAV_ITEMS', () => {
  it('segue a ordem do rail', () => {
    expect(NAV_ITEMS.map(({ label }) => label)).toEqual([
      'Visão geral',
      'Transações',
      'Contas',
      'Orçamentos',
      'Categorias',
    ]);
  });

  it('deixa Contas e Categorias dentro do "Mais"', () => {
    expect(NAV_ITEMS.filter(({ inMoreMenu }) => inMoreMenu).map(({ section }) => section)).toEqual([
      'accounts',
      'categories',
    ]);
  });
});
