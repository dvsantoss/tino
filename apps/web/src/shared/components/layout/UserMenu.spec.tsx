// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { UserMenu } from '@/shared/components/layout/UserMenu';

const USER = { name: 'ana', email: 'ana@exemplo.com' };

function renderMenu(isSigningOut = false) {
  const onSignOut = vi.fn();
  render(<UserMenu user={USER} onSignOut={onSignOut} isSigningOut={isSigningOut} />);
  return { onSignOut, user: userEvent.setup() };
}

describe('UserMenu', () => {
  it('abre o painel pelo avatar, com nome acessível e a inicial', () => {
    renderMenu();

    const trigger = screen.getByRole('button', { name: 'Conta: ana' });
    const panel = document.getElementById(trigger.getAttribute('popovertarget') ?? '');
    expect(trigger.textContent).toBe('A');
    expect(panel?.getAttribute('popover')).toBe('auto');
  });

  it('mostra nome, e-mail e o "Sair" no painel', () => {
    renderMenu();

    expect(screen.getByText('ana', { selector: 'span.truncate' })).toBeTruthy();
    expect(screen.getByText('ana@exemplo.com')).toBeTruthy();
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
