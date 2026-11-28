import type { LabelHTMLAttributes } from 'react';

import { cn } from '@/shared/utils/cn';

export type LabelProps = LabelHTMLAttributes<HTMLLabelElement>;

export function Label({ className, ...props }: LabelProps) {
  return <label className={cn('type-label', className)} {...props} />;
}
