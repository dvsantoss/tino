import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { AppShell } from '@/shared/components/layout/AppShell';
import type { ShellUser } from '@/shared/components/layout/NavRail';
import { NewTransactionProvider } from '@/shared/components/layout/NewTransactionContext';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));

function render(user: ShellUser): string {
  return renderToStaticMarkup(
    <NewTransactionProvider>
      <AppShell user={user} onSignOut={() => {}} isSigningOut={false}>
        <p>conteúdo</p>
      </AppShell>
    </NewTransactionProvider>,
  );
}

describe('AppShell', () => {
  it('mostra o avatar com o nome e o e-mail do usuário atual no menu da conta', () => {
    const html = render({ name: 'ana', email: 'ana@exemplo.com' });

    expect(html).toMatch(/aria-label="Conta: ana"[^>]*><span aria-hidden="true">A</);
    expect(html).toContain('ana@exemplo.com');
    expect(html).toContain('conteúdo');
  });
});
