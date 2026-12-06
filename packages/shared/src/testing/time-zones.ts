import { afterAll, beforeAll } from 'vitest';

// Fusos extremos: o resultado de qualquer helper de data tem que ser o mesmo nos três
export const TIME_ZONES = ['America/Sao_Paulo', 'UTC', 'Pacific/Kiritimati'] as const;

/** Troca o fuso da máquina durante o describe atual e restaura no fim */
export function useTimeZone(timeZone: string): void {
  const original = process.env.TZ;
  beforeAll(() => {
    process.env.TZ = timeZone;
  });
  afterAll(() => {
    // Atribuir undefined gravaria o texto "undefined" como fuso
    if (original === undefined) delete process.env.TZ;
    else process.env.TZ = original;
  });
}
