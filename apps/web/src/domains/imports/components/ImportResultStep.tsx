import { formatBRL, formatTag, IMPORT_MESSAGES } from '@repo/shared';
import type { ReactNode } from 'react';

import { ImportFooter } from '@/domains/imports/components/ImportFooter';
import type { ImportResult, UndoImportResult } from '@/domains/imports/services/imports';
import { CheckIcon } from '@/shared/components/icons';
import { Button } from '@/shared/components/Button';

export type ImportResultStatus = 'importing' | 'success' | 'undone' | 'error';

type ImportResultStepProps = {
  status: ImportResultStatus;
  accountName: string;
  fileName: string;
  // As marcadas que foram (ou seriam) gravadas e as linhas que ficaram de fora
  importedCount: number;
  leftOut: number;
  tags: string[];
  keepBalance: boolean;
  result: ImportResult | undefined;
  undoResult: UndoImportResult | undefined;
  errorMessage: string | null;
  undoError: string | null;
  isUndoing: boolean;
  onUndo: () => void;
  onViewStatement: () => void;
  onRetry: () => void;
  onReviewAgain: () => void;
  onRestart: () => void;
  onClose: () => void;
};

function money(cents: number) {
  return <span className="font-mono text-ink">{formatBRL(cents)}</span>;
}

function plural(count: number, one: string, many: string) {
  return count === 1 ? `1 ${one}` : `${count} ${many}`;
}

function BalanceRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
      <dt className="text-prose">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

// Os dois saldos lado a lado e, embaixo, o porquê do ajuste em uma frase
function BalanceNote({ result, keepBalance }: { result: ImportResult; keepBalance: boolean }) {
  const adjusted = keepBalance && result.balanceAdjustment !== 0;
  const previousInitial = result.initialBalance - result.balanceAdjustment;

  return (
    <section
      aria-label="Saldo"
      className="flex flex-col gap-2.5 bg-surface px-3.5 py-3 text-[13px]"
    >
      <span className="font-mono text-[11px] tracking-[0.12em] text-ink">SALDO</span>
      <dl className="flex flex-col gap-1.5">
        <BalanceRow label="Saldo de hoje">
          {money(result.balance)}
          <span className="text-prose"> · {keepBalance ? 'não mudou' : 'com as importadas'}</span>
        </BalanceRow>
        <BalanceRow label="Saldo inicial">
          {adjusted ? (
            <>
              <span className="font-mono text-prose">{formatBRL(previousInitial)}</span>
              <span aria-hidden="true" className="text-prose">
                {' '}
                →{' '}
              </span>
              <span className="sr-only"> passou para </span>
              {money(result.initialBalance)}
            </>
          ) : (
            <>
              {money(result.initialBalance)}
              <span className="text-prose"> · não mudou</span>
            </>
          )}
        </BalanceRow>
      </dl>
      {adjusted && (
        <p className="text-prose">
          As transações importadas até hoje somam{' '}
          <span className="font-mono text-ink">
            {formatBRL(-result.balanceAdjustment, { sign: 'always' })}
          </span>{' '}
          e já estavam no saldo do banco. Para não contá-las duas vezes, o tino tirou esse valor do
          saldo inicial.
        </p>
      )}
      {!keepBalance && (
        <p className="text-prose">
          As transações importadas até hoje foram somadas ao saldo da {result.account.name}.
        </p>
      )}
    </section>
  );
}

const FOOTER_NOTES: Record<ImportResultStatus, string | undefined> = {
  importing: 'Isso leva só alguns segundos',
  success: '“Ver no extrato” abre Transações filtrado por este lote',
  undone: undefined,
  error: 'Seu arquivo e as correções continuam salvos aqui',
};

