import type { ReactNode } from 'react';

import { cn } from '@/shared/utils/cn';

// Rodapé das 3 etapas: o aviso à esquerda e as ações à direita; no celular, empilhados.
// Sem aviso, as ações (ou uma pergunta, como a das linhas de fora) ocupam a largura toda
export function ImportFooter({ note, children }: { note?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface px-5 py-4 max-md:flex-col max-md:items-stretch max-md:pb-6 md:px-7">
      {note !== undefined && (
        <span className="type-note text-muted max-md:text-center">{note}</span>
      )}
      <div
        className={cn(
          'flex flex-wrap gap-2 max-md:flex-nowrap',
          note === undefined && 'flex-1 justify-end',
        )}
      >
        {children}
      </div>
    </div>
  );
}
