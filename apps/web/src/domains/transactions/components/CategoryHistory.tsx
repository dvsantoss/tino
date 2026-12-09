import { formatBRL, today } from '@repo/shared';

import type { CategoryHistory as History } from '@/domains/transactions/services/transactions';
import {
  historyAverage,
  historyBars,
  historyComparison,
} from '@/domains/transactions/utils/category-history';

// "Histórico em Lazer": 6 barras e a comparação com a média, como no Transacoes.dc.html
export function CategoryHistory({ history }: { history: History }) {
  const bars = historyBars(history);
  const average = historyAverage(history);
  const comparison = historyComparison(history, today());
  // Meses anteriores num tom claro da mesma cor, misturado ao fundo: fica opaco e segue o tema
  const pastTint = `color-mix(in oklab, ${history.color} 32%, var(--color-paper))`;
  // A média num tom mais escuro da mesma cor, para aparecer sobre o tom claro e sobre a barra cheia
  const averageShade = `color-mix(in oklab, ${history.color} 75%, var(--color-ink))`;
  // Traço de 4px e espaço de 3px, iguais em todo navegador (o border-dashed não deixa escolher)
  const averageDash = `repeating-linear-gradient(to right, ${averageShade} 0 4px, transparent 4px 7px)`;

  return (
    <section
      aria-labelledby="category-history-title"
      className="flex flex-col gap-2.5 border-t border-line pt-4.5"
    >
      <h3 id="category-history-title" className="text-[13px] font-normal text-muted">
        Histórico em {history.name}
      </h3>
      <div className="relative">
        <ul className="flex h-14 items-end gap-1.5">
          {bars.map((bar) => {
            const text = `${bar.label}: ${formatBRL(bar.total, { sign: 'none' })}`;
            return (
              <li key={bar.month} title={text} className="flex h-full flex-1 flex-col justify-end">
                <span className="sr-only">{text}</span>
                <span
                  aria-hidden="true"
                  style={{
                    height: `${bar.height}%`,
                    backgroundColor: bar.highlighted ? history.color : pastTint,
                  }}
                />
              </li>
            );
          })}
        </ul>
        {average && (
          <div
            aria-hidden="true"
            title={`Média dos meses anteriores: ${formatBRL(average.total, { sign: 'none' })}`}
            className="absolute inset-x-0 h-px translate-y-1/2"
            style={{ bottom: `${average.height}%`, backgroundImage: averageDash }}
          />
        )}
      </div>
      {comparison && <p className="text-[13px] text-muted">{comparison}</p>}
    </section>
  );
}
