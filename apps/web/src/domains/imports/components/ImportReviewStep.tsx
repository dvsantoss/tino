'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

import type { Category } from '@/domains/categories/services/categories';
import { ImportBulkFields } from '@/domains/imports/components/ImportBulkFields';
import { ImportFooter } from '@/domains/imports/components/ImportFooter';
import { ImportReviewCards } from '@/domains/imports/components/ImportReviewCards';
import { ImportReviewTable } from '@/domains/imports/components/ImportReviewTable';
import { ImportSummary } from '@/domains/imports/components/ImportSummary';
import {
  importButtonLabel,
  leftOutConfirmTitle,
  leftOutLabel,
  leftOutReasons,
  rowsOfTab,
  summarizeReview,
  type ReviewedRow,
  type ReviewTab,
  type RowPatch,
} from '@/domains/imports/utils/import-review';
import type { WizardAction, WizardState } from '@/domains/imports/utils/import-wizard';
import type { Tag } from '@/domains/tags/services/tags';
import { Button } from '@/shared/components/Button';
import { getTabId, Tabs } from '@/shared/components/Tabs';

type ImportReviewStepProps = {
  state: WizardState;
  rows: ReviewedRow[];
  accountName: string;
  categories: Category[];
  knownTags: Tag[];
  isDesktop: boolean;
  duplicateCheckFailed: boolean;
  dispatch: (action: WizardAction) => void;
  onBack: () => void;
  onSubmit: () => void;
  // "Descartar as alterações?" no lugar das ações do rodapé
  confirmation?: ReactNode;
};

const TAB_LABELS: Record<ReviewTab, string> = {
  all: 'Todas',
  problems: 'Com problema',
  duplicates: 'Duplicadas',
};