// Etapa 3 do ImportarPronto.dc.html: importando, sucesso, desfeita e erro
export function ImportResultStep(props: ImportResultStepProps) {
  const { status, accountName, result, undoResult } = props;
  const wide = 'max-md:h-12.5 max-md:flex-1 max-md:justify-center';

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {status === 'importing' && (
          <div role="status" className="flex flex-col gap-4 px-5 py-14 md:px-7">
            <span className="type-section-title text-[26px]">Importando…</span>
            <span className="text-prose">
              Salvando {plural(props.importedCount, 'transação', 'transações')} em {accountName}.
              Não feche esta janela.
            </span>
            <div className="h-1 overflow-hidden bg-surface-active">
              <div className="h-full w-2/5 animate-pulse bg-ink" />
            </div>
          </div>
        )}

        {status === 'success' && result && (
          <div role="status" className="flex flex-col gap-5.5 px-5 py-9 md:px-7">
            <span className="flex size-12 items-center justify-center bg-ink text-paper">
              <CheckIcon size={24} strokeWidth={2.2} />
            </span>
            <div className="flex flex-col gap-1.5">
              <span className="type-page-title text-[32px]">
                {plural(result.transactionCount, 'transação importada', 'transações importadas')} em{' '}
                {result.account.name}
              </span>
              <span className="type-note text-muted">
                {[
                  result.fileName,
                  props.leftOut > 0 &&
                    `${plural(props.leftOut, 'linha ficou', 'linhas ficaram')} de fora`,
                  props.tags.length > 0 &&
                    `${props.tags.length === 1 ? 'tag' : 'tags'} ${props.tags.map(formatTag).join(' ')}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
            <dl className="grid grid-cols-2 border border-line">
              <div className="flex flex-col gap-1 px-4.5 py-3.5">
                <dt className="type-label">Entradas</dt>
                <dd className="type-figure text-[26px] text-positive">
                  +{formatBRL(result.income, { sign: 'none' })}
                </dd>
              </div>
              <div className="flex flex-col gap-1 border-l border-line px-4.5 py-3.5">
                <dt className="type-label">Saídas</dt>
                <dd className="type-figure text-[26px] text-alert">
                  {result.expense > 0 && '−'}
                  {formatBRL(result.expense, { sign: 'none' })}
                </dd>
              </div>
            </dl>
            <BalanceNote result={result} keepBalance={props.keepBalance} />
            {props.undoError && (
              <p role="alert" className="type-body text-alert">
                {props.undoError}
              </p>
            )}
          </div>
        )}

        {status === 'undone' && undoResult && (
          <div role="status" className="flex flex-col gap-3 px-5 py-12 md:px-7">
            <span className="type-section-title text-[24px]">Importação desfeita</span>
            <span className="text-prose">
              {undoResult.removedCount === 1
                ? 'A transação foi removida'
                : `As ${undoResult.removedCount} transações foram removidas`}
              {result?.balanceAdjustment
                ? ` e o saldo inicial da ${accountName} voltou ao valor anterior.`
                : '.'}
            </span>
          </div>
        )}

        {status === 'error' && (
          <div role="alert" className="flex flex-col gap-3.5 px-5 py-10 md:px-7">
            <span className="self-start border border-alert px-1.5 py-0.5 font-mono text-[11px] tracking-[0.12em] text-alert">
              ERRO
            </span>
            <span className="type-page-title text-[30px]">{IMPORT_MESSAGES.nothingSaved}</span>
            {props.errorMessage && <span className="text-ink">{props.errorMessage}</span>}
            <span className="max-w-130 text-prose">
              Para não deixar o extrato pela metade, o tino desfez tudo: nenhuma das{' '}
              {plural(props.importedCount, 'transação', 'transações')} entrou e o saldo da{' '}
              {accountName} não mudou.
            </span>
          </div>
        )}
      </div>

      <ImportFooter note={FOOTER_NOTES[status]}>
        {status === 'success' && (
          <>
            <Button size="lg" disabled={props.isUndoing} onClick={props.onUndo} className={wide}>
              {props.isUndoing ? 'Desfazendo…' : 'Desfazer importação'}
            </Button>
            <Button
              variant="primary"
              size="lg"
              disabled={props.isUndoing}
              onClick={props.onViewStatement}
              className={`px-4.5 ${wide}`}
            >
              Ver no extrato →
            </Button>
          </>
        )}
        {status === 'undone' && (
          <>
            <Button size="lg" onClick={props.onRestart} className={wide}>
              Importar de novo
            </Button>
            <Button variant="primary" size="lg" onClick={props.onClose} className={wide}>
              Fechar
            </Button>
          </>
        )}
        {status === 'error' && (
          <>
            <Button size="lg" onClick={props.onClose} className="max-md:hidden">
              Fechar
            </Button>
            <Button size="lg" onClick={props.onReviewAgain} className={wide}>
              ← Conferir
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={props.onRetry}
              className={`px-4.5 ${wide}`}
            >
              Tentar de novo
            </Button>
          </>
        )}
      </ImportFooter>
    </>
  );
}
