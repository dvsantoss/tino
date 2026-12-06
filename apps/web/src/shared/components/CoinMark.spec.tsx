import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { CoinMark } from '@/shared/components/CoinMark';

describe('CoinMark', () => {
  it('é decorativa sem label', () => {
    const html = renderToStaticMarkup(<CoinMark />);
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain('role=');
  });

  it('tem nome acessível com label', () => {
    expect(renderToStaticMarkup(<CoinMark label="tino" />)).toContain(
      'role="img" aria-label="tino"',
    );
  });
});

describe('CoinMark (hachura)', () => {
  it('usa um id de hachura por instância e sem hex', () => {
    const html = renderToStaticMarkup(
      <>
        <CoinMark />
        <CoinMark />
      </>,
    );
    const ids = [...html.matchAll(/<pattern id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(2);
    expect(html).not.toMatch(/#[0-9a-fA-F]{6}\b(?!\))/);
  });
});
