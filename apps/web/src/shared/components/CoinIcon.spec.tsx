import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { CoinIcon } from '@/shared/components/CoinIcon';

function svgTag(html: string): string {
  return /<svg [^>]*>/.exec(html)?.[0] ?? '';
}

describe('CoinIcon', () => {
  it('sem label, é decorativa', () => {
    const svg = svgTag(renderToStaticMarkup(<CoinIcon />));
    expect(svg).toContain('aria-hidden="true"');
    expect(svg).not.toContain('role=');
  });

  it('com label, vira imagem com nome acessível', () => {
    const svg = svgTag(renderToStaticMarkup(<CoinIcon label="Moeda com cifrão" />));
    expect(svg).toContain('role="img"');
    expect(svg).toContain('aria-label="Moeda com cifrão"');
    expect(svg).not.toContain('aria-hidden');
  });

  it('repassa o className para o svg', () => {
    const svg = svgTag(renderToStaticMarkup(<CoinIcon className="size-[0.78em] -rotate-12" />));
    expect(svg).toContain('class="size-[0.78em] -rotate-12"');
  });

  it('cada moeda usa o próprio padrão de hachura', () => {
    const html = renderToStaticMarkup(
      <>
        <CoinIcon />
        <CoinIcon />
      </>,
    );
    const ids = [...html.matchAll(/<pattern id="([^"]+)"/g)].map(([, id]) => id);
    const fills = [...html.matchAll(/fill="url\(#([^)]+)\)"/g)].map(([, id]) => id);

    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
    expect(fills).toEqual(ids);
  });

  it('pinta com os tokens do tema, sem hex', () => {
    const html = renderToStaticMarkup(<CoinIcon />);
    expect(html).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(html).toContain('stroke-ink');
    expect(html).toContain('stroke-hatch');
    expect(html).toContain('fill-paper');
  });
});
