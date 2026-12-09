'use client';

import { TRANSACTION_SEARCH_MAX_LENGTH } from '@repo/shared';
import { useEffect, useEffectEvent, useState } from 'react';

import { SearchIcon } from '@/shared/components/icons';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';
import { cn } from '@/shared/utils/cn';

export const SEARCH_DELAY_MS = 300;

type SearchFieldProps = {
  // A busca da URL
  search: string;
  isDesktop: boolean;
  onSearch: (search: string) => void;
};

export function SearchField({ search, isDesktop, onSearch }: SearchFieldProps) {
  const [text, setText] = useState(search);
  const debounced = useDebouncedValue(text, SEARCH_DELAY_MS);
  const [syncedSearch, setSyncedSearch] = useState(search);

  // A URL mudou por fora (voltar, "Limpar filtros"): o campo acompanha
  if (search !== syncedSearch) {
    setSyncedSearch(search);
    if (search !== debounced.trim()) setText(search);
  }

  const sendSearch = useEffectEvent((value: string) => {
    if (value !== search) onSearch(value);
  });

  // Só depois da pausa na digitação
  useEffect(() => {
    sendSearch(debounced.trim());
  }, [debounced]);

  return (
    <label
      className={cn(
        'flex items-center gap-2.5 border border-line px-3',
        // O contorno de foco fica na caixa inteira, como nos outros campos
        'has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ink',
        isDesktop ? 'h-9 flex-[1_1_260px]' : 'h-11',
      )}
    >
      <span className="text-muted">
        <SearchIcon size={isDesktop ? 15 : 16} strokeWidth={1.8} />
      </span>
      <span className="sr-only">Buscar transações</span>
      <input
        type="search"
        value={text}
        maxLength={TRANSACTION_SEARCH_MAX_LENGTH}
        placeholder={isDesktop ? 'Buscar descrição, valor ou categoria' : 'Buscar'}
        onChange={(event) => setText(event.target.value)}
        className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-muted"
      />
    </label>
  );
}
