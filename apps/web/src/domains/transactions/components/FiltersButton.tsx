import { FilterIcon } from '@/shared/components/icons';

// Só no celular, como no artboard: abre o modal com todos os filtros
export function FiltersButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label="Filtros"
      onClick={onClick}
      className="focus-ring flex size-11 items-center justify-center border border-line bg-paper md:hidden"
    >
      <FilterIcon size={18} strokeWidth={1.6} />
    </button>
  );
}
