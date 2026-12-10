'use client';

import { useState } from 'react';

import { controlA11yProps, controlClassName, Field, useFieldIds } from '@/shared/components/Field';
import type { InputProps } from '@/shared/components/Input';

export type PasswordInputProps = Omit<InputProps, 'type'>;

const eyeIcon = (
  <svg
    aria-hidden="true"
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

export function PasswordInput({
  id,
  label,
  error,
  hint,
  fieldSize,
  className,
  ...props
}: PasswordInputProps) {
  const { fieldId, errorId, hintId } = useFieldIds(id);
  const [visible, setVisible] = useState(false);

  return (
    <Field
      fieldId={fieldId}
      errorId={errorId}
      hintId={hintId}
      label={label}
      error={error}
      hint={hint}
    >
      <div className="relative">
        <input
          id={fieldId}
          type={visible ? 'text' : 'password'}
          className={controlClassName(error, `pr-13 ${className ?? ''}`, fieldSize)}
          {...controlA11yProps(error, errorId, hint, hintId)}
          {...props}
        />
        <button
          type="button"
          aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
          onClick={() => setVisible((current) => !current)}
          className="focus-ring absolute inset-y-px right-px flex w-11 items-center justify-center text-muted hover:text-ink"
        >
          {eyeIcon}
        </button>
      </div>
    </Field>
  );
}
