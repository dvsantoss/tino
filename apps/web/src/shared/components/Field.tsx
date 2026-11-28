import { useId, type ReactNode } from 'react';

import { Label } from '@/shared/components/Label';
import { cn } from '@/shared/utils/cn';

// Casca comum de Input e Select: rótulo, campo e mensagem de erro ligados por id
type FieldProps = {
  fieldId: string;
  errorId: string;
  label: string;
  error?: string;
  children: ReactNode;
};

export function Field({ fieldId, errorId, label, error, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={fieldId}>{label}</Label>
      {children}
      {error && (
        <span id={errorId} className="type-note text-alert">
          {error}
        </span>
      )}
    </div>
  );
}

export function useFieldIds(id?: string) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  return { fieldId, errorId: `${fieldId}-error` };
}

export function controlClassName(error: string | undefined, className?: string): string {
  return cn(
    'focus-ring h-10.5 w-full border bg-paper px-3 text-ink placeholder:text-muted',
    'disabled:cursor-not-allowed disabled:text-muted',
    error ? 'border-alert' : 'border-line',
    className,
  );
}

export function controlA11yProps(error: string | undefined, errorId: string) {
  return error ? { 'aria-invalid': true, 'aria-describedby': errorId } : {};
}
