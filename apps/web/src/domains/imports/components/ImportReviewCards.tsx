'use client';

import { formatBRL } from '@repo/shared';
import { useId, useState } from 'react';

import type { Category } from '@/domains/categories/services/categories';
import { categoryLabel } from '@/domains/transactions/utils/category-options';
import { CategoryOptions } from '@/domains/imports/components/CategoryOptions';
import { amountTone, lineLabel } from '@/domains/imports/components/ImportReviewTable';
import {
  RowStatusBadge,
  STATUS_ROW_BG,
  STATUS_TEXT,
} from '@/domains/imports/components/RowStatusBadge';
import type { ReviewedRow, RowPatch } from '@/domains/imports/utils/import-review';
import { Button } from '@/shared/components/Button';
import { Input } from '@/shared/components/Input';
import { Select } from '@/shared/components/Select';
import { cn } from '@/shared/utils/cn';

type ImportReviewCardsProps = {
  rows: ReviewedRow[];
  categories: Category[];
  onEdit: (index: number, patch: RowPatch) => void;
  onToggle: (index: number, checked: boolean) => void;
};

type TextField = 'date' | 'description' | 'amount' | 'note';

function amountText(row: ReviewedRow): string {
  return row.cents === null ? row.amount : formatBRL(row.cents, { sign: 'always' });
}

function categoryText(row: ReviewedRow, categories: Category[]): string {
  if (row.categoryId) return categoryLabel(categories, row.categoryId);
  return row.categoryText ? `${row.categoryText} (não existe)` : 'Sem categoria';
}

// Os cartões do MobileImportarConferir.dc.html: tocar abre a edição, "Concluir edição" fecha
export function ImportReviewCards({ rows, categories, onEdit, onToggle }: ImportReviewCardsProps) {
  return (
    <ul className="flex flex-col gap-2 px-5 pt-2.5 pb-5">
      {rows.map((row) => (
        <ReviewCard
          key={row.line}
          row={row}
          categories={categories}
          onEdit={(patch) => onEdit(row.index, patch)}
          onToggle={(checked) => onToggle(row.index, checked)}
        />
      ))}
    </ul>
  );
}

function ReviewCard({
  row,
  categories,
  onEdit,
  onToggle,
}: {
  row: ReviewedRow;
  categories: Category[];
  onEdit: (patch: RowPatch) => void;
  onToggle: (checked: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const line = lineLabel(row.line);

  // Cada campo confirma ao sair dele: digitar não refaz a conferência a cada tecla
  function commit(field: TextField, value: string) {
    if (value !== row[field]) onEdit({ [field]: value });
  }

  return (
    <li className={cn('border border-line', STATUS_ROW_BG[row.status])}>
      <div className="flex gap-3 p-3">
        <input
          type="checkbox"
          checked={row.selected}
          disabled={!row.selectable}
          aria-label={`Importar linha ${line}`}
          onChange={(event) => onToggle(event.target.checked)}
          className="focus-ring mt-0.5 size-5 flex-none accent-ink"
        />
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="focus-ring flex min-w-0 flex-1 flex-col gap-1.5 text-left"
        >
          <span className="flex items-center justify-between gap-2">
            <RowStatusBadge status={row.status} />
            <span className="font-mono text-[11px] text-muted">LINHA {line}</span>
          </span>
          <span className="flex items-baseline justify-between gap-2.5">
            <span className="truncate">{row.description || 'Sem descrição'}</span>
            <span className={cn('flex-none font-mono', amountTone(row))}>{amountText(row)}</span>
          </span>
          <span className="type-note text-muted">
            {row.date} · {categoryText(row, categories)}
          </span>
          {row.message && (
            <span className={cn('text-[12px]', STATUS_TEXT[row.status])}>{row.message}</span>
          )}
        </button>
      </div>

      {open && (
        <div id={panelId} className="flex flex-col gap-2.5 border-t border-line p-3">
          <Input
            label="Data"
            defaultValue={row.date}
            onBlur={(event) => commit('date', event.target.value)}
            className="font-mono"
          />
          <Input
            label="Descrição"
            defaultValue={row.description}
            onBlur={(event) => commit('description', event.target.value)}
          />
          {row.type ? (
            <Select
              label="Categoria"
              value={row.categoryId ?? ''}
              onChange={(event) => onEdit({ categoryId: event.target.value || null })}
            >
              <option value="">Escolha uma categoria</option>
              <CategoryOptions categories={categories} type={row.type} />
            </Select>
          ) : (
            <p className="type-note text-muted">Corrija o valor para escolher a categoria.</p>
          )}
          <Input
            label="Valor"
            inputMode="decimal"
            defaultValue={row.amount}
            onBlur={(event) => commit('amount', event.target.value)}
            className="font-mono"
          />
          <Input
            label="Nota"
            defaultValue={row.note}
            onBlur={(event) => commit('note', event.target.value)}
          />
          <Button size="lg" className="justify-center" onClick={() => setOpen(false)}>
            Concluir edição
          </Button>
        </div>
      )}
    </li>
  );
}
