import { cn } from '@/shared/utils/cn';

// A cor da categoria é dado: vem por style, não por classe
export function CategorySwatch({ color, className }: { color: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('flex-none', className)}
      style={{ backgroundColor: color }}
    />
  );
}
