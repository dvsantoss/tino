'use client';

import { useLayoutEffect, useState } from 'react';

// Largura do elemento em px inteiros; vale o initial até a primeira medida (ou sem ResizeObserver)
export function useElementWidth<T extends Element>(initial: number) {
  const [element, setElement] = useState<T | null>(null);
  const [width, setWidth] = useState(initial);

  useLayoutEffect(() => {
    if (!element || typeof ResizeObserver === 'undefined') return;
    // O observador avisa logo ao começar a observar, antes da pintura
    const observer = new ResizeObserver(([entry]) => {
      const measured = Math.round(entry?.contentRect.width ?? 0);
      if (measured > 0) setWidth(measured);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);

  return [setElement, width] as const;
}
