import { afterAll, afterEach, describe, expect, it } from 'vitest';

import { isSessionRevoked, revokeSession } from '@modules/auth/auth.revocation.js';
import { prisma } from '@shared/database/prisma.js';

const jtis: string[] = [];

function newJti() {
  const jti = crypto.randomUUID();
  jtis.push(jti);
  return jti;
}

function secondsFromNow(seconds: number) {
  return Math.floor(Date.now() / 1000) + seconds;
}

describe('auth.revocation', () => {
  afterEach(async () => {
    await prisma.revokedSession.deleteMany({ where: { jti: { in: jtis } } });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('guarda o jti até a hora em que o token expiraria', async () => {
    const jti = newJti();
    const exp = secondsFromNow(600);

    await revokeSession({ jti, exp });

    const row = await prisma.revokedSession.findUnique({ where: { jti } });
    expect(row?.expiresAt.getTime()).toBe(exp * 1000);
  });

  it('diz que só a sessão encerrada foi encerrada', async () => {
    const revoked = newJti();
    await revokeSession({ jti: revoked, exp: secondsFromNow(600) });

    expect(await isSessionRevoked(revoked)).toBe(true);
    expect(await isSessionRevoked(crypto.randomUUID())).toBe(false);
  });

  it('não guarda nada para um token que já expirou', async () => {
    const jti = newJti();

    await revokeSession({ jti, exp: secondsFromNow(-1) });

    expect(await prisma.revokedSession.count({ where: { jti } })).toBe(0);
  });

  it('apaga as sessões vencidas quando encerra outra', async () => {
    const expired = newJti();
    await prisma.revokedSession.create({
      data: { jti: expired, expiresAt: new Date(Date.now() - 1000) },
    });

    await revokeSession({ jti: newJti(), exp: secondsFromNow(600) });

    expect(await prisma.revokedSession.count({ where: { jti: expired } })).toBe(0);
  });

  it('aceita encerrar a mesma sessão duas vezes ao mesmo tempo', async () => {
    const jti = newJti();
    const exp = secondsFromNow(600);

    await Promise.all([revokeSession({ jti, exp }), revokeSession({ jti, exp })]);

    expect(await prisma.revokedSession.count({ where: { jti } })).toBe(1);
  });
});
