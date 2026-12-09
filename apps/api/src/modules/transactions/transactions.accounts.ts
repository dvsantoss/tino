import { TRANSACTION_MESSAGES } from '@repo/shared';

import { prisma } from '@shared/database/prisma.js';
import { NotFoundError, ValidationError } from '@shared/errors/http-error.js';

// Conta do usuário que pode receber lançamento novo: de outro usuário é 404, arquivada é 400
export async function findActiveAccount(
  userId: string,
  id: string,
): Promise<{ id: string; name: string }> {
  const account = await prisma.account.findFirst({ where: { id, userId } });
  if (!account) throw new NotFoundError(TRANSACTION_MESSAGES.accountNotFound);
  if (account.archivedAt) throw new ValidationError(TRANSACTION_MESSAGES.accountArchived);
  return { id: account.id, name: account.name };
}
