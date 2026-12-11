import { describe, expect, it } from 'vitest';

import { sparklineLabel, sparklinePath, sparklinePoints } from '@/domains/accounts/utils/sparkline';

describe('sparklinePath', () => {
  it('espalha 7 pontos de 0 a 120 em x, com o maior em y=4 e o menor em y=36', () => {
    expect(sparklinePath([0, 10, 20, 30, 40, 50, 60])).toBe(
      'M0 36 L20 30.67 L40 25.33 L60 20 L80 14.67 L100 9.33 L120 4',
    );
  });

  it('saldo constante vira reta em y=20', () => {
    expect(sparklinePath([500, 500, 500])).toBe('M0 20 L60 20 L120 20');
  });

  it('usa a escala da própria série, com valores negativos', () => {
    expect(sparklinePath([-300, -100])).toBe('M0 36 L120 4');
  });

  it('sem valores, não desenha nada', () => {
    expect(sparklinePath([])).toBe('');
  });
});

describe('sparklinePoints', () => {
  it('devolve as coordenadas de cada ponto, as mesmas do caminho', () => {
    expect(sparklinePoints([0, 60])).toEqual([
      { x: 0, y: 36 },
      { x: 120, y: 4 },
    ]);
  });
});

describe('sparklineLabel', () => {
  it('chama o último ponto de hoje e os outros pelo mês, contando para trás', () => {
    const labels = Array.from({ length: 7 }, (_, index) => sparklineLabel(index, 7, '2026-12-11'));

    expect(labels).toEqual([
      'jun 2026',
      'jul 2026',
      'ago 2026',
      'set 2026',
      'out 2026',
      'nov 2026',
      'hoje',
    ]);
  });
});
