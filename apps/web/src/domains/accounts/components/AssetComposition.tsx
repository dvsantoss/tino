import { useState } from 'react';

import type { Account } from '@/domains/accounts/services/accounts';
import { composeAssets, formatShare } from '@/domains/accounts/utils/asset-composition';
import { Money } from '@/shared/components/Money';
import { cn } from '@/shared/utils/cn';

export function AssetComposition({ accounts }: { accounts: Account[] }) {
  const slices = composeAssets(accounts);
  // Faixa em foco pelo hover na barra ou na legenda; as outras esmaecem
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const active = activeIndex === null ? undefined : slices[activeIndex];
  const activeCenter =
    activeIndex === null
      ? 0
      : slices.slice(0, activeIndex).reduce((sum, slice) => sum + slice.share, 0) +
        slices[activeIndex]!.share / 2;
  const dimmed = (index: number) => activeIndex !== null && activeIndex !== index;

  return (
    <div className="flex flex-col gap-4">
      <h2 className="type-section-title">Composição dos ativos</h2>

      {slices.length === 0 ? (
        <p className="type-body text-muted">Nenhuma conta com saldo positivo.</p>
      ) : (
        <>
          <div className="relative" onPointerLeave={() => setActiveIndex(null)}>
            <div
              role="img"
              aria-label="Distribuição do saldo entre as contas"
              className="flex h-3.5 gap-0.5"
            >
              {slices.map((slice, index) => (
                // A largura é dado (a fração da conta), por isso vai em style; a cor segue em classe
                <div
                  key={slice.name}
                  data-testid="asset-slice"
                  onPointerEnter={() => setActiveIndex(index)}
                  onPointerDown={() => setActiveIndex(index)}
                  className={cn(
                    'origin-left animate-grow-x transition-opacity motion-reduce:animate-none',
                    slice.colorClass,
                    dimmed(index) && 'opacity-40',
                  )}
                  style={{ width: `${slice.share * 100}%`, animationDelay: `${index * 80}ms` }}
                />
              ))}
            </div>
            {active && (
              <div
                aria-hidden="true"
                data-testid="asset-tooltip"
                style={{ left: `${activeCenter * 100}%` }}
                className="pointer-events-none absolute bottom-full z-10 mb-2 flex -translate-x-1/2 animate-fade-in flex-col gap-0.5 border border-line bg-paper px-3 py-2 whitespace-nowrap motion-reduce:animate-none"
              >
                <span className="font-mono text-xs text-muted">{active.name}</span>
                <span className="type-data">
                  <Money cents={active.cents} className="font-medium" /> ·{' '}
                  {formatShare(active.share)}
                </span>
              </div>
            )}
          </div>

          <ul className="flex flex-col gap-2.5" onPointerLeave={() => setActiveIndex(null)}>
            {slices.map((slice, index) => (
              <li
                key={slice.name}
                onPointerEnter={() => setActiveIndex(index)}
                className="flex items-center gap-2.5"
              >
                {/* Só a amostra esmaece: texto a 40% ficaria abaixo de 4,5:1 */}
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-2.5 flex-none transition-opacity',
                    slice.colorClass,
                    dimmed(index) && 'opacity-40',
                  )}
                />
                <span className="type-body min-w-0 flex-1 truncate">{slice.name}</span>
                <span className="type-data">{formatShare(slice.share)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
