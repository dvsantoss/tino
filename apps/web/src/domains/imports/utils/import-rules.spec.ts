import { describe, expect, it } from 'vitest';

import { parseImportFile } from './import-file';
import { importRulesText } from './import-rules';
import { importTemplateContent } from './import-template';

describe('importRulesText', () => {
  it('traz as colunas, os limites das constantes e o exemplo', () => {
    const text = importRulesText();

    expect(text).toContain('- data · DD/MM/AAAA ou AAAA-MM-DD');
    expect(text).toContain('descricao · até 80 caracteres');
    expect(text).toContain('até 500 caracteres');
    expect(text).toContain('Até 1 MB e 1.000 linhas');
    expect(text).toContain('data;valor;descricao;categoria;nota');
  });
});

describe('importTemplateContent', () => {
  it('começa com o BOM e é lido pelo próprio importador', () => {
    const content = importTemplateContent();
    expect(content.startsWith('\uFEFF')).toBe(true);

    const result = parseImportFile('modelo.csv', new TextEncoder().encode(content));
    expect(result.ok && result.file.separator).toBe(';');
    expect(result.ok && result.rows.map((row) => row.amount)).toEqual(['-68,60', '1050,00']);
  });
});
