import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { AppShell } from '@/shared/components/layout/AppShell';
import { NewTransactionProvider } from '@/shared/components/layout/NewTransactionContext';
import type { CurrentUser } from '@/shared/services/currentUser';

const query = vi.hoisted(() => ({ data: undefined as CurrentUser | undefined }));

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));
vi.mock('@/shared/hooks/useCurrentUser', () => ({ useCurrentUser: () => query }));

function render(user: CurrentUser | undefined): string {
  query.data = user;
  return renderToStaticMarkup(
    <NewTransactionProvider>
      <AppShell onSignOut={() => {}} isSigningOut={false}>
        <p>conteúdo</p>
      </AppShell>
    </NewTransactionProvider>,
  );
}

describe('AppShell', () => {
  it('mostra o avatar com o nome e o e-mail do usuário atual no menu da conta', () => {
    const html = render({ id: '1', name: 'davi', email: 'davi@tino.local' });

    expect(html).toMatch(/aria-label="Conta: davi"[^>]*><span aria-hidden="true">D</);
    expect(html).toContain('davi@tino.local');
  });

  it('sem usuário (carregando ou erro), mostra a moldura sem avatar e sem erro', () => {
    const html = render(undefined);

    expect(html).toContain('conteúdo');
    expect(html).toContain('aria-label="Principal"');
    expect(html).not.toContain('rounded-full');
    expect(html).not.toMatch(/erro/i);
  });
});
