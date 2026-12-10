// @vitest-environment jsdom
import { AUTH_MESSAGES } from '@repo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  PASSWORD_HINT,
  REGISTER_ERROR,
  RegisterForm,
} from '@/domains/auth/components/RegisterForm';
import { CURRENT_USER_QUERY_KEY } from '@/shared/hooks/useCurrentUser';

const service = vi.hoisted(() => ({ register: vi.fn() }));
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
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  render(
    <QueryClientProvider client={queryClient}>
      <RegisterForm />
    </QueryClientProvider>,
  );
  return { invalidate, user: userEvent.setup() };
}

const nameInput = () => screen.getByLabelText('Nome');
const emailInput = () => screen.getByLabelText('E-mail');
const passwordInput = () => screen.getByLabelText('Senha');
const submitButton = () => screen.getByRole('button', { name: /Criar conta|Criando conta/ });

async function fill(user: ReturnType<typeof userEvent.setup>, password = 'Senha@123') {
  await user.type(nameInput(), 'Ana');
  await user.type(emailInput(), ' Ana@Exemplo.com ');
  await user.type(passwordInput(), password);
}

function describedBy(input: HTMLElement) {
  return document.getElementById(input.getAttribute('aria-describedby') ?? '')?.textContent;
}

describe('RegisterForm', () => {
  beforeEach(() => {
    service.register.mockResolvedValue(USER);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('mostra os campos do artboard, com a regra da senha ligada ao campo', () => {
    renderForm();

    expect(screen.getByRole('heading', { name: 'Criar conta' })).toBeTruthy();
    expect(nameInput().getAttribute('autocomplete')).toBe('name');
    expect(emailInput().getAttribute('autocomplete')).toBe('email');
    expect(passwordInput().getAttribute('autocomplete')).toBe('new-password');
    expect(passwordInput()).toHaveProperty('type', 'password');
    expect(describedBy(passwordInput())).toBe(PASSWORD_HINT);
  });

  it('leva ao login pelo link "Entrar"', () => {
    renderForm();

    expect(screen.getByRole('link', { name: 'Entrar' }).getAttribute('href')).toBe('/entrar');
  });

  it('cria a conta com o e-mail normalizado, atualiza o usuário atual e vai para a Visão geral', async () => {
    const { invalidate, user } = renderForm();

    await fill(user);
    await user.click(submitButton());

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    expect(service.register.mock.calls[0]?.[0]).toEqual({
      name: 'Ana',
      email: 'ana@exemplo.com',
      password: 'Senha@123',
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: CURRENT_USER_QUERY_KEY });
  });

  it('mostra as mensagens dos campos vazios sem chamar a API e foca o primeiro', async () => {
    const { user } = renderForm();

    await user.click(submitButton());

    expect(service.register).not.toHaveBeenCalled();
    expect(describedBy(nameInput())).toBe(AUTH_MESSAGES.nameRequired);
    expect(describedBy(emailInput())).toBe(AUTH_MESSAGES.emailInvalid);
    expect(describedBy(passwordInput())).toBe(AUTH_MESSAGES.passwordRequired);
    expect(nameInput().getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(nameInput());
  });

  it('recusa a senha fraca no campo da senha, sem chamar a API', async () => {
    const { user } = renderForm();

    await fill(user, 'senha1234');
    await user.click(submitButton());

    expect(service.register).not.toHaveBeenCalled();
    expect(describedBy(passwordInput())).toBe(AUTH_MESSAGES.passwordWeak);
    expect(document.activeElement).toBe(passwordInput());
  });

  it('mostra "Este e-mail já está em uso" no e-mail quando a API responde 409', async () => {
    service.register.mockRejectedValue(apiError(409));
    const { user } = renderForm();

    await fill(user);
    await user.click(submitButton());

    await waitFor(() => expect(describedBy(emailInput())).toBe(AUTH_MESSAGES.emailTaken));
    expect(document.activeElement).toBe(emailInput());
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('mostra o erro genérico sem apagar o que foi digitado', async () => {
    service.register.mockRejectedValue(apiError(500));
    const { user } = renderForm();

    await fill(user);
    await user.click(submitButton());

    expect((await screen.findByRole('alert')).textContent).toBe(REGISTER_ERROR);
    expect(nameInput()).toHaveProperty('value', 'Ana');
    // O input type="email" já tira os espaços das pontas, como no navegador
    expect(emailInput()).toHaveProperty('value', 'Ana@Exemplo.com');
    expect(passwordInput()).toHaveProperty('value', 'Senha@123');
    expect(submitButton().textContent).toBe('Criar conta');
  });

  it('desabilita o botão enquanto envia, sem permitir envio duplo', async () => {
    let finish: (user: typeof USER) => void = () => {};
    service.register.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const { user } = renderForm();

    await fill(user);
    await user.click(submitButton());
    await user.keyboard('{Enter}');

    expect(submitButton().textContent).toBe('Criando conta…');
    expect(submitButton()).toHaveProperty('disabled', true);
    expect(service.register).toHaveBeenCalledTimes(1);

    finish(USER);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
  });

  it('cria a conta só com o teclado', async () => {
    const { user } = renderForm();

    await user.tab();
    expect(document.activeElement).toBe(nameInput());
    await user.keyboard('Ana');
    await user.tab();
    await user.keyboard('ana@exemplo.com');
    await user.tab();
    expect(document.activeElement).toBe(passwordInput());
    await user.keyboard('Senha@123');
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Mostrar senha' }));
    await user.keyboard('{Enter}');
    expect(passwordInput()).toHaveProperty('type', 'text');
    await user.tab();
    expect(document.activeElement).toBe(submitButton());
    await user.keyboard('{Enter}');

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
  });
});
