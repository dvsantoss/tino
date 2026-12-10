import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NavRail, type ShellUser } from '@/shared/components/layout/NavRail';

const router = vi.hoisted(() => ({ pathname: '/' }));

vi.mock('next/navigation', () => ({ usePathname: () => router.pathname }));

function render(pathname: string, user?: ShellUser): string {
  router.pathname = pathname;
  return renderToStaticMarkup(<NavRail user={user} onSignOut={() => {}} isSigningOut={false} />);
}

function links(html: string): string[] {
  return html.match(/<a [^>]*>/g) ?? [];
}

function linkLabeled(html: string, label: string): string {
  return links(html).find((link) => link.includes(`aria-label="${label}"`)) ?? '';
}

describe('NavRail', () => {
  beforeEach(() => {
    router.pathname = '/';
  });

  it('mostra os cinco links na ordem da spec, com nome acessível e dica', () => {
    const html = render('/');
    const labels = links(html).map((link) => /aria-label="([^"]+)"/.exec(link)?.[1]);
    expect(labels).toEqual(['Visão geral', 'Transações', 'Contas', 'Orçamentos', 'Categorias']);
    expect(linkLabeled(html, 'Contas')).toContain('title="Contas"');
  });

  it('marca só o item da tela aberta como página atual', () => {
    const html = render('/orcamentos');
    expect(linkLabeled(html, 'Orçamentos')).toContain('aria-current="page"');
    expect(linkLabeled(html, 'Orçamentos')).toContain('bg-surface-active');
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
  });

  it('deixa os outros itens em Cinza de apoio', () => {
    const html = render('/orcamentos');
    expect(linkLabeled(html, 'Visão geral')).toContain('text-muted');
    expect(linkLabeled(html, 'Visão geral')).not.toContain('bg-surface-active');
  });

  it('mantém Transações ativa em Nova transação', () => {
    expect(linkLabeled(render('/transacoes/nova'), 'Transações')).toContain('aria-current="page"');
  });

  it('não mostra avatar sem usuário', () => {
    expect(render('/')).not.toContain('rounded-full');
  });

  it('mostra a inicial maiúscula do usuário no botão do menu da conta', () => {
    const html = render('/', { name: 'davi', email: 'davi@tino.local' });

    expect(html).toMatch(
      /<button [^>]*aria-label="Conta: davi"[^>]*><span aria-hidden="true">D<\/span>/,
    );
  });
});
