'use client';

import { useId, useState, type ChangeEvent, type Dispatch, type DragEvent } from 'react';

import type { Account } from '@/domains/accounts/services/accounts';
import { CsvFileIcon } from '@/domains/imports/components/CsvFileIcon';
import { ImportFooter } from '@/domains/imports/components/ImportFooter';
import { ImportRules } from '@/domains/imports/components/ImportRules';
import { downloadTextFile } from '@/domains/imports/utils/download';
import { formatFileSize, readImportFile } from '@/domains/imports/utils/import-file';
import {
  IMPORT_TEMPLATE_FILE_NAME,
  importTemplateContent,
} from '@/domains/imports/utils/import-template';
import {
  missingForContinue,
  type WizardAction,
  type WizardState,
} from '@/domains/imports/utils/import-wizard';
import { Button } from '@/shared/components/Button';
import { Label } from '@/shared/components/Label';
import { cn } from '@/shared/utils/cn';

type ImportFileStepProps = {
  state: WizardState;
  // Só as ativas: conta arquivada não recebe importação
  accounts: Account[];
  // Categorias ainda carregando: sem elas não dá para montar a conferência
  isLoading: boolean;
  dispatch: Dispatch<WizardAction>;
  onCancel: () => void;
  onContinue: () => void;
};

const ACCOUNT_TYPE_SUFFIX: Partial<Record<Account['type'], string>> = {
  CHECKING: 'corrente',
  CASH: 'dinheiro',
};

export function downloadImportTemplate() {
  downloadTextFile(IMPORT_TEMPLATE_FILE_NAME, importTemplateContent());
}

// Etapa 1 do ImportarArquivo.dc.html: conta, "Manter o saldo", arquivo e as regras
export function ImportFileStep({
  state,
  accounts,
  isLoading,
  dispatch,
  onCancel,
  onContinue,
}: ImportFileStepProps) {
  const accountId = useId();
  const inputId = useId();
  const switchLabelId = useId();
  const switchHintId = useId();
  const [isDragging, setIsDragging] = useState(false);
  const missing = missingForContinue(state);

  async function choose(file: File | undefined) {
    if (!file) return;
    dispatch({ type: 'fileRead', name: file.name, result: await readImportFile(file) });
  }

  function handleInput(event: ChangeEvent<HTMLInputElement>) {
    const [file] = event.target.files ?? [];
    // Limpa para o mesmo arquivo poder ser escolhido de novo depois de "Remover"
    event.target.value = '';
    void choose(file);
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    void choose(event.dataTransfer.files[0]);
  }

  const rowCount = state.file?.rowCount ?? 0;
  const note =
    missing ??
    (rowCount === 1 ? '1 linha pronta para conferir' : `${rowCount} linhas prontas para conferir`);

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-5.5 overflow-y-auto px-5 py-5.5 md:px-7">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={accountId}>
            Conta <span className="text-alert">*</span>
          </Label>
          <select
            id={accountId}
            value={state.accountId ?? ''}
            aria-required="true"
            aria-describedby={`${accountId}-hint`}
            onChange={(event) =>
              dispatch({ type: 'account', accountId: event.target.value || null })
            }
            className="focus-ring h-11 w-full border border-line bg-paper px-3 text-ink"
          >
            <option value="">Escolha a conta…</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {ACCOUNT_TYPE_SUFFIX[account.type]
                  ? `${account.name} · ${ACCOUNT_TYPE_SUFFIX[account.type]}`
                  : account.name}
              </option>
            ))}
          </select>
          <span id={`${accountId}-hint`} className="type-note text-muted">
            Todas as linhas do arquivo entram nesta conta.
          </span>
        </div>

        <div className="flex items-start gap-4 border border-line px-4 py-3.5">
          <button
            type="button"
            role="switch"
            aria-checked={state.keepBalance}
            aria-labelledby={switchLabelId}
            aria-describedby={switchHintId}
            onClick={() => dispatch({ type: 'keepBalance', value: !state.keepBalance })}
            className={cn(
              'focus-ring flex h-6 w-11 flex-none border border-ink p-0.5',
              state.keepBalance ? 'justify-end bg-ink' : 'justify-start bg-paper',
            )}
          >
            <span className={cn('size-4.5', state.keepBalance ? 'bg-paper' : 'bg-ink')} />
          </button>
          <div className="flex flex-col gap-1">
            <span id={switchLabelId}>Manter o saldo atual da conta</span>
            <span id={switchHintId} className="text-[13px] text-prose">
              O tino ajusta o saldo inicial para que o saldo de hoje não mude. Desligue se as
              transações ainda não estão no saldo do banco.
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="type-label">Arquivo</span>

          {!state.file && !state.fileError && (
            <label
              htmlFor={inputId}
              onDragOver={(event) => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={cn(
                'flex min-h-42 cursor-pointer flex-col items-center justify-center gap-3 border border-dashed bg-surface p-6 text-center has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink',
                isDragging ? 'border-ink' : 'border-hatch',
              )}
            >
              <CsvFileIcon />
              <span>
                Arraste o arquivo .csv aqui ou{' '}
                <span className="underline underline-offset-3">escolha no computador</span>
              </span>
              <span className="type-label">ATÉ 1 MB · 1.000 LINHAS</span>
              <input
                id={inputId}
                type="file"
                accept=".csv,text/csv"
                onChange={handleInput}
                className="sr-only"
              />
            </label>
          )}

          {state.file && (
            <div className="flex items-center gap-3.5 border border-ink px-4 py-3.5">
              <CsvFileIcon className="flex-none" />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate">{state.file.name}</span>
                <span className="type-note text-muted">
                  {formatFileSize(state.file.size)} ·{' '}
                  {state.file.rowCount === 1 ? '1 linha' : `${state.file.rowCount} linhas`} ·
                  separador {state.file.separator}
                </span>
              </div>
              <Button onClick={() => dispatch({ type: 'removeFile' })}>Remover</Button>
            </div>
          )}

          {state.fileError && (
            <div role="alert" className="flex flex-col gap-3 border border-alert bg-alert/5 p-4">
              <div className="flex items-center gap-3.5">
                <span className="border border-alert px-1.5 py-0.5 font-mono text-[11px] tracking-[0.12em] text-alert">
                  ERRO
                </span>
                <span className="min-w-0 flex-1 truncate">{state.fileError.name}</span>
              </div>
              <span className="text-prose">{state.fileError.message}</span>
              <Button className="self-start" onClick={() => dispatch({ type: 'removeFile' })}>
                Escolher outro arquivo
              </Button>
            </div>
          )}

          <button
            type="button"
            onClick={downloadImportTemplate}
            className="focus-ring self-start font-mono text-[12px] text-ink underline-offset-3 hover:underline"
          >
            ↓ Baixar modelo .csv
          </button>
        </div>

        <ImportRules defaultOpen={!state.file} />
      </div>

      <ImportFooter note={note}>
        <Button size="lg" onClick={onCancel} className="max-md:hidden">
          Cancelar
        </Button>
        <Button
          variant="primary"
          size="lg"
          disabled={missing !== null || isLoading}
          onClick={onContinue}
          className="px-4.5 max-md:h-12.5 max-md:flex-1 max-md:justify-center"
        >
          Continuar →
        </Button>
      </ImportFooter>
    </>
  );
}
