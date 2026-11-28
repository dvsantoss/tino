// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { Dialog } from '@/shared/components/Dialog';

function renderDialog(open: boolean, onClose = vi.fn()) {
  const view = render(
    <Dialog open={open} onClose={onClose} labelledBy="dialog-title">
      <h2 id="dialog-title">Nova conta</h2>
    </Dialog>,
  );
  return { ...view, onClose };
}

describe('Dialog', () => {
  it('abre como modal com o nome vindo do título', () => {
    renderDialog(true);

    expect(screen.getByRole('dialog', { name: 'Nova conta' })).toHaveProperty('open', true);
  });

  it('fecha quando open vira false e avisa quem abriu', () => {
    const { rerender, onClose } = renderDialog(true);

    rerender(
      <Dialog open={false} onClose={onClose} labelledBy="dialog-title">
        <h2 id="dialog-title">Nova conta</h2>
      </Dialog>,
    );

    expect(screen.getByRole('dialog', { hidden: true })).toHaveProperty('open', false);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('chama onClose quando o navegador fecha o diálogo (Esc)', () => {
    const { onClose } = renderDialog(true);

    // O Esc do navegador termina no evento close; o jsdom não simula a tecla
    fireEvent(screen.getByRole('dialog'), new Event('close'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('fica fechado enquanto open é false', () => {
    renderDialog(false);

    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
