'use client';

import type { Category } from '@/domains/categories/services/categories';
import { CategoryOptions } from '@/domains/imports/components/CategoryOptions';
import { EditableCell } from '@/domains/imports/components/EditableCell';
import {
  RowStatusBadge,
  STATUS_ROW_BG,
  STATUS_TEXT,
} from '@/domains/imports/components/RowStatusBadge';
import type { ReviewedRow, RowPatch } from '@/domains/imports/utils/import-review';
import { cn } from '@/shared/utils/cn';

type ImportReviewTableProps = {
  rows: ReviewedRow[];
  categories: Category[];
  onEdit: (index: number, patch: RowPatch) => void;
  onToggle: (index: number, checked: boolean) => void;
};

const TH = 'type-label px-2 py-2.5 text-left text-[10px] whitespace-nowrap';

// Receita em Positivo e despesa em Alerta; na duplicada (fundo Superfície), Tinta pelo contraste
export function amountTone(row: ReviewedRow): string | undefined {
  if (row.type === null || row.status === 'duplicate') return undefined;
  return row.type === 'INCOME' ? 'text-positive' : 'text-alert';
}

export function lineLabel(line: number): string {
  return String(line).padStart(2, '0');
}

// A tabela do ImportarConferir.dc.html; só a célula em edição vira campo
export function ImportReviewTable({ rows, categories, onEdit, onToggle }: ImportReviewTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-260 border-collapse text-[13px]">
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className={cn(TH, 'w-7 pl-7')}>
              <span className="sr-only">Importar</span>
            </th>
            <th scope="col" className={cn(TH, 'w-9')}>
              Linha
            </th>
            <th scope="col" className={cn(TH, 'w-37.5')}>
              Status
            </th>
            <th scope="col" className={cn(TH, 'w-28')}>
              Data
            </th>
            <th scope="col" className={TH}>
              Descrição
            </th>
            <th scope="col" className={cn(TH, 'w-50')}>
              Categoria
            </th>
            <th scope="col" className={cn(TH, 'w-30 text-right')}>
              Valor
            </th>
            <th scope="col" className={cn(TH, 'w-37.5 pr-7')}>
              Nota
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const line = lineLabel(row.line);
            return (
              <tr
                key={row.line}
                className={cn('border-b border-surface-active', STATUS_ROW_BG[row.status])}
              >
                <td className="py-2 pr-2 pl-7 align-top">
                  <input
                    type="checkbox"
                    checked={row.selected}
                    disabled={!row.selectable}
                    aria-label={`Importar linha ${line}`}
                    onChange={(event) => onToggle(row.index, event.target.checked)}
                    className="focus-ring mt-2.25 size-4 accent-ink"
                  />
                </td>
                <td className="px-2 pt-4 align-top font-mono text-[12px] text-muted">{line}</td>
                <td className="p-2 align-top">
                  <div className="flex flex-col gap-1 pt-1.5">
                    <RowStatusBadge status={row.status} />
                    {row.message && (
                      <span className={cn('text-[12px] leading-[1.4]', STATUS_TEXT[row.status])}>
                        {row.message}
                      </span>
                    )}
                  </div>
                </td>
                <td className="p-2 align-top">
                  <EditableCell
                    label={`Data da linha ${line}`}
                    value={row.date}
                    onCommit={(date) => onEdit(row.index, { date })}
                    className="font-mono text-[12px]"
                  />
                </td>
                <td className="p-2 align-top">
                  <EditableCell
                    label={`Descrição da linha ${line}`}
                    value={row.description}
                    placeholder="Descrição"
                    onCommit={(description) => onEdit(row.index, { description })}
                  />
                </td>
                <td className="p-2 align-top">
                  {row.type ? (
                    <select
                      aria-label={`Categoria da linha ${line}`}
                      value={row.categoryId ?? ''}
                      onChange={(event) =>
                        onEdit(row.index, { categoryId: event.target.value || null })
                      }
                      className="focus-ring h-8.5 w-full border border-line bg-paper px-2 text-[13px]"
                    >
                      <option value="">
                        {row.categoryText && !row.categoryId
                          ? `“${row.categoryText}” · escolher`
                          : 'Escolha uma categoria'}
                      </option>
                      <CategoryOptions categories={categories} type={row.type} />
                    </select>
                  ) : (
                    <span className="flex h-8.5 items-center px-2 text-muted">Corrija o valor</span>
                  )}
                </td>
                <td className="p-2 align-top">
                  <EditableCell
                    label={`Valor da linha ${line}`}
                    value={row.amount}
                    inputMode="decimal"
                    onCommit={(amount) => onEdit(row.index, { amount })}
                    className={cn('text-right font-mono', amountTone(row))}
                  />
                </td>
                <td className="py-2 pr-7 pl-2 align-top">
                  <EditableCell
                    label={`Nota da linha ${line}`}
                    value={row.note}
                    onCommit={(note) => onEdit(row.index, { note })}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
