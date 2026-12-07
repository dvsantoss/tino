import { CloseIcon } from '@/shared/components/icons';
import { cn } from '@/shared/utils/cn';

type AddFilterChipProps = {
  label: string;
  isDesktop: boolean;
  onClick: () => void;
};

// "+ Conta": tracejado, como no artboard
export function AddFilterChip({ label, isDesktop, onClick }: AddFilterChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'focus-ring h-9 flex-none border border-dashed border-mist bg-paper px-3 text-muted',
        !isDesktop && 'text-[13px]',
      )}
    >
      {label}
    </button>
  );
}

type AppliedFilterChipProps = {
  label: string;
  isDesktop: boolean;
  onOpen: () => void;
  // Sem ele, o chip não tem "×" (o período no mês atual)
  onRemove?: () => void;
  removeLabel?: string;
};

// Filtro aplicado no estilo do chip de período: Superfície ativa no desktop, Tinta no celular
export function AppliedFilterChip({
  label,
  isDesktop,
  onOpen,
  onRemove,
  removeLabel,
}: AppliedFilterChipProps) {
  return (
    <span
      className={cn(
        'inline-flex h-9 flex-none items-stretch border',
        isDesktop
          ? 'border-line bg-surface-active text-ink'
          : 'border-ink bg-ink text-[13px] text-paper',
      )}
    >
      <button
        type="button"
        onClick={onOpen}
        className={cn('focus-ring whitespace-nowrap', onRemove ? 'pr-1.5 pl-3' : 'px-3')}
      >
        {label}
      </button>
      {onRemove && (
        <button
          type="button"
          aria-label={removeLabel}
          onClick={onRemove}
          className="focus-ring flex w-7 items-center justify-center"
        >
          <CloseIcon size={14} strokeWidth={1.8} />
        </button>
      )}
    </span>
  );
}