// Etapa 2 do ImportarConferir.dc.html (tabela) e do MobileImportarConferir.dc.html (cartões)
export function ImportReviewStep({
  state,
  rows,
  accountName,
  categories,
  knownTags,
  isDesktop,
  duplicateCheckFailed,
  dispatch,
  onBack,
  onSubmit,
  confirmation,
}: ImportReviewStepProps) {
  const [tab, setTab] = useState<ReviewTab>('all');
  const [confirmingLeftOut, setConfirmingLeftOut] = useState(false);
  const tabsId = useId();
  const confirmTitleId = useId();
  const confirmTextId = useId();
  const reviewButtonId = useId();
  const submitButtonId = useId();
  const returnFocus = useRef(false);
  const summary = summarizeReview(rows);
  const visible = rowsOfTab(rows, tab);
  const leftOut = summary.total - summary.selected;

  // A pergunta leva o foco para "Voltar e revisar"; ao sair dela, o foco volta ao botão de importar
  useEffect(() => {
    if (confirmingLeftOut) document.getElementById(reviewButtonId)?.focus();
    else if (returnFocus.current) {
      returnFocus.current = false;
      document.getElementById(submitButtonId)?.focus();
    }
  }, [confirmingLeftOut, reviewButtonId, submitButtonId]);

  // Mexer nas linhas muda a conta: a pergunta some e volta a ser feita no próximo clique
  const edit = (index: number, patch: RowPatch) => {
    setConfirmingLeftOut(false);
    dispatch({ type: 'edit', index, patch, categories });
  };
  const toggle = (index: number, checked: boolean) => {
    setConfirmingLeftOut(false);
    dispatch({ type: 'toggle', indexes: [index], checked });
  };

  function requestSubmit() {
    if (leftOut > 0) setConfirmingLeftOut(true);
    else onSubmit();
  }

  function cancelLeftOut() {
    returnFocus.current = true;
    setConfirmingLeftOut(false);
  }

  const leftOutConfirmation = confirmingLeftOut && (
    <div
      role="group"
      aria-labelledby={confirmTitleId}
      aria-describedby={confirmTextId}
      className="flex w-full flex-col gap-3 md:flex-row md:items-center md:justify-between"
    >
      <div className="flex flex-col gap-0.5">
        <span id={confirmTitleId} className="type-body font-medium text-ink">
          {leftOutConfirmTitle(leftOut)}
        </span>
        <span id={confirmTextId} className="type-note text-prose">
          {leftOutReasons(rows)}. Elas não serão importadas; dá para corrigir antes ou importar só
          as marcadas.
        </span>
      </div>
      <div className="flex flex-none gap-2">
        <Button
          id={reviewButtonId}
          size="lg"
          onClick={cancelLeftOut}
          className="max-md:h-12.5 max-md:flex-1 max-md:justify-center"
        >
          Voltar e revisar
        </Button>
        <Button
          variant="primary"
          size="lg"
          onClick={onSubmit}
          className="px-4.5 max-md:h-12.5 max-md:flex-1 max-md:justify-center"
        >
          Importar {summary.selected} mesmo assim
        </Button>
      </div>
    </div>
  );

  const note = duplicateCheckFailed
    ? 'Não foi possível conferir as duplicadas. Edite uma linha para tentar de novo.'
    : leftOutLabel(summary.total, summary.selected);

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line bg-surface px-5 py-3.5 md:px-7">
          <span className="text-prose">
            {state.file?.name} → <span className="text-ink">{accountName}</span> ·{' '}
            {state.keepBalance ? 'saldo atual mantido' : 'o saldo da conta vai mudar'}
          </span>
          {isDesktop && (
            <span className="type-note text-muted">Clique em qualquer célula para editar</span>
          )}
        </div>

        <ImportSummary summary={summary} isDesktop={isDesktop} />

        <ImportBulkFields
          tags={state.tags}
          knownTags={knownTags}
          bulk={state.bulk}
          categories={categories}
          onTagsChange={(tags) => dispatch({ type: 'tags', tags })}
          onBulkChange={(categoryType, categoryId) =>
            dispatch({ type: 'bulk', categoryType, categoryId, categories })
          }
        />

        <Tabs
          idPrefix={tabsId}
          label="Filtrar linhas"
          value={tab}
          onChange={(id) => setTab(id as ReviewTab)}
          items={(Object.keys(TAB_LABELS) as ReviewTab[]).map((id) => ({
            id,
            label: (
              <>
                {TAB_LABELS[id]} <span className="font-mono text-[12px]">{summary.tabs[id]}</span>
              </>
            ),
          }))}
          className="md:px-7"
        />

        <div role="tabpanel" aria-labelledby={getTabId(tabsId, tab)}>
          {visible.length === 0 ? (
            <p className="type-body px-5 py-8 text-muted md:px-7">Nenhuma linha neste grupo.</p>
          ) : isDesktop ? (
            <ImportReviewTable
              rows={visible}
              categories={categories}
              onEdit={edit}
              onToggle={toggle}
            />
          ) : (
            <ImportReviewCards
              rows={visible}
              categories={categories}
              onEdit={edit}
              onToggle={toggle}
            />
          )}
        </div>
      </div>

      <ImportFooter note={confirmation || leftOutConfirmation ? undefined : note}>
        {confirmation || leftOutConfirmation || (
          <>
            <Button
              size="lg"
              aria-label="Voltar"
              onClick={onBack}
              className="max-md:w-12.5 max-md:h-12.5 max-md:justify-center"
            >
              <span aria-hidden="true">←</span>
              <span className="max-md:hidden">Voltar</span>
            </Button>
            <Button
              id={submitButtonId}
              variant="primary"
              size="lg"
              disabled={summary.selected === 0}
              onClick={requestSubmit}
              className="px-4.5 max-md:h-12.5 max-md:flex-1 max-md:justify-center"
            >
              {importButtonLabel(summary.selected)}
            </Button>
          </>
        )}
      </ImportFooter>
    </>
  );
}
