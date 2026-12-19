import { describe, expect, it } from 'vitest';

import { foldText } from './text.ts';

describe('foldText', () => {
  it('ignora maiúsculas e acentos', () => {
    expect(foldText('Descrição')).toBe('descricao');
    expect(foldText('ALIMENTAÇÃO')).toBe('alimentacao');
  });

  it('tira os espaços das pontas e junta os repetidos', () => {
    expect(foldText('  Mercado   São\tJorge ')).toBe('mercado sao jorge');
  });

  it('mantém pontuação e números', () => {
    expect(foldText('Uber *Trip 12')).toBe('uber *trip 12');
  });
});
