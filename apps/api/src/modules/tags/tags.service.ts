import { TAG_MESSAGES, tagKey } from '@repo/shared';

import { prisma } from '@shared/database/prisma.js';
import { ConflictError, NotFoundError } from '@shared/errors/http-error.js';

export type TagItem = { id: string; name: string; transactionCount: number };

// Das mais usadas para as menos; empate pela ordem alfabética, sem acento
export async function listTags(userId: string): Promise<TagItem[]> {
  const tags = await prisma.tag.findMany({
    where: { userId },
    select: {
      id: true,
      name: true,
      key: true,
      // A ponta de entrada da transferência não conta: o extrato mostra a transferência uma vez
      _count: {
        select: {
          transactions: {
            where: { transaction: { NOT: { type: 'TRANSFER', amount: { gt: 0 } } } },
          },
        },
      },
    },
  });

  return tags
    .sort((a, b) => b._count.transactions - a._count.transactions || a.key.localeCompare(b.key))
    .map(({ id, name, _count }) => ({ id, name, transactionCount: _count.transactions }));
}

// Trocar só maiúsculas ou acentos do próprio nome vale; o nome de outra tag, não
export async function renameTag(
  userId: string,
  id: string,
  name: string,
): Promise<{ id: string; name: string }> {
  await findTag(userId, id);
  const key = tagKey(name);

  const taken = await prisma.tag.findFirst({
    where: { userId, key, NOT: { id } },
    select: { id: true },
  });
  if (taken) throw new ConflictError(TAG_MESSAGES.nameTaken(name));

  return prisma.tag.update({
    where: { id },
    data: { name, key },
    select: { id: true, name: true },
  });
}

// Os vínculos saem em cascata; as transações ficam como estão
export async function deleteTag(userId: string, id: string): Promise<void> {
  await findTag(userId, id);
  await prisma.tag.delete({ where: { id } });
}

async function findTag(userId: string, id: string): Promise<void> {
  const tag = await prisma.tag.findFirst({ where: { id, userId }, select: { id: true } });
  if (!tag) throw new NotFoundError(TAG_MESSAGES.tagNotFound);
}
