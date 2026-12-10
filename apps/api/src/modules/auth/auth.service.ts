import { createDefaultCategories, Prisma } from '@repo/database';
import { AUTH_MESSAGES } from '@repo/shared';

import { revokeSession } from '@modules/auth/auth.revocation.js';
import {
  authUserSchema,
  type AuthUser,
  type LoginInput,
  type RegisterInput,
} from '@modules/auth/auth.schema.js';
import { signSessionToken, type SessionToken } from '@modules/auth/auth.token.js';
import { prisma } from '@shared/database/prisma.js';
import { ConflictError, UnauthorizedError } from '@shared/errors/http-error.js';
import { logAccess } from '@shared/logging/access-log.js';
import { comparePassword, hashPassword, hashPasswordSync } from '@shared/utils/hash.js';

export type RegisterResult = { token: string; user: AuthUser };
export type LoginResult = RegisterResult;

// Compara mesmo sem usuário, para o tempo de resposta não revelar quais e-mails têm conta
export const DUMMY_PASSWORD_HASH = hashPasswordSync('senha-falsa-so-para-igualar-o-tempo');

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

export async function login({ email, password }: LoginInput, ip: string): Promise<LoginResult> {
  const user = await prisma.user.findUnique({ where: { email } });
  const isPasswordValid = await comparePassword(
    password,
    user?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );

  if (!user || !isPasswordValid) {
    logAccess('access:login', {
      ip,
      target: user?.id,
      result: 'failure',
      reason: user ? 'invalid-password' : 'user-not-found',
    });
    throw new UnauthorizedError(AUTH_MESSAGES.invalidCredentials);
  }

  logAccess('access:login', { ip, target: user.id, result: 'success' });
  return { token: signSessionToken(user.id), user: authUserSchema.parse(user) };
}

// Encerra só esta sessão, mesmo que o usuário não exista mais
export async function logout(session: SessionToken, ip: string): Promise<void> {
  await revokeSession(session);
  logAccess('access:logout', { ip, target: session.sub });
}

// O loadUser já garantiu que o usuário existe nesta requisição
export async function getSessionUser(userId: string): Promise<AuthUser> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  return authUserSchema.parse(user);
}
