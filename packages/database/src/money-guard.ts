// O Prisma trunca 10.5 para 10 em campos Int sem avisar; dinheiro não pode perder centavos calado
const MONEY_FIELDS = new Set(['amount', 'initialBalance']);

export class NonIntegerMoneyError extends Error {
  constructor(field: string, value: unknown) {
    super(`Valor monetário deve ser inteiro de centavos: ${field} = ${String(value)}`);
    this.name = 'NonIntegerMoneyError';
  }
}

/** Percorre os dados de uma escrita e lança se algum campo de dinheiro não for inteiro */
export function assertIntegerMoney(value: unknown): void {
  if (Array.isArray(value)) {
    value.forEach(assertIntegerMoney);
    return;
  }
  if (value === null || typeof value !== 'object' || value instanceof Date) return;

  for (const [key, field] of Object.entries(value)) {
    // Cobre também operações atômicas, como { amount: { increment: 1.5 } }
    const candidates =
      field !== null && typeof field === 'object' && !Array.isArray(field)
        ? Object.values(field as Record<string, unknown>)
        : [field];
    if (MONEY_FIELDS.has(key)) {
      for (const candidate of candidates) {
        if (typeof candidate === 'number' && !Number.isInteger(candidate)) {
          throw new NonIntegerMoneyError(key, candidate);
        }
      }
    }
    assertIntegerMoney(field);
  }
}
