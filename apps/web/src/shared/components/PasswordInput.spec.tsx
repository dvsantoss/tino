// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { PasswordInput } from '@/shared/components/PasswordInput';

describe('PasswordInput', () => {
  it('começa oculta e alterna entre mostrar e ocultar pelo botão', async () => {
    const user = userEvent.setup();
    render(<PasswordInput label="Senha" />);
    const input = screen.getByLabelText('Senha');

    expect(input).toHaveProperty('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(input).toHaveProperty('type', 'text');

    await user.click(screen.getByRole('button', { name: 'Ocultar senha' }));
    expect(input).toHaveProperty('type', 'password');
  });

  it('liga a dica ao campo e troca pela mensagem de erro quando há erro', () => {
    const { rerender } = render(<PasswordInput label="Senha" hint="De 8 a 64 caracteres." />);
    const input = screen.getByLabelText('Senha');

    expect(input.getAttribute('aria-invalid')).toBeNull();
    expect(document.getElementById(input.getAttribute('aria-describedby')!)?.textContent).toBe(
      'De 8 a 64 caracteres.',
    );

    rerender(<PasswordInput label="Senha" hint="De 8 a 64 caracteres." error="Informe a senha." />);

    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(input.getAttribute('aria-describedby')!)?.textContent).toBe(
      'Informe a senha.',
    );
    expect(screen.queryByText('De 8 a 64 caracteres.')).toBeNull();
  });

  it('não envia o formulário ao alternar a visibilidade', async () => {
    const user = userEvent.setup();
    let submitted = false;
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submitted = true;
        }}
      >
        <PasswordInput label="Senha" />
      </form>,
    );

    await user.click(screen.getByRole('button', { name: 'Mostrar senha' }));

    expect(submitted).toBe(false);
  });
});
