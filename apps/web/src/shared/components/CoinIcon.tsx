import { useId } from 'react';

export type CoinIconProps = {
  // Sem label, a moeda é decorativa e o leitor de tela a ignora
  label?: string;
  className?: string;
};

const DOLLAR_STEM = 'M60 24V96';
const DOLLAR_CURVE =
  'M78 42C74 35 67 33 60 33C50 33 43 38 43 46C43 55 51 57 60 59C69 61 78 64 78 74C78 82 70 87 60 87C51 87 44 84 40 77';

// Moeda com cifrão do design: o tamanho e a inclinação vêm do className de quem usa
export function CoinIcon({ label, className }: CoinIconProps) {
  // Um id por moeda, para duas na mesma tela não disputarem o padrão da hachura
  const hatchId = `coin-hatch-${useId()}`;
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };

  return (
    <svg viewBox="0 0 120 120" className={className} {...a11y}>
      <defs>
        <pattern
          id={hatchId}
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="7" height="7" className="fill-paper" />
          <line x1="0" y1="0" x2="0" y2="7" strokeWidth="2.2" className="stroke-hatch" />
        </pattern>
      </defs>
      <circle cx="60" cy="60" r="54" strokeWidth="8" className="fill-paper stroke-ink" />
      <circle
        cx="60"
        cy="60"
        r="40"
        fill={`url(#${hatchId})`}
        strokeWidth="2"
        strokeDasharray="4 4"
        className="stroke-ink"
      />
      {/* Traço largo em Papel por baixo do cifrão: é o que dá o efeito de recorte na hachura */}
      <path d={DOLLAR_STEM} strokeWidth="22" strokeLinecap="square" className="stroke-paper" />
      <path
        d={DOLLAR_CURVE}
        strokeWidth="24"
        strokeLinecap="square"
        className="fill-none stroke-paper"
      />
      <path d={DOLLAR_STEM} strokeWidth="9" strokeLinecap="square" className="stroke-ink" />
      <path
        d={DOLLAR_CURVE}
        strokeWidth="11"
        strokeLinecap="square"
        className="fill-none stroke-ink"
      />
    </svg>
  );
}
