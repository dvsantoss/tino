// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import { Tabs, getTabId } from '@/shared/components/Tabs';

const ITEMS = [
  { id: 'expense', label: 'Despesas · 7' },
  { id: 'income', label: 'Receitas · 2' },
  { id: 'other', label: 'Outras' },
];

function Harness() {
  const [value, setValue] = useState('expense');
  return <Tabs idPrefix="t" label="Tipo" items={ITEMS} value={value} onChange={setValue} />;
}

describe('Tabs', () => {
  it('marca só a aba selecionada e deixa só ela na ordem do Tab', () => {
    render(<Harness />);

    expect(screen.getByRole('tablist', { name: 'Tipo' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Despesas · 7' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    expect(screen.getByRole('tab', { name: 'Receitas · 2' }).getAttribute('aria-selected')).toBe(
      'false',
    );
    expect(screen.getByRole('tab', { name: 'Receitas · 2' }).tabIndex).toBe(-1);
  });

  it('troca de aba ao clicar', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole('tab', { name: 'Receitas · 2' }));

    expect(screen.getByRole('tab', { name: 'Receitas · 2' }).getAttribute('aria-selected')).toBe(
      'true',
    );
  });

  it('move a seleção e o foco com as setas, dando a volta nas pontas', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    screen.getByRole('tab', { name: 'Despesas · 7' }).focus();

    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Receitas · 2' }));

    await user.keyboard('{End}');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Outras' }));

    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Despesas · 7' }));

    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Outras' }).getAttribute('aria-selected')).toBe('true');
  });

  it('dá a cada aba um id para o painel apontar', () => {
    render(<Harness />);

    expect(screen.getByRole('tab', { name: 'Outras' }).id).toBe(getTabId('t', 'other'));
  });
});
