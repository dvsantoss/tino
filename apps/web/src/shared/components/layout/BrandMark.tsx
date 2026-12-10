import { cn } from '@/shared/utils/cn';

type BrandMarkSize = 'md' | 'lg';

// lg: a marca das telas de entrada (cadastro e login)
const SIZE_CLASSES: Record<BrandMarkSize, { name: string; tagline: string }> = {
  md: { name: 'text-[24px]', tagline: 'text-[9px]' },
  lg: { name: 'text-[34px]', tagline: 'text-[10px]' },
};

export function BrandMark({
  size = 'md',
  className,
}: {
  size?: BrandMarkSize;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-0.5', className)}>
      <span
        className={cn(
          'font-display leading-none font-extrabold tracking-[-0.05em]',
          SIZE_CLASSES[size].name,
        )}
      >
        tino
      </span>
      <span
        className={cn(
          'font-mono tracking-[0.3em] text-muted uppercase',
          SIZE_CLASSES[size].tagline,
        )}
      >
        finanças
      </span>
    </div>
  );
}
