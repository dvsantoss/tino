import type { ButtonHTMLAttributes, ReactNode } from 'react';

import { cn } from '@/shared/utils/cn';

export type ButtonVariant = 'primary' | 'secondary';
export type ButtonSize = 'md' | 'lg' | 'xl';

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'border-ink bg-ink px-3.5 text-paper',
  secondary: 'border-line bg-paper px-3 text-ink hover:bg-surface',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  md: 'h-9',
  lg: 'h-10.5',
  // Ação principal das telas de entrada (cadastro e login)
  xl: 'h-12 text-[15px]',
};

// Desabilitado é igual nas duas variantes: texto Cinza sobre Tinta ficaria ilegível
const DISABLED_CLASSES =
  'disabled:cursor-not-allowed disabled:border-line disabled:bg-surface disabled:text-muted';

export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  type = 'button',
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'focus-ring inline-flex items-center gap-2 border',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        DISABLED_CLASSES,
        className,
      )}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}
