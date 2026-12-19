// Forma de comparar textos digitados: "  Mercado   São Jorge " e "mercado sao jorge" são iguais
export function foldText(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ');
}
