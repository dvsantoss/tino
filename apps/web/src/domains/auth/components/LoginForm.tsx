'use client';

import { AUTH_MESSAGES } from '@repo/shared';
import { isAxiosError } from 'axios';
import { useState, type FormEvent } from 'react';

import { AuthTextLink } from '@/domains/auth/components/AuthTextLink';
import { useLogin } from '@/domains/auth/hooks/useLogin';
import {
  LOGIN_FORM_FIELDS,
  loginFormSchema,
  toLoginFormErrors,
  type LoginFormErrors,
  type LoginFormField,
  type LoginFormValues,
} from '@/domains/auth/schemas/login-form.schema';
import { Button } from '@/shared/components/Button';
import { Input } from '@/shared/components/Input';
import { BrandMark } from '@/shared/components/layout/BrandMark';
import { PasswordInput } from '@/shared/components/PasswordInput';

export const LOGIN_ERROR = 'Não foi possível entrar. Tente de novo.';

const EMPTY_VALUES: LoginFormValues = { email: '', password: '' };

function isUnauthorized(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 401;
}

export function LoginForm() {
  const loginMutation = useLogin();
  const [values, setValues] = useState(EMPTY_VALUES);
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  function update(field: LoginFormField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  // Leva o foco ao primeiro campo com erro: o leitor de tela anuncia a mensagem ligada a ele
  function focusFirstError(form: HTMLFormElement, fieldErrors: LoginFormErrors) {
    const field = LOGIN_FORM_FIELDS.find((name) => fieldErrors[name]);
    if (field) (form.elements.namedItem(field) as HTMLInputElement | null)?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loginMutation.isPending) return;
    const form = event.currentTarget;
    setSubmitError(null);

    const parsed = loginFormSchema.safeParse(values);
    if (!parsed.success) {
      const fieldErrors = toLoginFormErrors(parsed.error);
      setErrors(fieldErrors);
      focusFirstError(form, fieldErrors);
      return;
    }
    setErrors({});

    try {
      await loginMutation.mutateAsync(parsed.data);
    } catch (error) {
      // No login, o 401 é sempre credencial errada, sem dizer qual das duas
      setSubmitError(isUnauthorized(error) ? AUTH_MESSAGES.invalidCredentials : LOGIN_ERROR);
    }
  }

  const isPending = loginMutation.isPending;

  return (
    <>
      <BrandMark size="lg" />

      <div className="flex flex-col gap-2">
        <h1 className="type-page-title text-[34px]">Entrar</h1>
        <p className="leading-[1.6] text-prose">Bom te ver de novo. Seu mês está esperando.</p>
      </div>

      <form
        noValidate
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-4"
      >
        <Input
          name="email"
          type="email"
          label="E-mail"
          autoComplete="email"
          placeholder="voce@email.com"
          fieldSize="lg"
          value={values.email}
          error={errors.email}
          onChange={(event) => update('email', event.target.value)}
        />
        <PasswordInput
          name="password"
          label="Senha"
          autoComplete="current-password"
          placeholder="••••••••"
          fieldSize="lg"
          value={values.password}
          error={errors.password}
          onChange={(event) => update('password', event.target.value)}
        />

        {submitError && (
          <p role="alert" className="type-note text-alert">
            {submitError}
          </p>
        )}

        <Button
          type="submit"
          variant="primary"
          size="xl"
          disabled={isPending}
          className="mt-1.5 justify-center"
        >
          {isPending ? 'Entrando…' : 'Entrar'}
        </Button>
      </form>

      <div className="flex flex-col gap-3.5 border-t border-line pt-5.5">
        <span className="text-prose">
          Ainda não tem conta? <AuthTextLink href="/criar-conta">Criar conta</AuthTextLink>
        </span>
        <span className="type-note text-muted">Seus dados ficam só com você.</span>
      </div>
    </>
  );
}
