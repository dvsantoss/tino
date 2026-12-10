'use client';

import { useEffect, useState } from 'react';

import { MONTHS } from '@/domains/auth/utils/compound-interest';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';

export const TICK_MS = 1400;

// Passos extras parados no mês final antes de recomeçar (o mês final fica 4 passos na tela)
const HOLD_STEPS = 3;

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

// Avança um mês por passo; sem animação, mostra direto o mês final
export function useCompoundInterestTicker(): number {
  const reduceMotion = useMediaQuery(REDUCED_MOTION_QUERY);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setStep((current) => (current >= MONTHS + HOLD_STEPS ? 0 : current + 1));
    }, TICK_MS);

    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  return reduceMotion ? MONTHS : Math.min(step, MONTHS);
}
