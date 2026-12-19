import {
  IMPORT_MAX_FILE_BYTES,
  IMPORT_MAX_ROWS,
  TRANSACTION_DESCRIPTION_MAX_LENGTH,
  TRANSACTION_NOTE_MAX_LENGTH,
} from '@repo/shared';

import { IMPORT_TEMPLATE_LINES } from './import-template';

// Um trecho de regra: texto comum ou código (nomes de coluna, exemplos de valor)
export type RulePart = { text: string; code?: boolean };

export type RuleGroup = { title: string; items: RulePart[][] };

const MAX_MB = IMPORT_MAX_FILE_BYTES / 1_048_576;
const MAX_ROWS = String(IMPORT_MAX_ROWS).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

const code = (text: string): RulePart => ({ text, code: true });
const plain = (text: string): RulePart => ({ text });

// Fonte única do bloco "Como montar o arquivo" e do texto copiado: os dois nunca divergem
export const IMPORT_RULES: RuleGroup[] = [
  {
    title: 'Obrigatórias',
    items: [
      [code('data'), plain(' · DD/MM/AAAA ou AAAA-MM-DD')],
      [
        code('valor'),
        plain(' · negativo = despesa, positivo = receita. Aceita '),
        code('-68,60'),
        plain(', '),
        code('R$ -68,60'),
        plain(' e '),
        code('68.60'),
      ],
      [code('descricao'), plain(` · até ${TRANSACTION_DESCRIPTION_MAX_LENGTH} caracteres`)],
    ],
  },
  {
    title: 'Opcionais',
    items: [
      [code('categoria'), plain(' · nome existente ou '), code('Categoria › Subcategoria')],
      [code('nota'), plain(` · texto livre, até ${TRANSACTION_NOTE_MAX_LENGTH} caracteres`)],
    ],
  },
  {
    title: 'Formato',
    items: [
      [plain('Separador '), code(';'), plain(' ou '), code(','), plain(', detectado sozinho')],
      [plain('Ordem, acentos e maiúsculas das colunas não importam')],
      [plain('UTF-8 ou Windows-1252 (o padrão do Excel)')],
      [plain(`Até ${MAX_MB} MB e ${MAX_ROWS} linhas`)],
      [plain('Transferências não são importadas')],
    ],
  },
];

export const IMPORT_RULES_EXAMPLE = IMPORT_TEMPLATE_LINES.join('\n');

// Texto simples para colar num assistente ou numa nota
export function importRulesText(): string {
  const groups = IMPORT_RULES.map(
    ({ title, items }) =>
      `${title}:\n${items.map((parts) => `- ${parts.map((part) => part.text).join('')}`).join('\n')}`,
  );
  return [
    'Como montar o arquivo .csv para importar no tino',
    ...groups,
    `Exemplo:\n${IMPORT_RULES_EXAMPLE}`,
  ].join('\n\n');
}
