'use client';

import { formatBRL } from '@repo/shared';

import { useCompoundInterestTicker } from '@/domains/auth/hooks/useCompoundInterestTicker';
import {
  balanceAt,
  chartPaths,
  MONTHLY_DEPOSIT,
  MONTHLY_RATE_LABEL,
  MONTHS,
  odometerChars,
  savedAt,
} from '@/domains/auth/utils/compound-interest';
import { cn } from '@/shared/utils/cn';

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

const monthlyDeposit = formatBRL(MONTHLY_DEPOSIT, { withCents: false });

const ASSUMPTIONS = [
  { label: 'Aporte mensal', value: monthlyDeposit },
  { label: 'Rendimento', value: MONTHLY_RATE_LABEL },
  { label: 'Prazo', value: `${MONTHS / 12} anos` },
];

function Odometer({ cents, label }: { cents: number; label: string }) {
  let digitIndex = 0;

  return (
    <div
      role="img"
      aria-label={label}
      className="type-figure flex items-start text-[clamp(52px,6vw,96px)] leading-none"
    >
      <span className="mt-[0.12em] mr-[0.25em] text-[0.32em] text-muted">R$</span>
      {odometerChars(cents).map((item, index) => {
        const color = item.isLeadingZero ? 'text-mist' : 'text-ink';

        if (!item.isDigit) {
          return (
            <span key={index} aria-hidden="true" className={color}>
              {item.char}
            </span>
          );
        }

        // Cada dígito é uma fita de 0 a 9; a fita sobe até o dígito atual
        const delay = `${(digitIndex++ * 0.02).toFixed(2)}s`;
        return (
          <span
            key={index}
            aria-hidden="true"
            className={cn('inline-block h-[1em] overflow-hidden align-top', color)}
          >
            <span
              className="flex flex-col transition-transform duration-500 ease-out motion-reduce:transition-none"
              style={{ transform: `translateY(-${item.char}em)`, transitionDelay: delay }}
            >
              {DIGITS.map((digit) => (
                <span key={digit} className="block h-[1em] leading-[1em]">
                  {digit}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </div>
  );
}

// Painel "Juros compostos em ação" das telas de entrada (LoginOdometro.dc.html)
export function CompoundInterestShowcase() {
  const month = useCompoundInterestTicker();
  const balance = balanceAt(month);
  const saved = savedAt(month);
  const paths = chartPaths(month);

  return (
    <div className="flex h-full flex-col justify-between gap-9">
      <span className="type-label">tino · o tempo trabalhando a seu favor</span>

      <div className="flex flex-col gap-4.5">
        <span className="type-label text-[13px] text-ink">Juros compostos em ação</span>
        <Odometer
          cents={balance}
          label={`Simulação: ${monthlyDeposit} por mês a ${MONTHLY_RATE_LABEL}. Mês ${month}, total ${formatBRL(balance)}`}
        />
        <div className="relative h-20 max-w-[640px]">
          <svg
            aria-hidden="true"
            width="100%"
            height="90"
            viewBox="0 0 600 90"
            preserveAspectRatio="none"
            className="block"
          >
            <path
              d="M0 89H600"
              className="stroke-line"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={paths.saved}
              fill="none"
              className="stroke-hatch"
              strokeWidth="1.4"
              strokeDasharray="4 4"
              vectorEffect="non-scaling-stroke"
            />
            <path d={paths.area} className="fill-ink" fillOpacity="0.06" />
            <path
              d={paths.balance}
              fill="none"
              className="stroke-ink"
              strokeWidth="2.2"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>
        <div className="type-data flex flex-wrap gap-x-7 gap-y-2 text-prose">
          <span>
            ANO {Math.floor(month / 12)} · MÊS {month}
          </span>
          <span>
            VOCÊ GUARDOU <span className="text-ink">{formatBRL(saved)}</span>
          </span>
          <span>
            OS JUROS RENDERAM{' '}
            <span className="text-positive">{formatBRL(balance - saved, { sign: 'always' })}</span>
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <dl className="grid grid-cols-3 border-t border-line">
          {ASSUMPTIONS.map((item, index) => (
            <div
              key={item.label}
              className={cn(
                'flex flex-col gap-1 pt-4',
                index === 0 ? 'pr-4' : 'border-l border-line pl-4',
              )}
            >
              <dt className="type-label">{item.label}</dt>
              <dd className="font-mono text-[15px] text-ink">{item.value}</dd>
            </div>
          ))}
        </dl>
        <span className="type-note text-muted">
          Simulação ilustrativa, sem impostos e taxas. Não é recomendação de investimento.
        </span>
      </div>
    </div>
  );
}
