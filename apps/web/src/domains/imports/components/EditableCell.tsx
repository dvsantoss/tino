'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

import { cn } from '@/shared/utils/cn';

type EditableCellProps = {
  value: string;
  // "Data da linha 12": nome do campo para o leitor de tela
  label: string;
  onCommit: (value: string) => void;
  placeholder?: string;
  className?: string;
  inputMode?: 'text' | 'decimal';
};

// Texto até o clique (ou Enter); então vira campo, que confirma com Enter ou ao sair e cancela com Esc
export function EditableCell({
  value,
  label,
  onCommit,
  placeholder = '—',
  className,
  inputMode = 'text',
}: EditableCellProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
    else if (returnFocus.current) {
      returnFocus.current = false;
      buttonRef.current?.focus();
    }
  }, [editing]);

  function finish(save: boolean, refocus: boolean) {
    if (save && draft !== value) onCommit(draft);
    returnFocus.current = refocus;
    setEditing(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      finish(true, true);
    } else if (event.key === 'Escape') {
      // Esc cancela a célula, não fecha o modal
      event.preventDefault();
      event.stopPropagation();
      finish(false, true);
    }
  }

  const base = 'h-8.5 w-full border-b border-dashed border-mist px-2 text-[13px]';

  if (editing) {
    return (
      <input
        ref={inputRef}
        type="text"
        inputMode={inputMode}
        aria-label={label}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => finish(true, false)}
        onKeyDown={handleKeyDown}
        className={cn(base, 'focus-ring border border-ink bg-paper', className)}
      />
    );
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={`${label}: ${value || 'vazio'}`}
      onClick={() => {
        setDraft(value);
        setEditing(true);
      }}
      className={cn(base, 'focus-ring truncate text-left', !value && 'text-muted', className)}
    >
      {value || placeholder}
    </button>
  );
}
