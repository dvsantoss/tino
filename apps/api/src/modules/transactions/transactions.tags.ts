import { tagKey } from '@repo/shared';

import type { prisma } from '@shared/database/prisma.js';

// O prisma ou o tx de uma transação do banco
type Db = Pick<typeof prisma, 'tag' | 'transactionTag'>;

export type TagRef = { id: string; name: string };

// Para o include das consultas de transação: as tags de cada linha numa consulta só
export const TAGS_INCLUDE = {
  tags: { select: { tag: { select: { id: true, name: true, key: true } } } },
} as const;

type KeyedTag = { id: string; name: string; key: string };

// Em ordem alfabética pela chave, sem acento
function sortTags(tags: KeyedTag[]): TagRef[] {
  return [...tags].sort((a, b) => a.key.localeCompare(b.key)).map(({ id, name }) => ({ id, name }));
}

export function toTagRefs(links: { tag: KeyedTag }[]): TagRef[] {
  return sortTags(links.map(({ tag }) => tag));
}

// Os nomes já chegam normalizados e sem chave repetida; cria só as que faltam
export async function resolveTags(db: Db, userId: string, names: string[]): Promise<TagRef[]> {
  if (names.length === 0) return [];
  const keyed = names.map((name) => ({ userId, name, key: tagKey(name) }));

  // skipDuplicates: tag que já existe (ou criada ao mesmo tempo) fica como está
  await db.tag.createMany({ data: keyed, skipDuplicates: true });
  const tags = await db.tag.findMany({
    where: { userId, key: { in: keyed.map(({ key }) => key) } },
    select: { id: true, name: true, key: true },
  });
  return sortTags(tags);
}

// Na transferência, recebe as duas pontas: as tags ficam iguais nas duas
export async function replaceTransactionTags(
  db: Db,
  transactionIds: string[],
  tags: TagRef[],
): Promise<void> {
  await db.transactionTag.deleteMany({ where: { transactionId: { in: transactionIds } } });
  if (tags.length === 0) return;
  await db.transactionTag.createMany({
    data: transactionIds.flatMap((transactionId) =>
      tags.map(({ id: tagId }) => ({ transactionId, tagId })),
    ),
  });
}
