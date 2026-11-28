import { prisma } from '@shared/database/prisma.js';
import { HttpError } from '@shared/errors/http-error.js';

export async function getUserProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true },
  });

  if (!user) throw new HttpError(404, 'Usuário não encontrado.');

  return user;
}
