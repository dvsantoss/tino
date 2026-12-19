import { formatDate, type Period } from '@repo/shared';

import { CsvFileIcon } from '@/domains/imports/components/CsvFileIcon';
import { downloadImportTemplate } from '@/domains/imports/components/ImportFileStep';
import { Button } from '@/shared/components/Button';
import { PlusIcon, UploadIcon } from '@/shared/components/icons';
import { useNewTransaction } from '@/shared/components/layout/NewTransactionContext';

type TransactionsEmptyStateProps = {
  period: Period;
  // Com filtros, o caminho é limpar, não lançar
  onClearFilters?: () => void;
  // Só para quem ainda não tem nenhuma transação: "Ainda sem transações? Importe um CSV"
  onImport?: () => void;
};

// O botão aparece também no celular: é o caminho para o primeiro lançamento
export function TransactionsEmptyState({
  period,
  onClearFilters,
  onImport,
}: TransactionsEmptyStateProps) {
  const { open } = useNewTransaction();

  if (onImport && !onClearFilters) {
    return <FirstUseEmptyState onImport={onImport} onNewTransaction={open} />;
  }

  return (
    <div className="flex flex-col items-center gap-5 px-5 py-16 text-center md:px-8">
      {onClearFilters ? (
        <>
          <p className="type-body text-prose">Nenhuma transação encontrada.</p>
          <Button size="lg" onClick={onClearFilters}>
            Limpar filtros
          </Button>
        </>
      ) : (
        <>
          <p className="type-body text-prose">
            Nenhuma transação em {formatDate(period.start, 'month')}.
          </p>
          <Button
            variant="primary"
            size="lg"
            icon={<PlusIcon size={15} strokeWidth={1.8} />}
            onClick={open}
          >
            Nova transação
          </Button>
        </>
      )}
    </div>
  );
}

// O ImportarVazio.dc.html: o arquivo entre as linhas tracejadas, importar ou lançar à mão
function FirstUseEmptyState({
  onImport,
  onNewTransaction,
}: {
  onImport: () => void;
  onNewTransaction: () => void;
}) {
  return (
    <section aria-labelledby="first-use-title" className="flex justify-center px-5 py-16 md:px-8">
      <div className="flex w-full max-w-140 flex-col items-center gap-5 text-center">
        <div className="relative flex h-30 w-full items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-[30%] border-t border-dashed border-line"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-[70%] border-t border-dashed border-line"
          />
          <CsvFileIcon className="relative scale-160 -rotate-6" />
        </div>
        <h2 id="first-use-title" className="type-page-title text-[32px]">
          Ainda sem transações?
        </h2>
        <p className="max-w-110 text-prose">
          Importe um CSV com o extrato do seu banco e confira tudo antes de salvar. Se preferir,
          lance a primeira à mão.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            variant="primary"
            icon={<UploadIcon size={15} strokeWidth={1.8} />}
            onClick={onImport}
            className="h-11 px-4.5"
          >
            Importe um CSV
          </Button>
          <Button onClick={onNewTransaction} className="h-11 px-4.5">
            Nova transação
          </Button>
        </div>
        <button
          type="button"
          onClick={downloadImportTemplate}
          className="focus-ring font-mono text-[12px] text-muted underline underline-offset-3"
        >
          Baixar modelo .csv
        </button>
      </div>
    </section>
  );
}
