// UTF-8, com ou sem BOM; se não for UTF-8 válido, é o Windows-1252 do Excel em pt-BR
export function decodeCsv(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}
