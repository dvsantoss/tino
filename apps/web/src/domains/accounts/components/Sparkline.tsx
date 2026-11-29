import { sparklinePath } from '@/domains/accounts/utils/sparkline';

type SparklineProps = {
  values: number[];
  negative: boolean;
};

// Decorativo: o número ao lado é a informação
export function Sparkline({ values, negative }: SparklineProps) {
  return (
    <svg
      aria-hidden="true"
      width="130"
      height="32"
      viewBox="0 0 120 40"
      preserveAspectRatio="none"
      className="block overflow-visible"
    >
      <path
        d={sparklinePath(values)}
        fill="none"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        className={negative ? 'stroke-alert' : 'stroke-ink'}
      />
    </svg>
  );
}
