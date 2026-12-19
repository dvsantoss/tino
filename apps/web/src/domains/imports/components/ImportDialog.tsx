'use client';

import { isAxiosError } from 'axios';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useMemo, useReducer, useRef, useState } from 'react';

import type { Account } from '@/domains/accounts/services/accounts';
import type { Category } from '@/domains/categories/services/categories';
import { ImportDialogHeader } from '@/domains/imports/components/ImportDialogHeader';
import { ImportFileStep } from '@/domains/imports/components/ImportFileStep';
import {
  ImportResultStep,
  type ImportResultStatus,
} from '@/domains/imports/components/ImportResultStep';
import { ImportReviewStep } from '@/domains/imports/components/ImportReviewStep';
import { useDuplicateCheck } from '@/domains/imports/hooks/useDuplicateCheck';
import { useCreateImport, useUndoImport } from '@/domains/imports/hooks/useImportMutations';
import type { CreateImportPayload } from '@/domains/imports/services/imports';
import { datesRange, importStatementUrl } from '@/domains/imports/utils/import-links';
import { reviewRows, selectedPayloadRows } from '@/domains/imports/utils/import-review';
import {
  initialWizardState,
  needsDiscardConfirm,
  wizardReducer,
} from '@/domains/imports/utils/import-wizard';
import type { Tag } from '@/domains/tags/services/tags';
import { Button } from '@/shared/components/Button';
import { Dialog } from '@/shared/components/Dialog';

type ImportDialogProps = {
  open: boolean;
  onClose: () => void;
  accounts: Account[];
  categories: Category[] | undefined;
  knownTags: Tag[];
  isDesktop: boolean;
};

const NO_KEYS: ReadonlySet<string> = new Set();

function apiMessage(error: unknown): string | null {
  return (isAxiosError<{ message?: string }>(error) && error.response?.data?.message) || null;
}

