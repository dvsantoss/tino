import type { Metadata } from 'next';

import { LoginScreen } from '@/domains/auth/components/LoginScreen';

export const metadata: Metadata = {
  title: 'Entrar',
};

export default function LoginPage() {
  return <LoginScreen />;
}
