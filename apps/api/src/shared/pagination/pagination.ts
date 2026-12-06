import { z } from 'zod';

export type Page<T> = { items: T[]; nextOffset: number | null };

export const PAGINATION_MESSAGES = { offsetInvalid: 'Informe uma posição de página válida.' };

const { offsetInvalid } = PAGINATION_MESSAGES;

// Posição da primeira linha da página, vinda da query como texto
export const offsetSchema = z.coerce
  .number(offsetInvalid)
  .int(offsetInvalid)
  .min(0, offsetInvalid)
  .default(0);

// A consulta busca size + 1 linhas: a sobra só diz se há próxima página
export function pageQuery(offset: number, size: number) {
  return { skip: offset, take: size + 1 };
}

export function toPage<T>(rows: T[], offset: number, size: number): Page<T> {
  const hasMore = rows.length > size;
  return {
    items: hasMore ? rows.slice(0, size) : rows,
    nextOffset: hasMore ? offset + size : null,
  };
}
