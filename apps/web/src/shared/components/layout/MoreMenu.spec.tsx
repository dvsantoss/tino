// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { MoreMenu } from '@/shared/components/layout/MoreMenu';

describe('MoreMenu', () => {
  it('chama o sair pelo botão "Sair" do painel', async () => {
    const onSignOut = vi.fn();
    render(<MoreMenu activeSection={null} onSignOut={onSignOut} isSigningOut={false} />);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Sair', hidden: true }));

    expect(onSignOut).toHaveBeenCalledOnce();
  });

  it('mostra "Saindo…" desabilitado enquanto sai', () => {
    render(<MoreMenu activeSection={null} onSignOut={() => {}} isSigningOut />);

    expect(screen.getByRole('button', { name: 'Saindo…', hidden: true })).toHaveProperty(
      'disabled',
      true,
    );
  });
});
