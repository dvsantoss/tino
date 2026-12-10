// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { UserMenu } from '@/shared/components/layout/UserMenu';

const USER = { name: 'davi', email: 'davi@tino.local' };

function renderMenu(isSigningOut = false) {
  const onSignOut = vi.fn();
  render(<UserMenu user={USER} onSignOut={onSignOut} isSigningOut={isSigningOut} />);
  return { onSignOut, user: userEvent.setup() };
}

describe('UserMenu', () => {
  it('abre o painel pelo avatar, com nome acessível e a inicial', () => {
    renderMenu();

    const trigger = screen.getByRole('button', { name: 'Conta: davi' });
    const panel = document.getElementById(trigger.getAttribute('popovertarget') ?? '');
    expect(trigger.textContent).toBe('D');
    expect(panel?.getAttribute('popover')).toBe('auto');
  });

  it('mostra nome, e-mail e o "Sair" no painel', () => {
    renderMenu();

    expect(screen.getByText('davi', { selector: 'span.truncate' })).toBeTruthy();
    expect(screen.getByText('davi@tino.local')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sair', hidden: true })).toBeTruthy();
  });

  it('chama o sair pelo clique', async () => {
    const { onSignOut, user } = renderMenu();

    await user.click(screen.getByRole('button', { name: 'Sair', hidden: true }));

    expect(onSignOut).toHaveBeenCalledOnce();
  });

  it('mostra "Saindo…" desabilitado enquanto sai', () => {
    renderMenu(true);

    expect(screen.getByRole('button', { name: 'Saindo…', hidden: true })).toHaveProperty(
      'disabled',
      true,
    );
  });
});
