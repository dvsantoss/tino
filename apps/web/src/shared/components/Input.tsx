import type { InputHTMLAttributes } from 'react';

import {
  controlA11yProps,
  controlClassName,
  Field,
  useFieldIds,
  type FieldSize,
} from '@/shared/components/Field';

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
  fieldSize?: FieldSize;
};

export function Input({ id, label, error, hint, fieldSize, className, ...props }: InputProps) {
  const { fieldId, errorId, hintId } = useFieldIds(id);

  return (
    <Field
      fieldId={fieldId}
      errorId={errorId}
      hintId={hintId}
      label={label}
      error={error}
      hint={hint}
    >
      <input
        id={fieldId}
        className={controlClassName(error, className, fieldSize)}
        {...controlA11yProps(error, errorId, hint, hintId)}
        {...props}
      />
    </Field>
  );
}
