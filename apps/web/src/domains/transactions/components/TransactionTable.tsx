import { formatDate } from '@repo/shared';

import type { StatementDay } from '@/domains/transactions/utils/statement-days';
import {
  accountDisplay,
  AMOUNT_TONE_CLASSES,
  amountDisplay,
  categoryDisplay,
  dayTotalDisplay,
} from '@/domains/transactions/utils/transaction-display';
import { cn } from '@/shared/utils/cn';

// Desktop: um <tbody> por dia, com o cabeçalho do dia e as linhas
export function TransactionTable({ days }: { days: StatementDay[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-180 border-collapse">
        <thead>
          <tr className="text-left text-[13px] text-muted">
            <th scope="col" className="py-2.5 pr-3 pl-8 font-normal">
              Descrição
            </th>
            <th scope="col" className="px-3 py-2.5 font-normal">
              Categoria
            </th>
            <th scope="col" className="px-3 py-2.5 font-normal">
              Conta
            </th>
            <th scope="col" className="py-2.5 pr-8 pl-3 text-right font-normal">
              Valor
            </th>
          </tr>
        </thead>
        {days.map((day) => (
          <tbody key={day.date}>
            <tr className="border-t border-line bg-surface">
              <th
                scope="colgroup"
                colSpan={3}
                className="py-2 pr-3 pl-8 text-left text-[13px] font-normal"
              >
                {formatDate(day.date, 'weekday')}
              </th>
              <td className="type-data py-2 pr-8 pl-3 text-right text-muted">
                {dayTotalDisplay(day.total)}
              </td>
            </tr>
            {day.items.map((item) => {
              const category = categoryDisplay(item);
              const amount = amountDisplay(item);
              return (
                <tr key={item.id} className="border-t border-surface-active">
                  <td className="py-3 pr-3 pl-8">
                    <div className="flex flex-col">
                      <span>{item.description}</span>
                      {item.note && <span className="type-note text-muted">{item.note}</span>}
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-2 text-[13px]">
                      <span
                        aria-hidden="true"
                        className="size-2 flex-none"
                        style={{ backgroundColor: category.color }}
                      />
                      {category.label}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-[13px] text-muted">{accountDisplay(item)}</td>
                  <td
                    className={cn(
                      'type-data py-3 pr-8 pl-3 text-right',
                      AMOUNT_TONE_CLASSES[amount.tone],
                    )}
                  >
                    {amount.text}
                  </td>
                </tr>
              );
            })}
          </tbody>
        ))}
      </table>
    </div>
  );
}
