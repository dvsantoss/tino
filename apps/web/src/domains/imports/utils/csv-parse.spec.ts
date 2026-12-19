import { describe, expect, it } from 'vitest';

import { parseCsv } from './csv-parse';

describe('parseCsv', () => {
  it('detecta ";" e "," pelo cabeçalho e dá as mesmas linhas', () => {
    const semicolon = parseCsv('data;valor;descricao\n01/11/2026;-68,60;Mercado');
    const comma = parseCsv('data,valor,descricao\n01/11/2026,"-68,60",Mercado');

    expect(semicolon.separator).toBe(';');
    expect(comma.separator).toBe(',');
    expect(comma.records).toEqual(semicolon.records);
    expect(semicolon.records[1]).toEqual({ line: 2, fields: ['01/11/2026', '-68,60', 'Mercado'] });
  });

  it('aceita aspas com "" e quebra de linha dentro do campo', () => {
    const { records } = parseCsv('descricao;nota\r\n"Bar ""do Zé""";"linha 1\nlinha 2"\r\nPão;x');

    expect(records).toEqual([
      { line: 1, fields: ['descricao', 'nota'] },
      { line: 2, fields: ['Bar "do Zé"', 'linha 1\nlinha 2'] },
      { line: 4, fields: ['Pão', 'x'] },
    ]);
  });

  it('ignora linhas totalmente vazias, mantendo o número das outras', () => {
    const { records } = parseCsv('data;valor\n\n;\n01/11/2026;10\n');

    expect(records.map((record) => record.line)).toEqual([1, 4]);
  });

  it('a vírgula entre aspas não conta para o separador', () => {
    expect(parseCsv('"a,b,c";d\n').separator).toBe(';');
  });
});
