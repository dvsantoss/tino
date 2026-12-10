import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';

import {
  SESSION_COOKIE,
  clearSessionCookie,
  readSessionCookie,
  sessionCookieOptions,
} from '@modules/auth/auth.cookie.js';

const env = vi.hoisted(() => ({ NODE_ENV: 'test', SESSION_TTL_SECONDS: 28800 }));

vi.mock('@shared/config/env.js', () => ({ env }));

function withCookie(cookie?: string) {
  return { headers: cookie === undefined ? {} : { cookie } };
}

describe('sessionCookieOptions', () => {
  it('grava um cookie HttpOnly, SameSite=Lax, do site inteiro, com a validade da sessão em ms', () => {
    expect(sessionCookieOptions()).toEqual({
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: false,
      maxAge: 28_800_000,
    });
  });

  it('exige HTTPS (Secure) só em produção', () => {
    env.NODE_ENV = 'production';

    expect(sessionCookieOptions().secure).toBe(true);

    env.NODE_ENV = 'test';
  });
});

describe('readSessionCookie', () => {
  it('chama o cookie de "session"', () => {
    expect(SESSION_COOKIE).toBe('session');
  });

  it('devolve undefined sem header Cookie ou sem o cookie de sessão', () => {
    expect(readSessionCookie(withCookie())).toBeUndefined();
    expect(readSessionCookie(withCookie('theme=dark; sessions=x'))).toBeUndefined();
    expect(readSessionCookie(withCookie('session='))).toBeUndefined();
  });

  it('acha o cookie de sessão sozinho ou entre outros', () => {
    expect(readSessionCookie(withCookie('session=abc.def.ghi'))).toBe('abc.def.ghi');
    expect(readSessionCookie(withCookie('theme=dark;  session=abc.def.ghi ; lang=pt'))).toBe(
      'abc.def.ghi',
    );
  });
});

describe('clearSessionCookie', () => {
  it('apaga o cookie de sessão com as mesmas opções da gravação e segue', () => {
    const res = { clearCookie: vi.fn() };
    const next = vi.fn();

    void clearSessionCookie({} as Request, res as unknown as Response, next as NextFunction);

    expect(res.clearCookie).toHaveBeenCalledExactlyOnceWith(SESSION_COOKIE, sessionCookieOptions());
    expect(next).toHaveBeenCalledOnce();
  });
});
