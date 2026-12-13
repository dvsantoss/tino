// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useActiveItem } from '@/domains/categories/hooks/useActiveItem';

function Items() {
  const { activeIndex, containerRef, itemProps } = useActiveItem<HTMLUListElement>();
  return (
    <div>
      <ul ref={containerRef}>
        {['A', 'B'].map((name, index) => (
          <li key={name} {...itemProps(index)}>
            {name}
          </li>
        ))}
      </ul>
      <p data-testid="active">{activeIndex ?? 'nenhum'}</p>
      <button type="button">Fora</button>
    </div>
  );
}

const active = () => screen.getByTestId('active').textContent;

describe('useActiveItem', () => {
  it('abre com o mouse e fecha ao sair', () => {
    render(<Items />);

    fireEvent.pointerEnter(screen.getByText('B'), { pointerType: 'mouse' });
    expect(active()).toBe('1');

    fireEvent.pointerLeave(screen.getByText('B'), { pointerType: 'mouse' });
    expect(active()).toBe('nenhum');
  });

  it('no toque, ignora o pointerleave e fecha com um toque fora', () => {
    render(<Items />);

    fireEvent.pointerDown(screen.getByText('A'), { pointerType: 'touch' });
    fireEvent.pointerLeave(screen.getByText('A'), { pointerType: 'touch' });
    expect(active()).toBe('0');

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Fora' }), { pointerType: 'touch' });
    expect(active()).toBe('nenhum');
  });

  it('troca de item ao tocar em outro', () => {
    render(<Items />);

    fireEvent.pointerDown(screen.getByText('A'), { pointerType: 'touch' });
    fireEvent.pointerDown(screen.getByText('B'), { pointerType: 'touch' });
    expect(active()).toBe('1');
  });
});
