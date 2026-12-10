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
