// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useElementWidth } from '@/shared/hooks/useElementWidth';

type Callback = (entries: { contentRect: { width: number } }[]) => void;

function mockResizeObserver() {
  const observers: { callback: Callback; disconnected: boolean }[] = [];
  vi.stubGlobal(
    'ResizeObserver',
    class {
      private state: { callback: Callback; disconnected: boolean };
      constructor(callback: Callback) {
        this.state = { callback, disconnected: false };
        observers.push(this.state);
      }
      observe() {}
      disconnect() {
        this.state.disconnected = true;
      }
    },
  );
  return {
    resize: (width: number) =>
      observers.forEach((item) => item.callback([{ contentRect: { width } }])),
    observers,
  };
}

describe('useElementWidth', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('fica no valor inicial sem ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const { result } = renderHook(() => useElementWidth<HTMLDivElement>(900));

    act(() => result.current[0](document.createElement('div')));

    expect(result.current[1]).toBe(900);
  });

  it('acompanha a largura medida, arredondada, e ignora zero', () => {
    const observer = mockResizeObserver();
    const { result, unmount } = renderHook(() => useElementWidth<HTMLDivElement>(900));

    act(() => result.current[0](document.createElement('div')));
    act(() => observer.resize(640.4));
    expect(result.current[1]).toBe(640);
    act(() => observer.resize(0));
    expect(result.current[1]).toBe(640);

    unmount();
    expect(observer.observers.every((item) => item.disconnected)).toBe(true);
  });
});
