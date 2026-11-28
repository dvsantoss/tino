import { cn } from '@/shared/utils/cn';

// Classe comum aos itens da tab bar, links ou o botão "Mais"
export function tabBarItemClassName(isActive: boolean): string {
  return cn(
    'focus-ring flex h-13 flex-col items-center justify-center gap-0.75 text-[11px]',
    isActive ? 'text-ink' : 'text-muted hover:text-ink',
  );
}
