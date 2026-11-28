'use client';

import { useSyncExternalStore } from 'react';

// O valor não muda durante a visita: não há o que observar
const subscribe = () => () => {};

// Mostra o valor que o CSS de fato aplica, sem repetir o hex no código
export function CssVariableValue({ name }: { name: string }) {
  const value = useSyncExternalStore(
    subscribe,
    () => getComputedStyle(document.documentElement).getPropertyValue(name).trim().toUpperCase(),
    () => '',
  );

  return <>{value}</>;
}
