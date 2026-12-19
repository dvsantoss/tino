import { useId } from 'react';

// O arquivo .csv hachurado do design; decorativo
export function CsvFileIcon({ className }: { className?: string }) {
  const patternId = useId();
  return (
    <svg aria-hidden="true" width="40" height="48" viewBox="0 0 40 48" className={className}>
      <defs>
        <pattern
          id={patternId}
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="5" height="5" className="fill-paper" />
          <line x1="0" y1="0" x2="0" y2="5" strokeWidth="1.4" className="stroke-hatch" />
        </pattern>
      </defs>
      <path
        d="M2 2H27L38 13V46H2Z"
        fill={`url(#${patternId})`}
        strokeWidth="2"
        className="stroke-ink"
      />
      <path d="M27 2V13H38" strokeWidth="2" className="fill-paper stroke-ink" />
      <rect x="6" y="26" width="28" height="12" className="fill-ink" />
      <text
        x="20"
        y="35"
        textAnchor="middle"
        fontSize="8"
        fontWeight="500"
        letterSpacing="1"
        className="fill-paper font-mono"
      >
        CSV
      </text>
    </svg>
  );
}
