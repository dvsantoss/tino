export type CsvSeparator = ';' | ',';

export type CsvRecord = {
  // Linha do arquivo onde o registro começa, contando o cabeçalho como 1
  line: number;
  fields: string[];
};

export type ParsedCsv = { separator: CsvSeparator; records: CsvRecord[] };

// Separadores fora de aspas na primeira linha; empate (ou nenhum) fica com o ";" do Excel em pt-BR
function detectSeparator(text: string): CsvSeparator {
  const counts = { ';': 0, ',': 0 };
  let quoted = false;
  for (const char of text) {
    if (char === '"') quoted = !quoted;
    else if (!quoted && (char === '\n' || char === '\r')) break;
    else if (!quoted && (char === ';' || char === ',')) counts[char] += 1;
  }
  return counts[','] > counts[';'] ? ',' : ';';
}

// Campos entre aspas com "" e quebra de linha dentro; linhas totalmente vazias somem
export function parseCsv(text: string): ParsedCsv {
  const separator = detectSeparator(text);
  const records: CsvRecord[] = [];
  let fields: string[] = [];
  let field = '';
  let quoted = false;
  let line = 1;
  let recordLine = 1;

  const endRecord = () => {
    fields.push(field);
    if (fields.some((value) => value.trim() !== '')) records.push({ line: recordLine, fields });
    fields = [];
    field = '';
    recordLine = line;
  };

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        if (char === '\n') line += 1;
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === separator) {
      fields.push(field);
      field = '';
    } else if (char === '\r' || char === '\n') {
      if (char === '\r' && text[index + 1] === '\n') index += 1;
      line += 1;
      endRecord();
    } else {
      field += char;
    }
  }
  if (field !== '' || fields.length > 0) endRecord();

  return { separator, records };
}