// O modal de importação em 3 etapas; nada é gravado antes de "Importar N transações"
export function ImportDialog({
  open,
  onClose,
  accounts,
  categories,
  knownTags,
  isDesktop,
}: ImportDialogProps) {
  const router = useRouter();
  const titleId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [state, dispatch] = useReducer(wizardReducer, undefined, () => initialWizardState());
  const [pendingLeave, setPendingLeave] = useState<'close' | 'back' | null>(null);
  const [submitted, setSubmitted] = useState<CreateImportPayload | null>(null);
  // Cada importação confere as duplicadas do zero: o lote anterior pode já estar gravado
  const [session, setSession] = useState(0);
  const create = useCreateImport();
  const undo = useUndoImport();

  const activeAccounts = accounts.filter((account) => !account.archived);
  const accountName = accounts.find((account) => account.id === state.accountId)?.name ?? '';
  const categoryList = useMemo(() => categories ?? [], [categories]);

  // Primeiro sem as duplicadas da conta, para saber o que conferir; depois com elas
  const baseRows = useMemo(
    () => reviewRows(state.rows, { categories: categoryList, accountName, existingKeys: NO_KEYS }),
    [state.rows, categoryList, accountName],
  );
  const duplicates = useDuplicateCheck(
    state.step === 'review' ? state.accountId : null,
    `${session}:${state.accountId ?? ''}`,
    baseRows,
  );
  const rows = useMemo(
    () =>
      reviewRows(state.rows, {
        categories: categoryList,
        accountName,
        existingKeys: duplicates.existingKeys,
      }),
    [state.rows, categoryList, accountName, duplicates.existingKeys],
  );

  // O foco vai ao título a cada etapa: o botão que levou até ela some
  useEffect(() => {
    if (open) titleRef.current?.focus();
  }, [state.step, open]);

  function close() {
    if (!create.isPending) onClose();
  }

  function requestLeave(kind: 'close' | 'back') {
    if (needsDiscardConfirm(state)) setPendingLeave(kind);
    else if (kind === 'back') dispatch({ type: 'back' });
    else close();
  }

  function discard() {
    const kind = pendingLeave;
    setPendingLeave(null);
    if (kind === 'back') dispatch({ type: 'back' });
    else close();
  }

  // Ao fechar, tudo volta ao começo para a próxima importação
  function handleClosed() {
    dispatch({ type: 'reset' });
    setSession((value) => value + 1);
    setPendingLeave(null);
    setSubmitted(null);
    create.reset();
    undo.reset();
    onClose();
  }

  function send(payload: CreateImportPayload) {
    setSubmitted(payload);
    create.reset();
    create.mutate(payload);
  }

  function submit() {
    if (!state.accountId || !state.file) return;
    dispatch({ type: 'submitted' });
    send({
      accountId: state.accountId,
      fileName: state.file.name,
      keepBalance: state.keepBalance,
      tags: state.tags,
      rows: selectedPayloadRows(rows),
    });
  }

  function viewStatement() {
    const range = datesRange(submitted?.rows.map((row) => row.date) ?? []);
    if (!create.data || !range) return;
    onClose();
    router.push(importStatementUrl(create.data.id, range.first, range.last));
  }

  let status: ImportResultStatus = 'importing';
  if (undo.isSuccess) status = 'undone';
  else if (create.isError) status = 'error';
  else if (create.isSuccess) status = 'success';

  const confirmation = pendingLeave && (
    <div
      role="group"
      aria-label="Descartar as alterações?"
      className="flex flex-wrap items-center gap-3"
    >
      <span className="type-body">Descartar as alterações?</span>
      <Button size="lg" onClick={() => setPendingLeave(null)}>
        Continuar editando
      </Button>
      <Button variant="primary" size="lg" onClick={discard}>
        Descartar
      </Button>
    </div>
  );

  return (
    <Dialog
      open={open}
      onClose={handleClosed}
      onCancel={(event) => {
        // Esc com correções pergunta antes; durante a gravação, não fecha
        if (create.isPending || needsDiscardConfirm(state)) {
          event.preventDefault();
          if (!create.isPending) setPendingLeave('close');
        }
      }}
      labelledBy={titleId}
      size={state.step === 'review' ? 'xl' : 'md'}
    >
      <div className="flex flex-col max-md:h-full md:max-h-[calc(100dvh-5rem)]">
        <ImportDialogHeader
          titleId={titleId}
          titleRef={titleRef}
          step={state.step}
          closeDisabled={create.isPending}
          onClose={() => requestLeave('close')}
        />

        {state.step === 'file' && (
          <ImportFileStep
            state={state}
            accounts={activeAccounts}
            isLoading={categories === undefined}
            dispatch={dispatch}
            onCancel={close}
            onContinue={() => dispatch({ type: 'continue', categories: categoryList })}
          />
        )}

        {state.step === 'review' && (
          <ImportReviewStep
            state={state}
            rows={rows}
            accountName={accountName}
            categories={categoryList}
            knownTags={knownTags}
            isDesktop={isDesktop}
            duplicateCheckFailed={duplicates.hasFailed}
            dispatch={dispatch}
            onBack={() => requestLeave('back')}
            onSubmit={submit}
            confirmation={confirmation}
          />
        )}

        {state.step === 'result' && (
          <ImportResultStep
            status={status}
            accountName={accountName}
            fileName={state.file?.name ?? ''}
            importedCount={submitted?.rows.length ?? 0}
            leftOut={rows.length - (submitted?.rows.length ?? 0)}
            tags={submitted?.tags ?? []}
            keepBalance={submitted?.keepBalance ?? state.keepBalance}
            result={create.data}
            undoResult={undo.data}
            errorMessage={apiMessage(create.error)}
            undoError={
              undo.isError
                ? (apiMessage(undo.error) ?? 'Não foi possível desfazer. Tente de novo.')
                : null
            }
            isUndoing={undo.isPending}
            onUndo={() => create.data && undo.mutate(create.data.id)}
            onViewStatement={viewStatement}
            onRetry={() => submitted && send(submitted)}
            onReviewAgain={() => {
              create.reset();
              dispatch({ type: 'reviewAgain' });
            }}
            onRestart={() => {
              create.reset();
              undo.reset();
              setSubmitted(null);
              setSession((value) => value + 1);
              dispatch({ type: 'restart' });
            }}
            onClose={close}
          />
        )}
      </div>
    </Dialog>
  );
}
