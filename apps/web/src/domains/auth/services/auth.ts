import { api } from '@/shared/lib/api';

export type AuthUser = {
  id: string;
  name: string;
  email: string;
};

export type RegisterPayload = {
  name: string;
  email: string;
  password: string;
};

// A sessão chega só no cookie HttpOnly gravado pela API; o corpo traz o usuário
export async function register(payload: RegisterPayload): Promise<AuthUser> {
  const { data } = await api.post<{ user: AuthUser }>('/auth/register', payload);
  return data.user;
}

export type LoginPayload = {
  email: string;
  password: string;
};

export async function login(payload: LoginPayload): Promise<AuthUser> {
  const { data } = await api.post<{ user: AuthUser }>('/auth/login', payload);
  return data.user;
}

// A API encerra a sessão e apaga o cookie, que o JavaScript não consegue apagar sozinho
export async function logout(): Promise<void> {
  await api.post('/auth/logout');
}

// Quem está logado, conferido pela API a partir do cookie
export async function getSession(): Promise<AuthUser> {
  const { data } = await api.get<{ user: AuthUser }>('/auth/me');
  return data.user;
}
