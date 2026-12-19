import { Prisma } from '@repo/database';
import { amountSearchRange, toDbDate } from '@repo/shared';

import type { StatementFiltersInput } from '@modules/transactions/transactions.schema.js';
import { prisma } from '@shared/database/prisma.js';

type Where = Prisma.TransactionWhereInput;
type AmountRange = { min?: number; max?: number };

// Mesmo mapa no SQL e no JS: "Café" e "cafe" viram "cafe" dos dois lados
const ACCENTED = 'áàâãäéèêëíìîïóòôõöúùûüçñ';
const PLAIN = 'aaaaaeeeeiiiiooooouuuucn';
const LIKE_ESCAPE = '!';

// O where do extrato: lista e resumo usam o mesmo, para nunca divergirem
export async function buildStatementWhere(
  userId: string,
  filters: StatementFiltersInput,
): Promise<Where> {
  const conditions: Where[] = [
    { userId, date: { gte: toDbDate(filters.from), lte: toDbDate(filters.to) } },
    // A transferência entra só pela ponta de saída: uma linha por transferência
    { NOT: { type: 'TRANSFER', amount: { gt: 0 } } },
  ];

  if (filters.types) conditions.push({ type: { in: filters.types } });
  // Lote de outro usuário não acha nada: o userId já está no where
  if (filters.importBatch) conditions.push({ importBatchId: filters.importBatch });
  if (filters.min !== undefined || filters.max !== undefined) {
    conditions.push(absoluteAmountIn(filters));
  }

  const [categories, accounts, tags, search] = await Promise.all([
    filters.categories && categoryCondition(userId, filters.categories),
    filters.accounts && accountCondition(userId, filters.accounts, filters),
    filters.tags && tagCondition(userId, filters.tags),
    filters.q && searchCondition(userId, filters.q, filters),
  ]);
  for (const condition of [categories, accounts, tags, search]) {
    if (condition) conditions.push(condition);
  }

  return { AND: conditions };
}

// Valor sem sinal: a despesa e a ponta de saída da transferência são negativas no banco
function absoluteAmountIn({ min, max }: AmountRange): Where {
  return {
    OR: [
      { amount: { gte: min ?? 0, ...(max !== undefined && { lte: max }) } },
      { amount: { lte: -(min ?? 0), ...(max !== undefined && { gte: -max }) } },
    ],
  };
}

// A categoria leva junto as subcategorias; id de outro usuário some aqui
async function categoryCondition(userId: string, ids: string[]): Promise<Where | undefined> {
  const categories = await prisma.category.findMany({
    where: { userId, OR: [{ id: { in: ids } }, { parentId: { in: ids } }] },
    select: { id: true },
  });
  if (categories.length === 0) return undefined;
  return { categoryId: { in: categories.map(({ id }) => id) } };
}

// Alguma das tags; a ponta de saída da transferência também tem os vínculos
async function tagCondition(userId: string, ids: string[]): Promise<Where | undefined> {
  const tags = await prisma.tag.findMany({
    where: { userId, id: { in: ids } },
    select: { id: true },
  });
  if (tags.length === 0) return undefined;
  return { tags: { some: { tagId: { in: tags.map(({ id }) => id) } } } };
}

// A linha da transferência é a ponta de saída: entra também pela conta de destino
async function accountCondition(
  userId: string,
  ids: string[],
  { from, to }: StatementFiltersInput,
): Promise<Where | undefined> {
  const accounts = await prisma.account.findMany({
    where: { userId, id: { in: ids } },
    select: { id: true },
  });
  if (accounts.length === 0) return undefined;

  const accountIds = accounts.map(({ id }) => id);
  const legs = await prisma.transaction.findMany({
    where: {
      userId,
      type: 'TRANSFER',
      accountId: { in: accountIds },
      date: { gte: toDbDate(from), lte: toDbDate(to) },
    },
    select: { transferId: true },
  });
  const transferIds = legs.flatMap(({ transferId }) => (transferId ? [transferId] : []));

  return { OR: [{ accountId: { in: accountIds } }, { transferId: { in: transferIds } }] };
}

// Texto em descrição, nota, categoria ou tag, ou valor até a casa digitada
async function searchCondition(
  userId: string,
  term: string,
  filters: StatementFiltersInput,
): Promise<Where> {
  const textIds = await findIdsByText(userId, term, filters);
  const range = amountSearchRange(term);

  return {
    OR: [{ id: { in: textIds } }, ...(range ? [absoluteAmountIn(range)] : [])],
  };
}

function foldSearchText(text: string): string {
  return [...text.toLowerCase()]
    .map((char) => {
      const index = ACCENTED.indexOf(char);
      return index === -1 ? char : PLAIN[index];
    })
    .join('');
}

function fold(column: string): Prisma.Sql {
  return Prisma.sql`translate(lower(coalesce(${Prisma.raw(column)}, '')), ${ACCENTED}, ${PLAIN})`;
}

// O Prisma ignora maiúscula mas não acento: a parte de texto é SQL, sempre com parâmetros
async function findIdsByText(
  userId: string,
  term: string,
  { from, to }: StatementFiltersInput,
): Promise<string[]> {
  // "#viagem" acha a tag viagem: o # não faz parte do nome
  const escaped = foldSearchText(term.replace(/^#+/, '')).replace(
    /[!%_]/g,
    (char) => `${LIKE_ESCAPE}${char}`,
  );
  const pattern = `%${escaped}%`;
  const matches = (column: string) => Prisma.sql`${fold(column)} LIKE ${pattern} ESCAPE '!'`;

  const rows = await prisma.$queryRaw<{ id: string }[]>`
    SELECT t.id
    FROM transactions t
    LEFT JOIN categories c ON c.id = t.category_id
    LEFT JOIN categories p ON p.id = c.parent_id
    WHERE t.user_id = ${userId}::uuid
      AND t.date BETWEEN ${from}::date AND ${to}::date
      AND (${matches('t.description')} OR ${matches('t.note')}
        OR ${matches('c.name')} OR ${matches('p.name')}
        OR EXISTS (
          SELECT 1 FROM transaction_tags tt JOIN tags g ON g.id = tt.tag_id
          WHERE tt.transaction_id = t.id AND ${matches('g.name')}
        ))
  `;
  return rows.map(({ id }) => id);
}
