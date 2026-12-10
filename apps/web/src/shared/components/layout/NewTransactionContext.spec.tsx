// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import {
  NewTransactionProvider,
  useNewTransaction,
} from '@/shared/components/layout/NewTransactionContext';
import { TabBar } from '@/shared/components/layout/TabBar';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

function Probe() {
  const { isOpen, close } = useNewTransaction();
  return (
    <button type="button" onClick={close}>
      {isOpen ? 'aberto' : 'fechado'}
    </button>
  );
}

describe('NewTransactionContext', () => {
  it('abre pelo + da tab bar e fecha pelo close', async () => {
    const user = userEvent.setup();
    render(
      <NewTransactionProvider>
        <TabBar onSignOut={() => {}} isSigningOut={false} />
        <Probe />
      </NewTransactionProvider>,
    );

    expect(screen.getByRole('button', { name: 'fechado' })).toBeDefined();
    await user.click(screen.getByRole('button', { name: 'Nova transação' }));
    await user.click(screen.getByRole('button', { name: 'aberto' }));
    expect(screen.getByRole('button', { name: 'fechado' })).toBeDefined();
  });

  it('avisa quando usado fora do provider', () => {
    // O React loga o erro de render; aqui ele é o esperado
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Probe />)).toThrow('NewTransactionProvider');
    consoleError.mockRestore();
  });
});
