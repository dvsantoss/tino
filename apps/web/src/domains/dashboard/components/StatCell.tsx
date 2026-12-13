import type { ReactNode } from 'react';

import { cn } from '@/shared/utils/cn';

type StatCellProps = {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  noteClassName?: string;
  highlighted?: boolean;
  isDesktop: boolean;
};

// Uma célula da faixa de indicadores: rótulo, valor grande e a linha de comparação
export function StatCell({
  label,
  value,
  note,
  noteClassName = 'text-muted',
  highlighted = false,
  isDesktop,
}: StatCellProps) {
  return (
    <div
      className={cn(
        'flex flex-col',
        highlighted ? 'bg-surface' : 'bg-paper',
        isDesktop ? 'gap-1 px-8 py-5' : 'gap-0.5 px-5 py-4',
      )}
    >
      <span className="type-label">{label}</span>
      <span className={cn('type-figure', isDesktop ? 'text-[28px]' : 'text-[22px]')}>{value}</span>
      {note && (
        <span className={cn(isDesktop ? 'text-[13px]' : 'type-note', noteClassName)}>{note}</span>
      )}
    </div>
  );
}
