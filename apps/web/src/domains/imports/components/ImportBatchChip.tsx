import type { ImportBatch } from '@/domains/imports/services/imports';
import { Button } from '@/shared/components/Button';
import { CloseIcon } from '@/shared/components/icons';
import { cn } from '@/shared/utils/cn';

type ImportBatchChipProps = {
  // Ausente enquanto carrega: o chip já aparece, sem o nome do arquivo
  batch: ImportBatch | undefined;
  isDesktop: boolean;
  onRemove: () => void;
  onUndo: () => void;
};

// "Importação: <arquivo>" no estilo do chip de filtro aplicado, com "×" e "Desfazer importação"
export function ImportBatchChip({ batch, isDesktop, onRemove, onUndo }: ImportBatchChipProps) {
  return (
    <>
      <span
        className={cn(
          'inline-flex h-9 flex-none items-stretch border',
          isDesktop
            ? 'border-line bg-surface-active text-ink'
            : 'border-ink bg-ink text-[13px] text-paper',
        )}
      >
        <span className="flex items-center pr-1.5 pl-3 whitespace-nowrap">
          {batch ? `Importação: ${batch.fileName}` : 'Importação'}
        </span>
        <button
          type="button"
          aria-label="Remover filtro de importação"
          onClick={onRemove}
          className="focus-ring flex w-7 items-center justify-center"
        >
          <CloseIcon size={14} strokeWidth={1.8} />
        </button>
      </span>
      <Button
        disabled={!batch}
        onClick={onUndo}
        className={cn('flex-none', !isDesktop && 'text-[13px]')}
      >
        Desfazer importação
      </Button>
    </>
  );
}
