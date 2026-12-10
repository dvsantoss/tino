import { renderToStaticMarkup } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NewTransactionProvider } from '@/shared/components/layout/NewTransactionContext';
import { TabBar } from '@/shared/components/layout/TabBar';

const router = vi.hoisted(() => ({ pathname: '/' }));

vi.mock('next/navigation', () => ({ usePathname: () => router.pathname }));

function render(pathname: string): string {
  router.pathname = pathname;
  return renderToStaticMarkup(
    <NewTransactionProvider>
      <TabBar onSignOut={() => {}} isSigningOut={false} />
    </NewTransactionProvider>,
  );
}

type BarItem = { attributes: string; text: string };

// Links e botões da barra, sem o painel do Mais; o + vale pelo aria-label
function barItems(html: string): BarItem[] {
  const bar = html.slice(0, html.indexOf('popover="auto"'));
  return [...bar.matchAll(/<(a|button) ([^>]*)>(.*?)<\/\1>/g)].map(
    ([, , attributes = '', content = '']) => ({
      attributes,
      text: /aria-label="([^"]+)"/.exec(attributes)?.[1] ?? content.replace(/<[^>]+>/g, ''),
    }),
  );
}

function items(html: string): string[] {
  return barItems(html).map(({ text }) => text);
}

function itemTag(html: string, text: string): string {
  return barItems(html).find((item) => item.text === text)?.attributes ?? '';
}

describe('TabBar', () => {
  beforeEach(() => {
    router.pathname = '/';
  });

  it('mostra Início, Transações, +, Orçamentos e Mais, nessa ordem', () => {
    expect(items(render('/'))).toEqual([
      'Início',
      'Transações',
      'Nova transação',
      'Orçamentos',
      'Mais',
    ]);
  });

  it('faz do + um botão, sem navegar para outra página', () => {
    const plus = /<(a|button) [^>]*aria-label="Nova transação"[^>]*>/.exec(render('/'))?.[0];
    expect(plus).toMatch(/^<button type="button"/);
    expect(plus).not.toContain('href=');
  });

  it('marca a tela aberta como página atual', () => {
    const html = render('/orcamentos');
    expect(itemTag(html, 'Orçamentos')).toContain('aria-current="page"');
    expect(itemTag(html, 'Orçamentos')).not.toContain('text-muted');
    expect(itemTag(html, 'Início')).toContain('text-muted');
  });

  it('põe Contas e Categorias dentro do Mais', () => {
    const html = render('/');
    const panel = html.slice(html.indexOf('popover="auto"'));
    expect(panel).toContain('href="/contas"');
    expect(panel).toContain('href="/categorias"');
    expect(items(html)).not.toContain('Contas');
  });

  it('ativa o Mais em Contas e Categorias', () => {
    expect(itemTag(render('/categorias'), 'Mais')).not.toContain('text-muted');
    expect(itemTag(render('/contas'), 'Mais')).not.toContain('text-muted');
    expect(itemTag(render('/'), 'Mais')).toContain('text-muted');
  });

  it('liga o botão Mais ao painel', () => {
    const html = render('/');
    const target = /popoverTarget="([^"]+)"/i.exec(html)?.[1];
    const panelId = /id="([^"]+)" popover="auto"/.exec(html)?.[1];
    expect(target).toBeDefined();
    expect(target).toBe(panelId);
  });

  it('põe o "Sair" no fim do painel do Mais', () => {
    const html = render('/');
    const panel = html.slice(html.indexOf('popover="auto"'));
    expect(panel).toMatch(/<button [^>]*>.*Sair<\/button><\/div>/);
  });
});
