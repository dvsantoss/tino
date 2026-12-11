'use client';

import { formatDate, monthKeyToDate, shiftMonthKey, type MonthKey } from '@repo/shared';
import { useId, useState } from 'react';

import { CategorySwatch } from '@/domains/budgets/components/CategorySwatch';
import { useBudgetMonths } from '@/domains/budgets/hooks/useBudgetMonths';
import { useCopyBudgets, useSaveBudgets } from '@/domains/budgets/hooks/useBudgetMutations';
import type { CopyBudgetsResult, MonthBudgets } from '@/domains/budgets/services/budgets';
import {
  buildCopyTiles,
  COPY_SHORTCUTS,
  copyGridMonths,
  copySummary,
  effectiveMonths,
  monthCountLabel,
  selectFirst,
  shortMonthLabel,
  toggleMonth,
  type CopyTile,
} from '@/domains/budgets/utils/copy-selection';
import type { Category } from '@/domains/categories/services/categories';
import { Button } from '@/shared/components/Button';
import { Dialog } from '@/shared/components/Dialog';
import { CheckIcon, CloseIcon } from '@/shared/components/icons';
import { Money } from '@/shared/components/Money';
import { cn } from '@/shared/utils/cn';

const MESSAGES = {
  subtitle: 'Escolha para quais meses levar os mesmos valores.',
  replace: 'Substituir os meses que já têm orçamento',
  loadError: 'Não foi possível carregar os meses.',
  copyError: 'Não foi possível copiar. Tente de novo.',
  undoError: 'Não foi possível desfazer. Ajuste cada mês na tela de Orçamentos.',
  undone: 'Cópia desfeita: os meses voltaram ao que eram.',
  afterCopy: 'Você pode ajustar cada mês depois, na tela de Orçamentos.',
  nothingCopied: 'Nenhum mês recebeu valores: todos já tinham orçamento.',
} as const;

type CopyBudgetDialogProps = {
  open: boolean;
  // Muda a cada abertura, para a seleção começar do zero
  formKey: number;
  // Mês da tela: a origem é o anterior a ele
  month: MonthKey;
  source: MonthBudgets;
  categories: Category[];
  onClose: () => void;
};

export function CopyBudgetDialog({ open, formKey, onClose, ...props }: CopyBudgetDialogProps) {
  const titleId = useId();

  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId} size="lg">
      <CopyBudgetForm key={formKey} open={open} titleId={titleId} onClose={onClose} {...props} />
    </Dialog>
  );
}

type CopyBudgetFormProps = Omit<CopyBudgetDialogProps, 'formKey'> & { titleId: string };

