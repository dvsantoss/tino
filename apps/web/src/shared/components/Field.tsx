import { useId, type ReactNode } from 'react';

import { Label } from '@/shared/components/Label';
import { cn } from '@/shared/utils/cn';

export type FieldSize = 'md' | 'lg';

// Casca comum de Input e Select: rótulo, campo, dica e mensagem de erro ligados por id
type FieldProps = {
  fieldId: string;
  errorId: string;
  hintId: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
};

export function Field({ fieldId, errorId, hintId, label, error, hint, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={fieldId}>{label}</Label>
      {children}
      {error ? (
        <span id={errorId} className="type-note text-alert">
          {error}
        </span>
      ) : (
        hint && (
          <span id={hintId} className="type-note text-muted">
            {hint}
          </span>
        )
      )}
    </div>
  );
}

export function useFieldIds(id?: string) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  return { fieldId, errorId: `${fieldId}-error`, hintId: `${fieldId}-hint` };
}

// lg: os campos de 46px das telas de entrada (cadastro e login)
const FIELD_SIZE_CLASSES: Record<FieldSize, string> = {
  md: 'h-10.5 px-3',
  lg: 'h-11.5 px-3.5',
};

export function controlClassName(
  error: string | undefined,
  className?: string,
  fieldSize: FieldSize = 'md',
): string {
  return cn(
    'focus-ring w-full border bg-paper text-ink placeholder:text-muted',
    FIELD_SIZE_CLASSES[fieldSize],
    'disabled:cursor-not-allowed disabled:text-muted',
    error ? 'border-alert' : 'border-line',
    className,
  );
}

export function controlA11yProps(
  error: string | undefined,
  errorId: string,
  hint?: string,
  hintId?: string,
) {
  if (error) return { 'aria-invalid': true, 'aria-describedby': errorId };
  return hint && hintId ? { 'aria-describedby': hintId } : {};
}
