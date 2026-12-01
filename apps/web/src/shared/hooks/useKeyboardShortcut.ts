'use client';

import { useEffect, useEffectEvent } from 'react';

const EDITABLE_SELECTOR = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]';

function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(EDITABLE_SELECTOR) !== null;
}

// Tecla única (sem Ctrl, ⌘ ou Alt) que não dispara digitando num campo nem com um modal aberto
export function useKeyboardShortcut(key: string, onPress: () => void): void {
  // Lê sempre o onPress mais recente sem refazer o listener a cada render
  const handlePress = useEffectEvent(onPress);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== key.toLowerCase()) return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (event.defaultPrevented || isTypingTarget(event.target)) return;
      if (document.querySelector('dialog[open]')) return;

      event.preventDefault();
      handlePress();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [key]);
}
