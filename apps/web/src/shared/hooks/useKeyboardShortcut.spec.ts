// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useKeyboardShortcut } from '@/shared/hooks/useKeyboardShortcut';

function press(target: EventTarget, key: string, options: KeyboardEventInit = {}) {
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...options }));
}

describe('useKeyboardShortcut', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('chama a ação com a tecla, maiúscula ou minúscula', () => {
    const onPress = vi.fn();
    renderHook(() => useKeyboardShortcut('n', onPress));

    press(document.body, 'n');
    press(document.body, 'N');

    expect(onPress).toHaveBeenCalledTimes(2);
  });

  it('ignora outras teclas e a tecla com Ctrl, ⌘ ou Alt', () => {
    const onPress = vi.fn();
    renderHook(() => useKeyboardShortcut('n', onPress));

    press(document.body, 'm');
    press(document.body, 'n', { ctrlKey: true });
    press(document.body, 'n', { metaKey: true });
    press(document.body, 'n', { altKey: true });

    expect(onPress).not.toHaveBeenCalled();
  });

  it.each([
    '<input />',
    '<textarea></textarea>',
    '<select></select>',
    '<div contenteditable="true"></div>',
  ])('não dispara digitando em %s', (markup) => {
    const onPress = vi.fn();
    renderHook(() => useKeyboardShortcut('n', onPress));
    document.body.innerHTML = markup;

    press(document.body.firstElementChild!, 'n');

    expect(onPress).not.toHaveBeenCalled();
  });

  it('não dispara com um modal aberto', () => {
    const onPress = vi.fn();
    renderHook(() => useKeyboardShortcut('n', onPress));
    document.body.innerHTML = '<dialog open></dialog>';

    press(document.body, 'n');

    expect(onPress).not.toHaveBeenCalled();
  });

  it('para de ouvir ao desmontar', () => {
    const onPress = vi.fn();
    const { unmount } = renderHook(() => useKeyboardShortcut('n', onPress));

    unmount();
    press(document.body, 'n');

    expect(onPress).not.toHaveBeenCalled();
  });
});
