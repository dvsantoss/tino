import { UploadIcon } from '@/shared/components/icons';

// Desktop: "Importar" com ícone e borda de Tinta; celular: só o ícone, como o botão de filtros
export function ImportButton({ onClick }: { onClick: () => void }) {
  return (
    <>
      <button
        type="button"
        onClick={onClick}
        className="focus-ring inline-flex h-9 items-center gap-2 border border-ink bg-paper px-3 text-ink hover:bg-surface max-md:hidden"
      >
        <UploadIcon size={15} strokeWidth={1.8} />
        Importar
      </button>
      <button
        type="button"
        aria-label="Importar"
        onClick={onClick}
        className="focus-ring flex size-11 items-center justify-center border border-line bg-paper md:hidden"
      >
        <UploadIcon size={18} strokeWidth={1.6} />
      </button>
    </>
  );
}
