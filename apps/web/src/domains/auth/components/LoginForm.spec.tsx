// @vitest-environment jsdom
import { AUTH_MESSAGES } from '@repo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LOGIN_ERROR, LoginForm } from '@/domains/auth/components/LoginForm';
import { SESSION_QUERY_KEY } from '@/domains/auth/hooks/useSession';

const service = vi.hoisted(() => ({ login: vi.fn() }));
const router = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock('@/domains/auth/services/auth', () => service);
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const USER = { id: 'user-1', name: 'Ana', email: 'ana@exemplo.com' };

function apiError(status: number): AxiosError {
  const response = { status, data: { message: 'Erro' } } as AxiosResponse;
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, response);
}

function renderForm() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <LoginForm />
    </QueryClientProvider>,
  );
  return { queryClient, user: userEvent.setup() };
}

const emailInput = () => screen.getByLabelText('E-mail');
const passwordInput = () => screen.getByLabelText('Senha');
const submitButton = () => screen.getByRole('button', { name: /^(Entrar|Entrando…)$/ });

async function fill(user: ReturnType<typeof userEvent.setup>) {
  await user.type(emailInput(), ' Ana@Exemplo.com ');
  await user.type(passwordInput(), 'Senha@123');
}

function describedBy(input: HTMLElement) {
  return document.getElementById(input.getAttribute('aria-describedby') ?? '')?.textContent;
}

describe('LoginForm', () => {
  beforeEach(() => {
    service.login.mockResolvedValue(USER);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('mostra os textos e campos do artboard, sem "Esqueci a senha"', () => {
    renderForm();

    expect(screen.getByRole('heading', { name: 'Entrar' })).toBeTruthy();
    expect(screen.getByText('Bom te ver de novo. Seu mês está esperando.')).toBeTruthy();
    expect(emailInput().getAttribute('autocomplete')).toBe('email');
    expect(passwordInput().getAttribute('autocomplete')).toBe('current-password');
    expect(passwordInput()).toHaveProperty('type', 'password');
    expect(screen.queryByText(/Esqueci/)).toBeNull();
  });

  it('leva ao cadastro pelo link "Criar conta"', () => {
    renderForm();

    expect(screen.getByRole('link', { name: 'Criar conta' }).getAttribute('href')).toBe(
      '/criar-conta',
    );
  });

  it('entra com o e-mail normalizado, atualiza o usuário atual e vai para a Visão geral', async () => {
    const { queryClient, user } = renderForm();

    await fill(user);
    await user.click(submitButton());

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    expect(service.login.mock.calls[0]?.[0]).toEqual({
      email: 'ana@exemplo.com',
      password: 'Senha@123',
    });
    expect(queryClient.getQueryData(SESSION_QUERY_KEY)).toEqual(USER);
  });

  it('volta para a página que a pessoa tentou abrir', async () => {
    window.history.replaceState(null, '', '/entrar?returnTo=%2Ftransacoes%3Fde%3D2026-11-01');
    const { user } = renderForm();

    await fill(user);
    await user.click(submitButton());

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/transacoes?de=2026-11-01'));
    window.history.replaceState(null, '', '/');
  });

  it('ignora um returnTo para fora do app', async () => {
    window.history.replaceState(null, '', '/entrar?returnTo=https://evil.com');
    const { user } = renderForm();

    await fill(user);
    await user.click(submitButton());

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    window.history.replaceState(null, '', '/');
  });

  it('mostra as mensagens dos campos vazios sem chamar a API e foca o primeiro', async () => {
    const { user } = renderForm();

    await user.click(submitButton());

    expect(service.login).not.toHaveBeenCalled();
    expect(describedBy(emailInput())).toBe(AUTH_MESSAGES.emailInvalid);
    expect(describedBy(passwordInput())).toBe(AUTH_MESSAGES.passwordRequired);
    expect(emailInput().getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(emailInput());
  });

  it('mostra "E-mail ou senha incorretos" no 401, sem apagar o que foi digitado', async () => {
    service.login.mockRejectedValue(apiError(401));
    const { user } = renderForm();

    await fill(user);
    await user.click(submitButton());

    expect((await screen.findByRole('alert')).textContent).toBe(AUTH_MESSAGES.invalidCredentials);
    expect(emailInput()).toHaveProperty('value', 'Ana@Exemplo.com');
    expect(passwordInput()).toHaveProperty('value', 'Senha@123');
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('mostra o erro genérico quando a API falha por outro motivo', async () => {
    service.login.mockRejectedValue(apiError(500));
    const { user } = renderForm();

    await fill(user);
    await user.click(submitButton());

    expect((await screen.findByRole('alert')).textContent).toBe(LOGIN_ERROR);
    expect(submitButton().textContent).toBe('Entrar');
  });

  it('desabilita o botão enquanto envia, sem permitir envio duplo', async () => {
    let finish: (user: typeof USER) => void = () => {};
    service.login.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const { user } = renderForm();

    await fill(user);
    await user.click(submitButton());
    await user.keyboard('{Enter}');

    expect(submitButton().textContent).toBe('Entrando…');
    expect(submitButton()).toHaveProperty('disabled', true);
    expect(service.login).toHaveBeenCalledTimes(1);

    finish(USER);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
  });

  it('entra só com o teclado', async () => {
    const { user } = renderForm();

    await user.tab();
    expect(document.activeElement).toBe(emailInput());
    await user.keyboard('ana@exemplo.com');
    await user.tab();
    expect(document.activeElement).toBe(passwordInput());
    await user.keyboard('Senha@123');
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Mostrar senha' }));
    await user.tab();
    expect(document.activeElement).toBe(submitButton());
    await user.keyboard('{Enter}');

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
  });
});
