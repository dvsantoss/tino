import { useId } from 'react';

import { COLOR_OPTIONS } from '@/domains/categories/utils/color-names';

type ColorPickerProps = {
  value: string;
  error?: string;
  onChange: (color: string) => void;
};

// Radios nativos escondidos: o navegador já entrega as setas e a seleção única
export function ColorPicker({ value, error, onChange }: ColorPickerProps) {
  const name = useId();
  const errorId = `${name}-error`;

  return (
    <fieldset
      aria-describedby={error ? errorId : undefined}
      className="m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0"
    >
      <legend className="type-label mb-1.5 p-0">Cor</legend>
      <div className="flex flex-wrap gap-2.5">
        {COLOR_OPTIONS.map((option) => (
          <label key={option.value} className="relative">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span className="sr-only">{option.name}</span>
            <span
              aria-hidden="true"
              className="block size-8 cursor-pointer outline-ink peer-checked:outline-2 peer-checked:outline-offset-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2"
              style={{ backgroundColor: option.value }}
            />
          </label>
        ))}
      </div>
      {error && (
        <span id={errorId} className="type-note text-alert">
          {error}
        </span>
      )}
    </fieldset>
  );
}
