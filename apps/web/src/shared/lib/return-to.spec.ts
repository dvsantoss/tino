import { describe, expect, it } from 'vitest';

import { buildLoginUrl, consumeReturnTo, sanitizeReturnTo } from '@/shared/lib/return-to';

describe('sanitizeReturnTo', () => {
  it.each(['/', '/transacoes', '/transacoes?de=2026-11-01&transacao=abc', '/contas#lista'])(
    'aceita o caminho interno %s',
    (path) => {
      expect(sanitizeReturnTo(path)).toBe(path);
    },
  );

  it.each([
    null,
    undefined,
    '',
    'transacoes',
    '//evil.com',
    '/\\evil.com',
    'https://evil.com',
    'javascript:alert(1)',
    '/\tevil.com',
    '/entrar',
    '/entrar?returnTo=/contas',
    '/criar-conta',
  ])('troca %j pela Visão geral', (value) => {
    expect(sanitizeReturnTo(value)).toBe('/');
  });
});

describe('buildLoginUrl', () => {
  it('leva o caminho e a busca no returnTo', () => {
    expect(buildLoginUrl('/transacoes?de=2026-11-01')).toBe(
      '/entrar?returnTo=%2Ftransacoes%3Fde%3D2026-11-01',
    );
  });

  it('não põe returnTo quando o destino é a Visão geral ou é inválido', () => {
    expect(buildLoginUrl('/')).toBe('/entrar');
    expect(buildLoginUrl('//evil.com')).toBe('/entrar');
  });
});

describe('consumeReturnTo', () => {
  it('lê e sanitiza o parâmetro da URL', () => {
    expect(consumeReturnTo(new URLSearchParams('returnTo=%2Fcontas'))).toBe('/contas');
    expect(consumeReturnTo(new URLSearchParams('returnTo=https://evil.com'))).toBe('/');
    expect(consumeReturnTo(new URLSearchParams())).toBe('/');
  });
});
