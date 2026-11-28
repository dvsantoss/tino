import { formatBRL, type SignDisplay } from '@repo/shared';

import { cn } from '@/shared/utils/cn';

export type MoneyTone = 'neutral' | 'positive' | 'alert';

export type MoneyProps = {
  cents: number;
  sign?: SignDisplay;
  tone?: MoneyTone;
  withCents?: boolean;
  withSymbol?: boolean;
  className?: string;
};

// O tom é escolha de quem usa: o design não pinta todo negativo de Alerta
const TONE_CLASSES: Record<MoneyTone, string | undefined> = {
  neutral: undefined,
  positive: 'text-positive',
  alert: 'text-alert',
};

export function Money({
  cents,
  sign,
  tone = 'neutral',
  withCents,
  withSymbol,
  className,
}: MoneyProps) {
  return (
    <span className={cn('tabular-nums', TONE_CLASSES[tone], className)}>
      {formatBRL(cents, { sign, withCents, withSymbol })}
    </span>
  );
}
