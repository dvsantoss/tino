import { formatDate, monthKeyToDate, type MonthKey } from '@repo/shared';
import { useId } from 'react';

import {
  ATTENTION_MESSAGES,
  type AttentionItem,
  type AttentionTone,
} from '@/domains/budgets/utils/attention-items';
import { cn } from '@/shared/utils/cn';

const TONE_CLASSES: Record<AttentionTone, string> = {
  alert: 'border-alert text-alert',
  caution: 'border-caution text-caution',
  muted: 'border-muted text-muted',
};

type AttentionSectionProps = { items: AttentionItem[]; month: MonthKey };

export function AttentionSection({ items, month }: AttentionSectionProps) {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-3 border-b border-line px-5 py-6 md:px-8"
    >
      <h2 id={titleId} className="type-section-title">
        Pede atenção
      </h2>
      {items.length > 0 ? (
        <ul className="flex flex-col">
          {items.map((item) => (
            <li
              key={item.key}
              className="flex items-start gap-3.5 border-b border-surface-active py-2.5"
            >
              <span
                className={cn(
                  'flex-none border px-1.5 py-0.5 font-mono text-[11px] tracking-[0.12em]',
                  TONE_CLASSES[item.tone],
                )}
              >
                {item.tag}
              </span>
              <span className="text-prose">{item.text}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-prose">
          {ATTENTION_MESSAGES.empty(formatDate(monthKeyToDate(month), 'month'))}
        </p>
      )}
      <p className="type-note text-muted">{ATTENTION_MESSAGES.reminder}</p>
    </section>
  );
}
