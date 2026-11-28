import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { NotFoundScreen } from '@/shared/components/NotFoundScreen';

const html = renderToStaticMarkup(<NotFoundScreen />);

function text(markup: string): string {
  return markup
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// [href, texto visível ou aria-label] de cada link da tela
function links(): [string, string][] {
  return [...html.matchAll(/<a ([^>]*)>(.*?)<\/a>/g)].map(([, attributes = '', content = '']) => [
    /href="([^"]+)"/.exec(attributes)?.[1] ?? '',
    /aria-label="([^"]+)"/.exec(attributes)?.[1] ?? text(content),
  ]);
}

describe('NotFoundScreen', () => {
  it('mostra o título num h1 e o texto de apoio', () => {
    expect(html).toMatch(/<h1 [^>]*>Essa página não está no extrato<\/h1>/);
    expect(text(html)).toContain(
      'O endereço que você abriu não existe ou mudou de lugar. Fica tranquilo: seu dinheiro continua exatamente onde estava.',
    );
  });

  it('leva de volta ao app pelo logotipo, pelos botões e pelo rodapé', () => {
    expect(links()).toEqual([
      ['/', 'tino, ir para a visão geral'],
      ['/', 'Voltar para a visão geral'],
      ['/transacoes', 'Ver transações'],
      ['/', 'Precisa de ajuda? Volte ao início →'],
    ]);
  });

  it('esconde a seta do rodapé do leitor de tela', () => {
    expect(html).toContain('<span aria-hidden="true">→</span>');
  });

  it('o "404" é lido uma vez só, sem a moeda nem as linhas', () => {
    const block = /<div role="img" aria-label="404"[^>]*>(.*?)<\/svg>/.exec(html)?.[1] ?? '';
    expect(block).toContain('<span aria-hidden="true">4</span>');
    expect(block).toMatch(/<svg [^>]*aria-hidden="true"/);
    const guideLines = html.match(/<div [^>]*border-dashed[^>]*>/g) ?? [];
    expect(guideLines).toHaveLength(3);
    guideLines.forEach((line) => expect(line).toContain('aria-hidden="true"'));
  });

  it('mostra o rótulo do cabeçalho, o saldo da página e o rodapé', () => {
    const content = text(html);
    expect(content).toContain('Erro 404');
    expect(content).toContain('SALDO DESTA PÁGINA R$ 0,00');
    expect(content).toContain('tino · código 404');
  });

  it('não tem a navegação da moldura', () => {
    expect(html).not.toContain('<nav');
  });
});
