import { formatDate } from '@repo/shared';

import type { StatementDay } from '@/domains/transactions/utils/statement-days';
import {
  accountDisplay,
  AMOUNT_TONE_CLASSES,
  amountDisplay,
  categoryDisplay,
  dayTotalDisplay,
  tagsDisplay,
} from '@/domains/transactions/utils/transaction-display';
import { cn } from '@/shared/utils/cn';

type TransactionListProps = {
  days: StatementDay[];
  openId: string | null;
  onOpen: (id: string) => void;
};

// Celular: seções por dia; receita e despesa abrem o detalhe, a transferência ainda não (T18)
export function TransactionList({ days, openId, onOpen }: TransactionListProps) {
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
              const content = (
                <>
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
                    {item.tags.length > 0 && (
                      <span className="type-note truncate text-muted">{tagsDisplay(item)}</span>
                    )}
                  </span>
                  <span
                    className={cn(
                      'type-data flex-none text-[14px]',
                      AMOUNT_TONE_CLASSES[amount.tone],
                    )}
                  >
                    {amount.text}
                  </span>
                </>
              );
              return (
                <li
                  key={item.id}
                  aria-current={item.id === openId || undefined}
                  className="border-b border-surface-active"
                >
                  <button
                    type="button"
                    data-transaction-id={item.id}
                    onClick={() => onOpen(item.id)}
                    className={cn(ROW_CLASSES, 'focus-ring w-full text-left')}
                  >
                    {content}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

const ROW_CLASSES = 'flex items-center gap-3 px-5 py-3';
