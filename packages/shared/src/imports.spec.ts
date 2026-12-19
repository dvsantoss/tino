import { describe, expect, it } from 'vitest';

import { IMPORT_MESSAGES } from './imports.ts';

describe('IMPORT_MESSAGES', () => {
  it('põe o número da linha do arquivo na frente do motivo', () => {
    expect(IMPORT_MESSAGES.rowError(12, IMPORT_MESSAGES.amountZero)).toBe('Linha 12: Valor zerado');
  });

  it('usa os limites das constantes', () => {
    expect(IMPORT_MESSAGES.fileTooManyRows).toBe(
      'O arquivo tem mais de 1.000 linhas. Divida em partes.',
    );
    expect(IMPORT_MESSAGES.descriptionTooLong).toBe('Descrição com mais de 80 caracteres');
    expect(IMPORT_MESSAGES.noteTooLong).toBe('Nota com mais de 500 caracteres');
  });

  it('concorda as colunas que faltam com a quantidade', () => {
    expect(IMPORT_MESSAGES.missingColumns(['data'])).toBe('Falta a coluna obrigatória: data.');
    expect(IMPORT_MESSAGES.missingColumns(['data', 'valor'])).toBe(
      'Faltam as colunas obrigatórias: data, valor.',
    );
  });

  it('diz o tipo da categoria errada e onde está a duplicada', () => {
    expect(IMPORT_MESSAGES.categoryWrongType('Salário', 'INCOME')).toBe(
      'Categoria “Salário” é de receita',
    );
    expect(IMPORT_MESSAGES.categoryNotFound('Pets')).toBe('Categoria “Pets” não existe');
    expect(IMPORT_MESSAGES.duplicateExisting('Nubank')).toBe(
      'Já existe em Nubank: mesma data, valor e descrição',
    );
    expect(IMPORT_MESSAGES.duplicateInFile(4)).toBe('Repetida na linha 4 do arquivo');
  });
});
