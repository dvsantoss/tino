import type { RowStatus } from '@/domains/imports/utils/import-review';
import { cn } from '@/shared/utils/cn';

export const STATUS_LABELS: Record<RowStatus, string> = {
  valid: 'VÁLIDA',
  warning: 'AVISO',
  error: 'ERRO',
  duplicate: 'POSSÍVEL DUPLICADA',
};

// Cor do selo e do motivo; a duplicada é tracejada
export const STATUS_TEXT: Record<RowStatus, string> = {
  valid: 'text-muted',
  warning: 'text-caution',
  error: 'text-alert',
  duplicate: 'text-muted',
};

const BORDER: Record<RowStatus, string> = {
  valid: 'border-solid border-muted',
  warning: 'border-solid border-caution',
  error: 'border-solid border-alert',
  duplicate: 'border-dashed border-muted',
};

// Fundo da linha: erro e aviso tingidos, duplicada em Superfície
export const STATUS_ROW_BG: Record<RowStatus, string | undefined> = {
  valid: undefined,
  warning: 'bg-caution/5',
  error: 'bg-alert/5',
  duplicate: 'bg-surface',
};

export function RowStatusBadge({ status }: { status: RowStatus }) {
  return (
    <span
      className={cn(
        'self-start border px-1.5 py-0.5 font-mono text-[10px] tracking-[0.1em] whitespace-nowrap',
        BORDER[status],
        STATUS_TEXT[status],
      )}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
