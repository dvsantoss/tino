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

// Celular: seções por dia; a linha ainda não abre o detalhe
export function TransactionList({ days }: { days: StatementDay[] }) {
  return (
    <div className="flex flex-col">
      {days.map((day) => (
        <section key={day.date} aria-label={formatDate(day.date, 'weekday')}>
          <div className="flex justify-between border-b border-surface-active bg-surface px-5 py-2">
            <h2 className="type-label">{formatDate(day.date, 'shortWeekday')}</h2>
            <span className="type-note text-muted">{dayTotalDisplay(day.total)}</span>
          </div>
          <ul>
            {day.items.map((item) => {
              const category = categoryDisplay(item);
              const amount = amountDisplay(item);
              return (
                <li
                  key={item.id}
                  className="flex items-center gap-3 border-b border-surface-active px-5 py-3"
                >
                  <span
                    aria-hidden="true"
                    className="size-2 flex-none"
                    style={{ backgroundColor: category.color }}
                  />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{item.description}</span>
                    <span className="type-note truncate text-muted">
                      {category.label} · {accountDisplay(item)}
                    </span>
                  </span>
                  <span
                    className={cn(
                      'type-data flex-none text-[14px]',
                      AMOUNT_TONE_CLASSES[amount.tone],
                    )}
                  >
                    {amount.text}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
