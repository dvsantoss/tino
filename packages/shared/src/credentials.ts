import { z } from 'zod';

export const USER_NAME_MIN_LENGTH = 2;
export const USER_NAME_MAX_LENGTH = 60;

// Maior e-mail válido pela RFC 5321
export const EMAIL_MAX_LENGTH = 254;

// O bcrypt só considera os primeiros 72 bytes da senha
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 64;

// Custo do bcrypt, o mesmo na API e no seed
export const PASSWORD_SALT_ROUNDS = 12;

const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).+$/;

export const AUTH_MESSAGES = {
  nameRequired: 'Informe seu nome.',
  nameTooShort: `Use pelo menos ${USER_NAME_MIN_LENGTH} caracteres.`,
  nameTooLong: `Use até ${USER_NAME_MAX_LENGTH} caracteres.`,
  emailInvalid: 'Informe um e-mail válido.',
  emailTooLong: `Use até ${EMAIL_MAX_LENGTH} caracteres.`,
  passwordRequired: 'Informe a senha.',
  passwordTooShort: `A senha deve conter no mínimo ${PASSWORD_MIN_LENGTH} caracteres`,
  passwordTooLong: `A senha deve conter no máximo ${PASSWORD_MAX_LENGTH} caracteres`,
  passwordWeak:
    'A senha deve conter letras maiúsculas, minúsculas, números e ao menos um caractere especial',
  emailTaken: 'Este e-mail já está em uso',
  // Igual para e-mail sem conta e senha errada: a resposta não revela qual dos dois errou
  invalidCredentials: 'E-mail ou senha incorretos',
} as const;

// Schemas usados pela API e pelo web, para as duas validações nunca divergirem
export const userNameSchema = z
  .string({ error: AUTH_MESSAGES.nameRequired })
  .trim()
  .min(1, AUTH_MESSAGES.nameRequired)
  .min(USER_NAME_MIN_LENGTH, AUTH_MESSAGES.nameTooShort)
  .max(USER_NAME_MAX_LENGTH, AUTH_MESSAGES.nameTooLong);

// Normaliza antes de validar: "Ana@X.com " e "ana@x.com" são o mesmo e-mail
export const emailSchema = z
  .string({ error: AUTH_MESSAGES.emailInvalid })
  .trim()
  .toLowerCase()
  .max(EMAIL_MAX_LENGTH, AUTH_MESSAGES.emailTooLong)
  .pipe(z.email(AUTH_MESSAGES.emailInvalid));

// Sem trim: a senha vale exatamente como foi digitada
export const passwordSchema = z
  .string({ error: AUTH_MESSAGES.passwordRequired })
  .min(1, AUTH_MESSAGES.passwordRequired)
  .min(PASSWORD_MIN_LENGTH, AUTH_MESSAGES.passwordTooShort)
  .max(PASSWORD_MAX_LENGTH, AUTH_MESSAGES.passwordTooLong)
  .regex(PASSWORD_PATTERN, AUTH_MESSAGES.passwordWeak);

// Login sem regra de força: se a regra mudar, quem tem senha antiga continua entrando
export const loginPasswordSchema = z
  .string({ error: AUTH_MESSAGES.passwordRequired })
  .min(1, AUTH_MESSAGES.passwordRequired)
  .max(PASSWORD_MAX_LENGTH, AUTH_MESSAGES.passwordTooLong);