function CopyBudgetForm({
  open,
  titleId,
  month,
  source,
  categories,
  onClose,
}: CopyBudgetFormProps) {
  const months = copyGridMonths(month);
  const summaries = useBudgetMonths(month, open);
  const copy = useCopyBudgets();
  const undo = useSaveBudgets();
  // Quem clicou em "Copiar do mês anterior" quer pelo menos o mês da tela
  const [selected, setSelected] = useState(() => new Set([month]));
  const [replace, setReplace] = useState(false);
  const [result, setResult] = useState<CopyBudgetsResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const tiles = buildCopyTiles(months, summaries.data ?? [], selected, replace);
  const targets = effectiveMonths(tiles);
  const busy = copy.isPending || undo.isPending;
  const sourceName = formatDate(monthKeyToDate(shiftMonthKey(month, -1)), 'month');

  async function handleCopy() {
    setError(null);
    setNotice(null);
    try {
      setResult(await copy.mutateAsync({ from: shiftMonthKey(month, -1), to: targets, replace }));
    } catch {
      setError(MESSAGES.copyError);
    }
  }

  async function handleUndo() {
    if (!result) return;
    setError(null);
    try {
      if (result.before.length) await undo.mutateAsync(result.before);
      setResult(null);
      setNotice(MESSAGES.undone);
    } catch {
      setError(MESSAGES.undoError);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-5.5 md:px-7">
        <div className="flex flex-col gap-1.5">
          <span className="type-label">Orçamentos</span>
          <h2 id={titleId} className="type-section-title text-[24px]">
            Copiar o orçamento de {sourceName}
          </h2>
          <span className="type-body text-prose">{MESSAGES.subtitle}</span>
        </div>
        <button
          type="button"
          aria-label="Fechar"
          onClick={onClose}
          className="focus-ring flex size-9 flex-none items-center justify-center"
        >
          <CloseIcon size={16} strokeWidth={1.8} />
        </button>
      </div>

      <SourceStrip source={source} categories={categories} />

      <div className="flex flex-1 flex-col overflow-y-auto">
        {result ? (
          <CopyDone result={result} />
        ) : (
          <div className="flex flex-col gap-4 px-5 py-5.5 md:px-7">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <span className="type-label">Para quais meses</span>
              <div className="flex flex-wrap gap-1.5">
                {COPY_SHORTCUTS.map(({ label, count }) => (
                  <Button
                    key={label}
                    className="text-[13px]"
                    onClick={() => setSelected(selectFirst(months, count))}
                  >
                    {label}
                  </Button>
                ))}
                <Button className="text-[13px]" onClick={() => setSelected(new Set())}>
                  Limpar
                </Button>
              </div>
            </div>

            {summaries.isPending && (
              <p role="status" className="type-body text-muted">
                Carregando meses…
              </p>
            )}
            {summaries.isError && (
              <div role="alert" className="flex flex-col items-start gap-3">
                <p className="type-body">{MESSAGES.loadError}</p>
                <Button onClick={() => void summaries.refetch()}>Tentar de novo</Button>
              </div>
            )}
            {summaries.isSuccess && (
              <div
                role="group"
                aria-label="Meses de destino"
                className="grid grid-cols-3 gap-2 md:grid-cols-6"
              >
                {tiles.map((tile) => (
                  <MonthTile
                    key={tile.month}
                    tile={tile}
                    onToggle={() => setSelected((current) => toggleMonth(current, tile.month))}
                  />
                ))}
              </div>
            )}

            <label className="flex cursor-pointer items-center gap-2.5 text-prose">
              <input
                type="checkbox"
                checked={replace}
                onChange={(event) => setReplace(event.target.checked)}
                className="focus-ring size-4.5 accent-ink"
              />
              {MESSAGES.replace}
            </label>

            {notice && (
              <p role="status" className="type-note text-muted">
                {notice}
              </p>
            )}
          </div>
        )}

        {error && (
          <p role="alert" className="type-note px-5 pb-4 text-alert md:px-7">
            {error}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface px-5 py-4 md:px-7">
        <span className="type-note text-muted">
          {result ? MESSAGES.afterCopy : copySummary(tiles, replace)}
        </span>
        <div className="flex gap-2">
          {result ? (
            <>
              <Button size="lg" disabled={busy} onClick={() => void handleUndo()}>
                Desfazer
              </Button>
              <Button variant="primary" size="lg" disabled={busy} onClick={onClose}>
                Concluir
              </Button>
            </>
          ) : (
            <>
              <Button size="lg" onClick={onClose}>
                Cancelar
              </Button>
              <Button
                variant="primary"
                size="lg"
                disabled={!targets.length || busy || !summaries.isSuccess}
                onClick={() => void handleCopy()}
              >
                {targets.length ? `Copiar para ${monthCountLabel(targets.length)}` : 'Copiar'}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function SourceStrip({ source, categories }: { source: MonthBudgets; categories: Category[] }) {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const budgeted = source.budgets.flatMap(({ categoryId }) => byId.get(categoryId) ?? []);
  const total = source.budgets.reduce((sum, budget) => sum + budget.amount, 0);

  return (
    <div className="flex flex-wrap items-center gap-x-4.5 gap-y-2.5 border-b border-line bg-surface px-5 py-3.5 md:px-7">
      <span className="type-data">
        <Money cents={total} /> ·{' '}
        {budgeted.length === 1 ? '1 categoria' : `${budgeted.length} categorias`}
      </span>
      <ul className="flex flex-wrap gap-x-3.5 gap-y-1.5">
        {budgeted.map((category) => (
          <li key={category.id} className="flex items-center gap-1.5 text-[13px] text-prose">
            <CategorySwatch color={category.color} className="size-2" />
            {category.name}
          </li>
        ))}
      </ul>
    </div>
  );
}

const TILE_CLASSES = {
  selected: 'border-ink bg-ink text-paper',
  has: 'border-dashed border-mist bg-paper text-ink',
  empty: 'border-line bg-paper text-ink',
} as const;

const STATUS_COLOR = {
  selected: 'text-mist',
  has: 'text-caution',
  empty: 'text-muted',
} as const;

function MonthTile({ tile, onToggle }: { tile: CopyTile; onToggle: () => void }) {
  const look = tile.selected ? 'selected' : tile.hasBudget ? 'has' : 'empty';
  const date = monthKeyToDate(tile.month);
  const year = tile.month.slice(0, 4);
  // O ano em destaque marca a virada, como o "2027" do artboard
  const yearColor = tile.selected
    ? 'text-mist'
    : tile.month.endsWith('-01')
      ? 'text-ink'
      : 'text-muted';

  return (
    <button
      type="button"
      aria-pressed={tile.selected}
      aria-label={`${formatDate(date, 'monthYear')}, ${tile.statusLabel}`}
      onClick={onToggle}
      className={cn(
        'focus-ring flex h-26 flex-col justify-between border px-3 py-2.5 text-left',
        TILE_CLASSES[look],
      )}
    >
      <span className="flex w-full items-center justify-between">
        <span className={cn('font-mono text-[11px] tracking-[0.12em]', yearColor)}>{year}</span>
        <span
          className={cn(
            'flex size-4.5 items-center justify-center border',
            tile.selected ? 'border-paper bg-paper text-ink' : 'border-mist text-transparent',
          )}
        >
          <CheckIcon size={14} strokeWidth={2.4} />
        </span>
      </span>
      <span className="type-figure text-[32px]">{formatDate(date, 'shortMonth')}</span>
      <span
        className={cn(
          'truncate font-mono text-[10px] tracking-[0.1em] uppercase',
          STATUS_COLOR[look],
        )}
      >
        {tile.statusLabel}
      </span>
    </button>
  );
}

function CopyDone({ result }: { result: CopyBudgetsResult }) {
  return (
    <div role="status" className="flex flex-col items-start gap-3 px-5 py-10 md:px-7">
      <span className="flex size-11 items-center justify-center bg-ink text-paper">
        <CheckIcon size={22} strokeWidth={2.2} />
      </span>
      {result.copied.length ? (
        <>
          <span className="type-section-title text-[22px]">
            Orçamento copiado para {monthCountLabel(result.copied.length)}
          </span>
          <span className="type-data text-prose">
            {result.copied.map(shortMonthLabel).join(' · ')}
          </span>
        </>
      ) : (
        <span className="type-body">{MESSAGES.nothingCopied}</span>
      )}
    </div>
  );
}
