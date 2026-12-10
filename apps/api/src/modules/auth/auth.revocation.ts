import type { SessionToken } from '@modules/auth/auth.token.js';
import { prisma } from '@shared/database/prisma.js';

// Guarda o jti até a hora em que o token expiraria; depois disso, o próprio token já é recusado
export async function revokeSession({ jti, exp }: Pick<SessionToken, 'jti' | 'exp'>) {
  const now = new Date();
  const expiresAt = new Date(exp * 1000);
  if (expiresAt <= now) return;

  // Faxina: as linhas vencidas não protegem mais nada
  await prisma.revokedSession.deleteMany({ where: { expiresAt: { lte: now } } });
  // skipDuplicates: dois logouts simultâneos da mesma sessão não falham
  await prisma.revokedSession.createMany({ data: [{ jti, expiresAt }], skipDuplicates: true });
}

export async function isSessionRevoked(jti: string): Promise<boolean> {
  const revoked = await prisma.revokedSession.findUnique({ where: { jti }, select: { jti: true } });
  return revoked !== null;
}
