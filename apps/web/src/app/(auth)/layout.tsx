import type { ReactNode } from 'react';

import { GuestGuard } from '@/domains/auth/components/GuestGuard';

// Telas de entrada (cadastro e login): sem a moldura do app e só para quem não entrou
export default function AuthLayout({ children }: { children: ReactNode }) {
  return <GuestGuard>{children}</GuestGuard>;
}
