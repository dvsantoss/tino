// Helper mínimo de datas do seed; os utilitários definitivos chegam com a T05

/** 'YYYY-MM-DD' → Date à meia-noite UTC, que é como o Prisma grava um @db.Date */
export function dateOnly(isoDate: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) throw new Error(`Data inválida: ${isoDate}`);
  return new Date(`${isoDate}T00:00:00.000Z`);
}

/** Date de um @db.Date → 'YYYY-MM-DD', lendo em UTC para não deslocar o dia */
export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Ano e mês (1–12) deslocados em `offset` meses a partir de `base` */
export function shiftMonth(base: { year: number; month: number }, offset: number) {
  const index = base.year * 12 + (base.month - 1) + offset;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/** 'YYYY-MM-DD' de um dia num mês */
export function isoDay(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}
