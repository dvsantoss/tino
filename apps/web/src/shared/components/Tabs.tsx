'use client';

import { useRef, type KeyboardEvent, type ReactNode } from 'react';

import { cn } from '@/shared/utils/cn';

export type TabItem = { id: string; label: ReactNode };

export type TabsProps = {
  // Prefixo dos ids das abas, para o painel apontar com aria-labelledby (`getTabId`)
  idPrefix: string;
  label: string;
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  className?: string;
};

export function getTabId(idPrefix: string, itemId: string): string {
  return `${idPrefix}-tab-${itemId}`;
}

// Abas com ativação automática: setas, Home e End movem a seleção e o foco
export function Tabs({ idPrefix, label, items, value, onChange, className }: TabsProps) {
  const refs = useRef(new Map<string, HTMLButtonElement>());

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = items.length - 1;
    const target = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;

    event.preventDefault();
    const next = items[target]!;
    onChange(next.id);
    refs.current.get(next.id)?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn('flex gap-6 border-b border-line px-5 md:px-8', className)}
    >
      {items.map((item, index) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            ref={(node) => {
              if (node) refs.current.set(item.id, node);
              else refs.current.delete(item.id);
            }}
            id={getTabId(idPrefix, item.id)}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              'focus-ring h-12 border-b-2 whitespace-nowrap',
              selected ? 'border-ink text-ink' : 'border-transparent text-muted',
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
