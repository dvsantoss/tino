import { useEffect, useRef, useState, type PointerEvent } from 'react';

// Item em foco do hover: o mouse abre e fecha; o toque abre e só fecha com um toque fora
export function useActiveItem<Container extends HTMLElement>() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const containerRef = useRef<Container>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    const closeOutside = (event: globalThis.PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setActiveIndex(null);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [activeIndex]);

  const itemProps = (index: number) => ({
    onPointerEnter: () => setActiveIndex(index),
    onPointerDown: () => setActiveIndex(index),
    // No toque, o pointerleave chega logo depois de soltar o dedo
    onPointerLeave: (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      setActiveIndex((current) => (current === index ? null : current));
    },
  });

  return { activeIndex, containerRef, itemProps };
}
