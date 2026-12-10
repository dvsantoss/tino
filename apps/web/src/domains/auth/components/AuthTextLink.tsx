import Link from 'next/link';
import type { ReactNode } from 'react';

// Link de texto das telas de entrada, como no artboard: tinta sublinhada, cinza no hover
export function AuthTextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="focus-ring text-ink underline hover:text-muted">
      {children}
    </Link>
  );
}
