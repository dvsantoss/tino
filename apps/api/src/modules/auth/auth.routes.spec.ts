import { createDefaultCategories } from '@repo/database';
import { AUTH_MESSAGES } from '@repo/shared';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { verifySessionToken } from '@modules/auth/auth.token.js';
import { prisma } from '@shared/database/prisma.js';
import { startTestServer, type TestServer } from '@shared/testing/test-server.js';
import { comparePassword } from '@shared/utils/hash.js';

vi.mock('@repo/database', async (importOriginal) => {
  const original = await importOriginal<typeof import('@repo/database')>();
  return { ...original, createDefaultCategories: vi.fn(original.createDefaultCategories) };
});

const PASSWORD = 'Senha@123';

type RegisterJson = { user: { id: string; name: string; email: string } };
const emails: string[] = [];

function newEmail() {
  const email = `auth-routes-${crypto.randomUUID()}@test.local`;
  emails.push(email);
  return email;
}

describe('POST /auth/register', () => {
  let server: TestServer;

  beforeAll(async () => {
    // Usuário de desenvolvimento que não existe: o cadastro não pode depender dele
    server = await startTestServer({ devUserEmail: `ninguem-${crypto.randomUUID()}@test.local` });
  });

  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: { in: emails } } });
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await server.close();
    await prisma.$disconnect();
  });

  function postRegister(body: unknown) {
    return fetch(`${server.baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  function sessionCookie(response: Response) {
    const cookies = response.headers.getSetCookie();
    expect(cookies).toHaveLength(1);

    const [pair = '', ...attributes] = cookies[0]!.split('; ');
    const [name, value = ''] = pair.split('=');
    return { name, value, attributes };
  }

  it('cria a conta e responde 201 só com id, nome e e-mail, sem token nem hash no corpo', async () => {
    const email = newEmail();

    const response = await postRegister({ name: 'Ana', email, password: PASSWORD });
    const body = (await response.json()) as RegisterJson;

    expect(response.status).toBe(201);
    expect(body).toEqual({ user: { id: expect.any(String) as string, name: 'Ana', email } });
    expect(await prisma.user.count({ where: { id: body.user.id } })).toBe(1);
  });

  it('abre a sessão num cookie HttpOnly, SameSite=Lax, do site inteiro, com a validade da sessão', async () => {
    const response = await postRegister({ name: 'Ana', email: newEmail(), password: PASSWORD });
    const { user } = (await response.json()) as RegisterJson;
    const cookie = sessionCookie(response);

    expect(cookie.name).toBe('session');
    expect(verifySessionToken(cookie.value).sub).toBe(user.id);
    expect(cookie.attributes).toEqual(
      expect.arrayContaining(['Max-Age=28800', 'Path=/', 'HttpOnly', 'SameSite=Lax']),
    );
    // Fora de produção não exige HTTPS, senão o cookie não chegaria em http://localhost
    expect(cookie.attributes).not.toContain('Secure');
  });

  it('normaliza o e-mail e recusa o mesmo e-mail com outras maiúsculas', async () => {
    const email = newEmail();

    const first = await postRegister({
      name: 'Ana',
      email: `  ${email.toUpperCase()} `,
      password: PASSWORD,
    });
    const second = await postRegister({ name: 'Outra', email, password: PASSWORD });

    expect(((await first.json()) as RegisterJson).user.email).toBe(email);
    expect(second.status).toBe(409);
    expect(await second.json()).toEqual({ message: AUTH_MESSAGES.emailTaken });
    expect(second.headers.getSetCookie()).toEqual([]);
    expect(await prisma.user.count({ where: { email } })).toBe(1);
  });

  it('guarda a senha com os espaços, exatamente como digitada', async () => {
    const email = newEmail();

    await postRegister({ name: 'Ana', email, password: '  Senha@123  ' });
    const { passwordHash } = await prisma.user.findUniqueOrThrow({ where: { email } });

    expect(await comparePassword('  Senha@123  ', passwordHash)).toBe(true);
    expect(await comparePassword('Senha@123', passwordHash)).toBe(false);
  });

  it.each([
    ['curta', 'Aa1@aaa', AUTH_MESSAGES.passwordTooShort],
    ['sem caractere especial', 'Senha1234', AUTH_MESSAGES.passwordWeak],
  ])('recusa senha %s com 400 e não grava nada', async (_case, password, message) => {
    const email = newEmail();

    const response = await postRegister({ name: 'Ana', email, password });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ message });
    expect(response.headers.getSetCookie()).toEqual([]);
    expect(await prisma.user.count({ where: { email } })).toBe(0);
  });

  it('recusa nome vazio e e-mail inválido com a mensagem do campo', async () => {
    const noName = await postRegister({ name: '  ', email: newEmail(), password: PASSWORD });
    const badEmail = await postRegister({ name: 'Ana', email: 'ana@', password: PASSWORD });

    expect(await noName.json()).toEqual({ message: AUTH_MESSAGES.nameRequired });
    expect(await badEmail.json()).toEqual({ message: AUTH_MESSAGES.emailInvalid });
  });

  it('ignora campos extras, como um passwordHash enviado no corpo', async () => {
    const email = newEmail();

    await postRegister({ name: 'Ana', email, password: PASSWORD, passwordHash: 'x' });
    const { passwordHash } = await prisma.user.findUniqueOrThrow({ where: { email } });

    expect(passwordHash).toMatch(/^\$2b\$12\$/);
  });

  it('responde 500 genérico quando as categorias falham, sem gravar nem logar a senha', async () => {
    const email = newEmail();
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(createDefaultCategories).mockRejectedValueOnce(new Error('falha nas categorias'));

    const response = await postRegister({ name: 'Ana', email, password: PASSWORD });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ message: 'Erro interno no servidor.' });
    expect(response.headers.getSetCookie()).toEqual([]);
    expect(await prisma.user.count({ where: { email } })).toBe(0);
    expect(consoleError).toHaveBeenCalled();
    expect(JSON.stringify(consoleError.mock.calls.map(String))).not.toContain(PASSWORD);
  });
});
