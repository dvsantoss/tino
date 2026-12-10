import type { SelectHTMLAttributes } from 'react';

import { controlA11yProps, controlClassName, Field, useFieldIds } from '@/shared/components/Field';

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  error?: string;
};

export function Select({ id, label, error, className, children, ...props }: SelectProps) {
  const { fieldId, errorId, hintId } = useFieldIds(id);

  return (
    <Field fieldId={fieldId} errorId={errorId} hintId={hintId} label={label} error={error}>
      <select
        id={fieldId}
        className={controlClassName(error, className)}
        {...controlA11yProps(error, errorId)}
        {...props}
      >
        {children}
      </select>
    </Field>
  );
}
