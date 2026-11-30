'use client';

import { useState } from 'react';

import { Tabs } from '@/shared/components/Tabs';

const ITEMS = [
  { id: 'expense', label: 'Despesas · 7' },
  { id: 'income', label: 'Receitas · 2' },
];

export function TabsDemo() {
  const [value, setValue] = useState('expense');

  return (
    <Tabs
      idPrefix="showcase"
      label="Tipo de categoria"
      items={ITEMS}
      value={value}
      onChange={setValue}
      className="max-w-[600px] px-0 md:px-0"
    />
  );
}
