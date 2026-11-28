import { cn } from '@/shared/utils/cn';

export function BrandMark({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-col gap-0.5', className)}>
      <span className="font-display text-[24px] leading-none font-extrabold tracking-[-0.05em]">
        tino
      </span>
      <span className="font-mono text-[9px] tracking-[0.3em] text-muted uppercase">finanças</span>
    </div>
  );
}
