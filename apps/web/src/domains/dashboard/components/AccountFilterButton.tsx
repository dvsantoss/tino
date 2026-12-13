import { ChevronDownIcon } from '@/shared/components/icons';
import { cn } from '@/shared/utils/cn';

type AccountFilterButtonProps = {
  label: string;
  isDesktop: boolean;
  onOpen: () => void;
};

// No celular ocupa a linha abaixo do cabeçalho, em largura total
export function AccountFilterButton({ label, isDesktop, onOpen }: AccountFilterButtonProps) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={`Contas: ${label}`}
      onClick={onOpen}
      className={cn(
        'focus-ring flex items-center gap-2 border border-line bg-paper px-3',
        isDesktop ? 'h-9 hover:bg-surface' : 'h-11 w-full justify-between',
      )}
    >
      {label}
      <ChevronDownIcon size={14} strokeWidth={1.8} />
    </button>
  );
}
