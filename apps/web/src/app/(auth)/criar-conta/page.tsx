import type { Metadata } from 'next';

import { RegisterScreen } from '@/domains/auth/components/RegisterScreen';

export const metadata: Metadata = {
  title: 'Criar conta',
};

export default function RegisterPage() {
  return <RegisterScreen />;
}
