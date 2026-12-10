'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

import { useSession } from '@/domains/auth/hooks/useSession';
import { consumeReturnTo } from '@/shared/lib/return-to';

// Telas de entrada só para quem não tem sessão; quem já entrou segue para onde ia
export function GuestGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { isSuccess, isError } = useSession();

  useEffect(() => {
    if (isSuccess) router.replace(consumeReturnTo(new URLSearchParams(window.location.search)));
  }, [isSuccess, router]);

  return isError ? children : null;
}
