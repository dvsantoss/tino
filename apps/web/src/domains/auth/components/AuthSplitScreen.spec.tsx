// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthSplitScreen } from '@/domains/auth/components/AuthSplitScreen';
import { TICK_MS } from '@/domains/auth/hooks/useCompoundInterestTicker';

const media = vi.hoisted(() => ({ desktop: true, reducedMotion: false }));

vi.mock('@/shared/hooks/useMediaQuery', () => ({
  useMediaQuery: (query: string) =>
    query.includes('reduced-motion') ? media.reducedMotion : media.desktop,
}));

const odometerLabel = () => screen.getByRole('img').getAttribute('aria-label');

function renderScreen() {
  render(
    <AuthSplitScreen>
      <h1>Criar conta</h1>
    </AuthSplitScreen>,
  );
}

describe('AuthSplitScreen', () => {
  beforeEach(() => {
    media.desktop = true;
    media.reducedMotion = false;
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
  });

  it('mostra a simulação ao lado do conteúdo no desktop', () => {
    renderScreen();

    expect(screen.getByRole('region', { name: 'Simulação de juros compostos' })).toBeTruthy();
    expect(screen.getByRole('main').textContent).toBe('Criar conta');
    expect(odometerLabel()).toBe(
      'Simulação: R$ 200 por mês a 0,8% ao mês. Mês 0, total R$ 1.000,00',
    );
  });

  it('mostra só o conteúdo no celular, sem montar a simulação', () => {
    media.desktop = false;

    renderScreen();

    expect(screen.queryByRole('region', { name: 'Simulação de juros compostos' })).toBeNull();
    expect(screen.getByRole('main').textContent).toBe('Criar conta');
  });

  it('avança um mês a cada passo e atualiza o odômetro e a legenda', () => {
    renderScreen();

    act(() => {
      vi.advanceTimersByTime(TICK_MS);
    });

    expect(odometerLabel()).toContain('Mês 1, total R$ 1.208,00');
    expect(screen.getByText('ANO 0 · MÊS 1')).toBeTruthy();
    // O getByText normaliza o espaço não separável do formatBRL para espaço comum
    expect(screen.getByText('R$ 1.200,00')).toBeTruthy();
    expect(screen.getByText('+R$ 8,00')).toBeTruthy();
  });

  it('não avança com a aba escondida', () => {
    renderScreen();
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });

    act(() => {
      vi.advanceTimersByTime(TICK_MS * 3);
    });

    expect(odometerLabel()).toContain('Mês 0,');
  });

  it('segura o mês final por 4 passos e recomeça', () => {
    renderScreen();

    act(() => {
      vi.advanceTimersByTime(TICK_MS * 120);
    });
    expect(odometerLabel()).toContain('Mês 120, total R$ 42.645,23');

    act(() => {
      vi.advanceTimersByTime(TICK_MS * 3);
    });
    expect(odometerLabel()).toContain('Mês 120,');

    act(() => {
      vi.advanceTimersByTime(TICK_MS);
    });
    expect(odometerLabel()).toContain('Mês 0,');
  });

  it('mostra o mês final parado quando o sistema pede menos movimento', () => {
    media.reducedMotion = true;
    renderScreen();

    act(() => {
      vi.advanceTimersByTime(TICK_MS * 5);
    });

    expect(odometerLabel()).toContain('Mês 120, total R$ 42.645,23');
    expect(vi.getTimerCount()).toBe(0);
  });
});
