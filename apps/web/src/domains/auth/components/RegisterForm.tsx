'use client';

import { AUTH_MESSAGES, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@repo/shared';
import { isAxiosError } from 'axios';
import { useState, type FormEvent } from 'react';

import { AuthTextLink } from '@/domains/auth/components/AuthTextLink';
import { useRegister } from '@/domains/auth/hooks/useRegister';
import {
  REGISTER_FORM_FIELDS,
  registerFormSchema,
  toRegisterFormErrors,
  type RegisterFormErrors,
  type RegisterFormField,
  type RegisterFormValues,
} from '@/domains/auth/schemas/register-form.schema';
import { Button } from '@/shared/components/Button';
import { Input } from '@/shared/components/Input';
import { BrandMark } from '@/shared/components/layout/BrandMark';
import { PasswordInput } from '@/shared/components/PasswordInput';

export const REGISTER_ERROR = 'Não foi possível criar a conta. Tente de novo.';

export const PASSWORD_HINT = `De ${PASSWORD_MIN_LENGTH} a ${PASSWORD_MAX_LENGTH} caracteres, com letra maiúscula, minúscula, número e caractere especial.`;

const EMPTY_VALUES: RegisterFormValues = { name: '', email: '', password: '' };

function isConflict(error: unknown): boolean {
  return isAxiosError(error) && error.response?.status === 409;
}

export function RegisterForm() {
  const registerMutation = useRegister();
  const [values, setValues] = useState(EMPTY_VALUES);
  const [errors, setErrors] = useState<RegisterFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  function update(field: RegisterFormField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  // Leva o foco ao primeiro campo com erro: o leitor de tela anuncia a mensagem ligada a ele
  function focusFirstError(form: HTMLFormElement, fieldErrors: RegisterFormErrors) {
    const field = REGISTER_FORM_FIELDS.find((name) => fieldErrors[name]);
    if (field) (form.elements.namedItem(field) as HTMLInputElement | null)?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (registerMutation.isPending) return;
    const form = event.currentTarget;
    setSubmitError(null);

    const parsed = registerFormSchema.safeParse(values);
    if (!parsed.success) {
      const fieldErrors = toRegisterFormErrors(parsed.error);
      setErrors(fieldErrors);
      focusFirstError(form, fieldErrors);
      return;
    }
    setErrors({});

    try {
      await registerMutation.mutateAsync(parsed.data);
    } catch (error) {
      // O único 409 do cadastro é e-mail em uso
      if (isConflict(error)) {
        const fieldErrors = { email: AUTH_MESSAGES.emailTaken };
        setErrors(fieldErrors);
        focusFirstError(form, fieldErrors);
      } else {
        setSubmitError(REGISTER_ERROR);
      }
    }
  }

  const isPending = registerMutation.isPending;

  return (
    <>
      <BrandMark size="lg" />

      <div className="flex flex-col gap-2">
        <h1 className="type-page-title text-[34px]">Criar conta</h1>
        <p className="leading-[1.6] text-prose">Organize suas finanças em um só lugar.</p>
      </div>

      <form
        noValidate
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-4"
      >
        <Input
          name="name"
          label="Nome"
          autoComplete="name"
          placeholder="Seu nome"
          fieldSize="lg"
          value={values.name}
          error={errors.name}
          onChange={(event) => update('name', event.target.value)}
        />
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
          autoComplete="new-password"
          placeholder="••••••••"
          fieldSize="lg"
          hint={PASSWORD_HINT}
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
          {isPending ? 'Criando conta…' : 'Criar conta'}
        </Button>
      </form>

      <div className="flex flex-col gap-3.5 border-t border-line pt-5.5">
        <span className="text-prose">
          Já tem conta? <AuthTextLink href="/entrar">Entrar</AuthTextLink>
        </span>
        <span className="type-note text-muted">Seus dados ficam só com você.</span>
      </div>
    </>
  );
}
