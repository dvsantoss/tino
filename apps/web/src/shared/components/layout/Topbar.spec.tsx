import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { Topbar, type TopbarProps } from '@/shared/components/layout/Topbar';

function render(props: TopbarProps): string {
  return renderToStaticMarkup(<Topbar {...props} />);
}

describe('Topbar', () => {
  it('mostra o título num h1', () => {
    expect(render({ title: 'Contas' })).toMatch(/<h1 class="type-page-title[^"]*">Contas<\/h1>/);
  });

  it('renderiza as ações da tela', () => {
    const html = render({ title: 'Contas', actions: <button type="button">Nova conta</button> });
    expect(html).toContain('<button type="button">Nova conta</button>');
  });

  it('sem ações, não cria a área de ações', () => {
    expect(render({ title: 'Contas' })).not.toContain('gap-1.5');
  });

  it('sem mobileBrand, não mostra a marca e o h1 fica sempre visível', () => {
    const html = render({ title: 'Contas' });
    expect(html).not.toContain('finanças');
    expect(html).not.toContain('sr-only');
  });

  it('com mobileBrand, mostra a marca no celular e mantém o h1 para o leitor de tela', () => {
    const html = render({ title: 'Visão geral', mobileBrand: true });
    expect(html).toContain('finanças');
    expect(html).toMatch(/<h1 class="[^"]*max-md:sr-only[^"]*">Visão geral<\/h1>/);
  });
});
