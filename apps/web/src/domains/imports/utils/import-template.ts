// Cabeçalho e exemplos do layout; os nomes são ilustrativos, como no "Como montar o arquivo"
export const IMPORT_TEMPLATE_LINES = [
  'data;valor;descricao;categoria;nota',
  '22/11/2026;-68,60;Supermercado;Alimentação › Mercado;',
  '15/11/2026;1050,00;Freela landing page;Freelas;cliente novo',
];

export const IMPORT_TEMPLATE_FILE_NAME = 'modelo-importacao-tino.csv';

// BOM e ";": o Excel em pt-BR abre com acento e em colunas
export function importTemplateContent(): string {
  return `\uFEFF${IMPORT_TEMPLATE_LINES.join('\r\n')}\r\n`;
}
