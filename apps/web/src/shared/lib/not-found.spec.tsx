import { AxiosError, type AxiosResponse } from 'axios';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { isNotFoundError, notFoundOn404 } from '@/shared/lib/not-found';

// Valor documentado do erro que o notFound() do Next lança
const NEXT_NOT_FOUND_DIGEST = 'NEXT_HTTP_ERROR_FALLBACK;404';

function apiError(status: number): AxiosError {
  const response = { status, data: { message: 'Erro' } } as AxiosResponse;
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, response);
}

const networkError = new AxiosError('Network Error', 'ERR_NETWORK');

function digestOf(run: () => unknown): string | undefined {
  try {
    run();
  } catch (error) {
    return (error as { digest?: string }).digest;
  }
  return undefined;
}

// Uma tela de detalhe como as que vão usar o helper: recebe o erro do hook de dados
function ExampleDetail({ error }: { error: unknown }) {
  notFoundOn404(error);
  return error ? <p>Não foi possível carregar a conta.</p> : <p>Conta corrente</p>;
}

describe('isNotFoundError', () => {
  it('reconhece o 404 da API', () => {
    expect(isNotFoundError(apiError(404))).toBe(true);
  });

  it.each([
    ['500 da API', apiError(500)],
    ['403 da API', apiError(403)],
    ['erro de rede, sem resposta', networkError],
    ['Error comum', new Error('404')],
    ['null', null],
    ['undefined', undefined],
  ])('ignora %s', (_, error) => {
    expect(isNotFoundError(error)).toBe(false);
  });
});

describe('notFoundOn404', () => {
  it('no 404, lança o erro que leva ao not-found.tsx', () => {
    expect(digestOf(() => notFoundOn404(apiError(404)))).toBe(NEXT_NOT_FOUND_DIGEST);
  });

  it('em outros erros e sem erro, não faz nada', () => {
    expect(() => notFoundOn404(apiError(500))).not.toThrow();
    expect(() => notFoundOn404(networkError)).not.toThrow();
    expect(() => notFoundOn404(null)).not.toThrow();
  });

  it('numa tela de detalhe, o 404 troca a tela pela 404', () => {
    const render = () => renderToStaticMarkup(<ExampleDetail error={apiError(404)} />);
    expect(digestOf(render)).toBe(NEXT_NOT_FOUND_DIGEST);
  });

  it('numa tela de detalhe, outro erro mostra o estado de erro da própria tela', () => {
    expect(renderToStaticMarkup(<ExampleDetail error={apiError(500)} />)).toBe(
      '<p>Não foi possível carregar a conta.</p>',
    );
    expect(renderToStaticMarkup(<ExampleDetail error={null} />)).toBe('<p>Conta corrente</p>');
  });
});
