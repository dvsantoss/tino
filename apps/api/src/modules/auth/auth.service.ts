import { createDefaultCategories, Prisma } from '@repo/database';
import { AUTH_MESSAGES } from '@repo/shared';

import { authUserSchema, type AuthUser, type RegisterInput } from '@modules/auth/auth.schema.js';
import { signSessionToken } from '@modules/auth/auth.token.js';
import { prisma } from '@shared/database/prisma.js';
import { ConflictError } from '@shared/errors/http-error.js';
import { hashPassword } from '@shared/utils/hash.js';

export type RegisterResult = { token: string; user: AuthUser };

export async function register({ name, email, password }: RegisterInput): Promise<RegisterResult> {
  // Checa antes do bcrypt para não gastar ~250 ms com um e-mail que já tem conta
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) throw new ConflictError(AUTH_MESSAGES.emailTaken);

  // Fora da transação, para não segurar a conexão do banco durante o hash
  const passwordHash = await hashPassword(password);

  try {
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({ data: { name, email, passwordHash } });
      await createDefaultCategories(tx, created.id);
      return created;
    });

    return { token: signSessionToken(user.id), user: authUserSchema.parse(user) };
  } catch (error) {
    // Outro cadastro com o mesmo e-mail passou pela checagem ao mesmo tempo
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictError(AUTH_MESSAGES.emailTaken);
    }
    throw error;
  }
}
