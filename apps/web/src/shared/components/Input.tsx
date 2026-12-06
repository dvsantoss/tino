import type { InputHTMLAttributes } from 'react';

import { controlA11yProps, controlClassName, Field, useFieldIds } from '@/shared/components/Field';

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
};

export function Input({ id, label, error, className, ...props }: InputProps) {
  const { fieldId, errorId } = useFieldIds(id);

  return (
    <Field fieldId={fieldId} errorId={errorId} label={label} error={error}>
      <input
        id={fieldId}
        className={controlClassName(error, className)}
        {...controlA11yProps(error, errorId)}
        {...props}
      />
    </Field>
  );
}
