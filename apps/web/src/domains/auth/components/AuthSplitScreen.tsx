'use client';

import type { ReactNode } from 'react';

import { CompoundInterestShowcase } from '@/domains/auth/components/CompoundInterestShowcase';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';

const DESKTOP_QUERY = '(min-width: 1024px)';

// Tela dividida do cadastro e do login: simulação à esquerda, conteúdo à direita
export function AuthSplitScreen({ children }: { children: ReactNode }) {
  // No celular o painel nem monta, para a animação não rodar escondida
  const isDesktop = useMediaQuery(DESKTOP_QUERY, true);

  return (
    <div className="type-body flex min-h-dvh bg-paper text-ink">
      {isDesktop && (
        <section
          aria-label="Simulação de juros compostos"
          className="relative hidden min-w-0 flex-[3_1_560px] overflow-hidden border-r border-line bg-surface p-[clamp(32px,5vw,64px)] lg:block"
        >
          <CompoundInterestShowcase />
        </section>
      )}
      <main className="flex min-w-0 flex-[1_1_500px] items-center justify-center p-[clamp(32px,5vw,72px)]">
        <div className="flex w-full max-w-[420px] flex-col gap-7">{children}</div>
      </main>
    </div>
  );
}
