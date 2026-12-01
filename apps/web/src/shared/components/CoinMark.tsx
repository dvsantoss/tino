import { useId } from 'react';

// Moeda "t" detalhada (a mesma de coin-detailed.svg); cores por classe, sem hex
export function CoinMark({ label, className }: { label?: string; className?: string }) {
  // Um id por moeda, para duas na mesma tela não disputarem o padrão da hachura
  const hatchId = `coin-mark-hatch-${useId()}`;
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };

  return (
    <svg viewBox="0 0 64 64" className={className} {...a11y}>
      <defs>
        <pattern
          id={hatchId}
          width="4"
          height="4"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="4" height="4" className="fill-paper" />
          <line x1="0" y1="0" x2="0" y2="4" strokeWidth="1.6" className="stroke-hatch" />
        </pattern>
      </defs>
      <circle cx="32" cy="32" r="28" strokeWidth="4.5" className="fill-paper stroke-ink" />
      <circle
        cx="32"
        cy="32"
        r="20.5"
        fill={`url(#${hatchId})`}
        strokeWidth="1.2"
        strokeDasharray="2.4 2.4"
        className="stroke-ink"
      />
      <g transform="rotate(-12 32 32) translate(-2 1)" className="fill-none">
        <path
          d="M30 13V43C30 48 33 50 39 49"
          strokeWidth="14"
          strokeLinecap="square"
          className="stroke-paper"
        />
        <path d="M22 23H40" strokeWidth="13" className="stroke-paper" />
        <path
          d="M30 13V43C30 48 33 50 39 49"
          strokeWidth="7"
          strokeLinecap="square"
          className="stroke-ink"
        />
        <path d="M22 23H40" strokeWidth="6.5" className="stroke-ink" />
      </g>
    </svg>
  );
}
