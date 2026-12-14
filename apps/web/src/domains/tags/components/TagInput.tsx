'use client';

import {
  formatTag,
  MAX_TAGS_PER_TRANSACTION,
  normalizeTagName,
  TAG_MESSAGES,
  tagKey,
} from '@repo/shared';
import { useId, useState, type KeyboardEvent, type Ref } from 'react';

import type { TagRef } from '@/domains/tags/services/tags';
import { existingSpelling, tagOptions, type TagOption } from '@/domains/tags/utils/tag-options';
import { Label } from '@/shared/components/Label';
import { cn } from '@/shared/utils/cn';

type TagInputProps = {
  // Nomes, sem o #
  value: string[];
  onChange: (value: string[]) => void;
  // As tags do usuário, das mais usadas para as menos
  tags: Pick<TagRef, 'name'>[];
  label?: string;
  id?: string;
  error?: string;
  inputRef?: Ref<HTMLInputElement>;
};

// Combobox da WAI-ARIA: o foco fica no campo, e a opção ativa vai em aria-activedescendant
export function TagInput({ value, onChange, tags, label, id, error, inputRef }: TagInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const listId = `${inputId}-options`;
  const errorId = `${inputId}-error`;
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [ownError, setOwnError] = useState('');

  const options = open ? tagOptions(text, tags, value) : [];
  const active = options[activeIndex];
  const shownError = ownError || error;

  function reset() {
    setText('');
    setActiveIndex(-1);
  }

  function add(input: string): boolean {
    const name = normalizeTagName(input);
    if (name === null) {
      setOwnError(TAG_MESSAGES.nameInvalid);
      return false;
    }
    setOwnError('');
    if (!value.some((chosen) => tagKey(chosen) === tagKey(name))) {
      if (value.length >= MAX_TAGS_PER_TRANSACTION) {
        setOwnError(TAG_MESSAGES.tooMany);
        return false;
      }
      onChange([...value, existingSpelling(name, tags)]);
    }
    reset();
    return true;
  }

  function choose(option: TagOption) {
    add(option.name);
  }

  function remove(name: string) {
    setOwnError('');
    onChange(value.filter((chosen) => chosen !== name));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        setOpen(true);
        const count = tagOptions(text, tags, value).length;
        if (count === 0) return;
        const step = event.key === 'ArrowDown' ? 1 : -1;
        setActiveIndex((index) => (index + step + count) % count);
        return;
      }
      case 'Enter':
      case ',':
        // Enter com o campo vazio segue para o formulário (salvar)
        if (event.key === 'Enter' && !text.trim() && !active) return;
        event.preventDefault();
        if (active) choose(active);
        else if (text.trim()) add(text);
        return;
      case 'Backspace':
        if (text === '' && value.length > 0) remove(value.at(-1)!);
        return;
      case 'Escape':
        // Fecha só a lista, sem fechar o modal em volta
        if (open && options.length > 0) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
        }
        return;
    }
  }

  return (
    <div className="relative flex flex-col gap-1.5">
      {label && <Label htmlFor={inputId}>{label}</Label>}
      <div
        className={cn(
          'flex min-h-10.5 flex-wrap items-center gap-1.5 border bg-paper px-2 py-1.5',
          'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink',
          shownError ? 'border-alert' : 'border-line',
        )}
      >
        {value.length > 0 && (
          <ul aria-label="Tags escolhidas" className="contents">
            {value.map((name) => (
              <li
                key={name}
                className="inline-flex items-center gap-1 border border-line py-0.5 pr-1 pl-2.5 text-[13px]"
              >
                {formatTag(name)}
                <button
                  type="button"
                  aria-label={`Remover ${formatTag(name)}`}
                  onClick={() => remove(name)}
                  className="focus-ring px-1 text-muted hover:text-ink"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={options.length > 0}
          aria-controls={listId}
          aria-activedescendant={active ? `${listId}-${activeIndex}` : undefined}
          aria-invalid={shownError ? true : undefined}
          aria-describedby={shownError ? errorId : undefined}
          value={text}
          placeholder={value.length === 0 ? '#viagem-recife' : undefined}
          onChange={(event) => {
            setText(event.target.value);
            setOwnError('');
            setOpen(true);
            setActiveIndex(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            setOpen(false);
            // O que ficou digitado não se perde ao sair do campo
            if (text.trim()) add(text);
          }}
          onKeyDown={handleKeyDown}
          className="h-7 min-w-24 flex-1 bg-transparent px-1 text-ink outline-none placeholder:text-muted"
        />
      </div>
      <ul
        id={listId}
        role="listbox"
        aria-label="Sugestões de tags"
        hidden={options.length === 0}
        className="absolute top-full right-0 left-0 z-10 mt-1 max-h-60 overflow-y-auto border border-line bg-paper"
      >
        {options.map((option, index) => (
          <li
            key={`${option.kind}-${option.name}`}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === activeIndex}
            // mousedown sem perder o foco do campo: o blur não fecha a lista antes do clique
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => choose(option)}
            className={cn(
              'cursor-pointer px-3 py-2 text-[13px] hover:bg-surface',
              index === activeIndex && 'bg-surface-active hover:bg-surface-active',
            )}
          >
            {option.kind === 'create' ? `Criar ${formatTag(option.name)}` : formatTag(option.name)}
          </li>
        ))}
      </ul>
      {shownError && (
        <span id={errorId} className="type-note text-alert">
          {shownError}
        </span>
      )}
    </div>
  );
}
