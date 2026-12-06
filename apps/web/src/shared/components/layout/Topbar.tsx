import type { ReactNode } from 'react';

import { BrandMark } from '@/shared/components/layout/BrandMark';
import { cn } from '@/shared/utils/cn';

export type TopbarProps = {
  title: string;
  actions?: ReactNode;
  // No celular, mostra a marca no lugar do título, que continua para o leitor de tela
  mobileBrand?: boolean;
};

export function Topbar({ title, actions, mobileBrand = false }: TopbarProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4 md:px-8 md:py-3.5">
      {mobileBrand && <BrandMark className="md:hidden" />}
      <h1 className={cn('type-page-title max-md:text-[24px]', mobileBrand && 'max-md:sr-only')}>
        {title}
      </h1>
      {actions && <div className="flex flex-wrap items-center gap-1.5 md:gap-2">{actions}</div>}
    </header>
  );
}
