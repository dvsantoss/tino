import { IMPORT_MESSAGES } from '@repo/shared';
import { describe, expect, it } from 'vitest';

import { formatFileSize, parseImportFile, readImportFile } from './import-file';

const bytes = (text: string) => new TextEncoder().encode(text);

describe('parseImportFile', () => {
  it('resume o arquivo e lê as linhas pelas colunas do layout', () => {
    const content = bytes(
      'data;valor;descricao;categoria;nota\n01/11/2026;-68,60;Mercado;Alimentação;feira',
    );
    const result = parseImportFile('nov.csv', content);

    expect(result).toEqual({
      ok: true,
      file: { name: 'nov.csv', size: content.length, rowCount: 1, separator: ';' },
      rows: [
        {
          line: 2,
          date: '01/11/2026',
          amount: '-68,60',
          description: 'Mercado',
          category: 'Alimentação',
          note: 'feira',
        },
      ],
    });
  });

  it('reconhece colunas fora de ordem, com acento ou maiúscula, e ignora as desconhecidas', () => {
    const result = parseImportFile(
      'x.CSV',
      bytes('Saldo,Descrição,VALOR, Data \n999,Padaria,-12.30,2026-11-02'),
    );

    expect(result.ok && result.rows[0]).toEqual({
      line: 2,
      date: '2026-11-02',
      amount: '-12.30',
      description: 'Padaria',
      category: '',
      note: '',
    });
  });

  it.each([
    ['não é .csv', 'extrato.xlsx', 'data;valor;descricao\n1;2;3', IMPORT_MESSAGES.fileInvalid],
    ['está vazio', 'a.csv', '', IMPORT_MESSAGES.fileEmpty],
    ['só tem o cabeçalho', 'a.csv', 'data;valor;descricao\n\n', IMPORT_MESSAGES.fileEmpty],
    [
      'faltam colunas',
      'a.csv',
      'descricao;categoria\nPão;Padaria',
      IMPORT_MESSAGES.missingColumns(['data', 'valor']),
    ],
  ])('recusa o arquivo que %s', (_, name, text, error) => {
    expect(parseImportFile(name, bytes(text))).toEqual({ ok: false, error });
  });

  it('recusa mais de 1 MB e mais de 1.000 linhas, mas aceita 1.000', () => {
    const header = 'data;valor;descricao\n';
    const lines = (count: number) => header + '01/11/2026;1;x\n'.repeat(count);

    expect(parseImportFile('a.csv', new Uint8Array(1_048_577))).toEqual({
      ok: false,
      error: IMPORT_MESSAGES.fileInvalid,
    });
    expect(parseImportFile('a.csv', bytes(lines(1001)))).toEqual({
      ok: false,
      error: IMPORT_MESSAGES.fileTooManyRows,
    });
    expect(parseImportFile('a.csv', bytes(lines(1000))).ok).toBe(true);
  });

  it('UTF-8 e Windows-1252 dão o mesmo resultado', () => {
    const utf8 = parseImportFile('a.csv', bytes('data;valor;descrição\n01/11/2026;1;Pão'));
    const latin1 = parseImportFile(
      'a.csv',
      new Uint8Array([
        ...bytes('data;valor;descri'),
        0xe7,
        0xe3,
        ...bytes('o\n01/11/2026;1;P'),
        0xe3,
        ...bytes('o'),
      ]),
    );

    expect(latin1.ok && latin1.rows).toEqual(utf8.ok && utf8.rows);
  });
});

describe('readImportFile', () => {
  it('recusa pela extensão e pelo tamanho antes de ler', async () => {
    expect(await readImportFile(new File(['x'], 'a.txt'))).toEqual({
      ok: false,
      error: IMPORT_MESSAGES.fileInvalid,
    });
    expect(await readImportFile(new File([], 'a.csv'))).toEqual({
      ok: false,
      error: IMPORT_MESSAGES.fileEmpty,
    });
  });

  it('lê o arquivo escolhido', async () => {
    const result = await readImportFile(
      new File(['data;valor;descricao\n01/11/2026;1;x'], 'a.csv'),
    );
    expect(result.ok && result.file.rowCount).toBe(1);
  });
});

describe('formatFileSize', () => {
  it('mostra bytes abaixo de 1 KB e KB arredondado para cima', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(1024)).toBe('1 KB');
    expect(formatFileSize(48_100)).toBe('47 KB');
  });
});
