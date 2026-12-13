import type { ReactNode } from 'react';

import { cn } from '@/shared/utils/cn';

// Desktop: widgets lado a lado, separados por linhas de 1px (o fundo aparece no gap); celular: empilhados
export function OverviewWidgets({
  isDesktop,
  children,
}: {
  isDesktop: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        'flex',
        isDesktop ? 'flex-wrap gap-px border-b border-line bg-line' : 'flex-col',
      )}
    >
      {children}
    </div>
  );
}
