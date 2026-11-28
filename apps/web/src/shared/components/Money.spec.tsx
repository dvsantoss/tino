import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { Money, type MoneyProps } from '@/shared/components/Money';

const NBSP = ' ';
const MINUS = '−';

function render(props: MoneyProps): string {
  return renderToStaticMarkup(<Money {...props} />);
}

function text(props: MoneyProps): string {
  return render(props).replace(/<[^>]+>/g, '');
}

describe('Money', () => {
  it('formata centavos em reais', () => {
    expect(text({ cents: 123456 })).toBe(`R$${NBSP}1.234,56`);
  });

  it('mostra o sinal quando pedido', () => {
    expect(text({ cents: 123456, sign: 'always' })).toBe(`+R$${NBSP}1.234,56`);
    expect(text({ cents: -123456, sign: 'always' })).toBe(`${MINUS}R$${NBSP}1.234,56`);
  });

  it('usa o "−" tipográfico no negativo', () => {
    expect(text({ cents: -128490 })).toBe(`${MINUS}R$${NBSP}1.284,90`);
  });

  it('esconde o sinal com sign="none"', () => {
    expect(text({ cents: -128490, sign: 'none' })).toBe(`R$${NBSP}1.284,90`);
  });

  it('formata sem símbolo e sem centavos', () => {
    expect(text({ cents: 1714565, withSymbol: false })).toBe('17.145,65');
    expect(text({ cents: 3050, withCents: false })).toBe(`R$${NBSP}31`);
  });

  it('troca só a cor pelo tom', () => {
    expect(render({ cents: 100 })).toBe(`<span class="tabular-nums">R$${NBSP}1,00</span>`);
    expect(render({ cents: 100, tone: 'positive' })).toContain(
      'class="tabular-nums text-positive"',
    );
    expect(render({ cents: 100, tone: 'alert' })).toContain('class="tabular-nums text-alert"');
  });

  it('acrescenta a classe de quem usa', () => {
    expect(render({ cents: 100, className: 'type-figure' })).toContain(
      'class="tabular-nums type-figure"',
    );
  });
});
