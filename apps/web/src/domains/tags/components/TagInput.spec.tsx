// @vitest-environment jsdom
import { TAG_MESSAGES } from '@repo/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { TagInput } from '@/domains/tags/components/TagInput';

const TAGS = [{ name: 'Viagem-Recife' }, { name: 'namorada' }, { name: 'trabalho' }];

function Harness({
  initial = [],
  onChange,
}: {
  initial?: string[];
  onChange?: (v: string[]) => void;
}) {
  const [value, setValue] = useState(initial);
  return (
    <TagInput
      label="Tags"
      value={value}
      tags={TAGS}
      onChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
    />
  );
}

function chosen(): string[] {
  const list = screen.queryByRole('list', { name: 'Tags escolhidas' });
  return list
    ? [...list.querySelectorAll('li')].map((item) => item.firstChild?.textContent ?? '')
    : [];
}

describe('TagInput', () => {
  it('é um combobox ligado à lista de sugestões', async () => {
    render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'Tags' });

    expect(input.getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(input);

    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(input.getAttribute('aria-controls')).toBe(screen.getByRole('listbox').id);
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      '#Viagem-Recife',
      '#namorada',
      '#trabalho',
    ]);
  });

  it('filtra sem acento e escolhe com setas e Enter, usando a grafia guardada', async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    const input = screen.getByRole('combobox', { name: 'Tags' });

    await userEvent.type(input, 'viágem');
    await userEvent.keyboard('{ArrowDown}');
    expect(input.getAttribute('aria-activedescendant')).toBe(screen.getAllByRole('option')[0]!.id);
    await userEvent.keyboard('{Enter}');

    expect(onChange).toHaveBeenLastCalledWith(['Viagem-Recife']);
    expect((input as HTMLInputElement).value).toBe('');
  });

  it('escolhe com o mouse', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('combobox', { name: 'Tags' }));
    await userEvent.click(screen.getByRole('option', { name: '#namorada' }));

    expect(chosen()).toEqual(['#namorada']);
  });

  it('cria uma tag nova com Enter ou vírgula', async () => {
    render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'Tags' });

    await userEvent.type(input, 'casa nova');
    expect(screen.getByRole('option', { name: 'Criar #casa-nova' })).toBeTruthy();
    await userEvent.keyboard('{Enter}');
    await userEvent.type(input, 'mercado,');

    expect(chosen()).toEqual(['#casa-nova', '#mercado']);
  });

  it('não repete uma tag já escolhida com outra grafia', async () => {
    render(<Harness initial={['namorada']} />);
    await userEvent.type(screen.getByRole('combobox', { name: 'Tags' }), 'NAMORADA{Enter}');

    expect(chosen()).toEqual(['#namorada']);
  });

  it('remove pelo × e pelo Backspace com o campo vazio', async () => {
    render(<Harness initial={['viagem', 'namorada', 'trabalho']} />);

    await userEvent.click(screen.getByRole('button', { name: 'Remover #namorada' }));
    expect(chosen()).toEqual(['#viagem', '#trabalho']);

    await userEvent.type(screen.getByRole('combobox', { name: 'Tags' }), '{Backspace}');
    expect(chosen()).toEqual(['#viagem']);
  });

  it('mostra o erro de nome inválido e não adiciona', async () => {
    render(<Harness />);
    const input = screen.getByRole('combobox', { name: 'Tags' });

    await userEvent.type(input, 'casa!{Enter}');

    expect(chosen()).toEqual([]);
    expect(screen.getByText(TAG_MESSAGES.nameInvalid)).toBeTruthy();
    expect(input.getAttribute('aria-invalid')).toBe('true');
  });

  it('para em 10 tags', async () => {
    const ten = Array.from({ length: 10 }, (_, index) => `t${index}`);
    render(<Harness initial={ten} />);

    await userEvent.type(screen.getByRole('combobox', { name: 'Tags' }), 'mais{Enter}');

    expect(chosen()).toHaveLength(10);
    expect(screen.getByText(TAG_MESSAGES.tooMany)).toBeTruthy();
  });

  it('guarda o texto digitado ao sair do campo', async () => {
    render(
      <>
        <Harness />
        <button type="button">Outro</button>
      </>,
    );
    await userEvent.type(screen.getByRole('combobox', { name: 'Tags' }), 'feira');
    await userEvent.click(screen.getByRole('button', { name: 'Outro' }));

    expect(chosen()).toEqual(['#feira']);
  });

  it('Esc fecha só a lista', async () => {
    const onKeyDown = vi.fn();
    render(
      <div onKeyDown={onKeyDown}>
        <Harness />
      </div>,
    );
    const input = screen.getByRole('combobox', { name: 'Tags' });
    await userEvent.click(input);
    await userEvent.keyboard('{Escape}');

    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(onKeyDown).not.toHaveBeenCalled();
  });
});
