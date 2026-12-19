import { describe, expect, it } from 'vitest';

import { decodeCsv } from './csv-decode';

const utf8 = (text: string) => new TextEncoder().encode(text);

describe('decodeCsv', () => {
  it('lê UTF-8 sem BOM', () => {
    expect(decodeCsv(utf8('descrição;valor'))).toBe('descrição;valor');
  });

  it('tira o BOM do UTF-8', () => {
    expect(decodeCsv(new Uint8Array([0xef, 0xbb, 0xbf, ...utf8('data')]))).toBe('data');
  });

  it('lê como Windows-1252 o que não é UTF-8 válido', () => {
    // "descrição" no Windows-1252: ç = 0xE7, ã = 0xE3
    const bytes = new Uint8Array([...utf8('descri'), 0xe7, 0xe3, ...utf8('o')]);
    expect(decodeCsv(bytes)).toBe('descrição');
  });
});
