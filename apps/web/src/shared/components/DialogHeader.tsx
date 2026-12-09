import type { ReactNode } from 'react';

import { CloseIcon } from '@/shared/components/icons';

type DialogHeaderProps = {
  title: string;
  titleId: string;
  onCancel: () => void;
  mobileAction?: ReactNode;
  // Rótulo do botão da esquerda no celular ("Voltar" no detalhe da transação)
  cancelLabel?: string;
};

// Desktop: título e "×", como no Nova transação; celular: Cancelar · título · ação
export function DialogHeader({
  title,
  titleId,
  onCancel,
  mobileAction,
  cancelLabel = 'Cancelar',
}: DialogHeaderProps) {
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center border-b border-line px-2 py-1.5 md:flex md:justify-between md:px-6 md:py-4.5">
      <button
        type="button"
        onClick={onCancel}
        className="focus-ring flex h-11 items-center justify-self-start px-3 text-muted md:hidden"
      >
        {cancelLabel}
      </button>
      <h2 id={titleId} className="type-section-title md:text-[20px]">
        {title}
      </h2>
      <div className="justify-self-end md:hidden">{mobileAction}</div>
      <button
        type="button"
        aria-label="Fechar"
        onClick={onCancel}
        className="focus-ring flex size-9 items-center justify-center max-md:hidden"
      >
        <CloseIcon size={16} strokeWidth={1.8} />
      </button>
    </div>
  );
}
