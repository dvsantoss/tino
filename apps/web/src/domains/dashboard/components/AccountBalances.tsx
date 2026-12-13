'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import Link from 'next/link';

import type { DashboardAccounts } from '@/domains/dashboard/services/dashboard';
import { buildAccountBars, type AccountBar } from '@/domains/dashboard/utils/account-bars';
import { Button } from '@/shared/components/Button';
import { Money } from '@/shared/components/Money';
import { cn } from '@/shared/utils/cn';

// Saldo de cada conta na data do saldo total, com a barra comparando as contas
export function AccountBalances({
  query,
  isDesktop,
}: {
  query: UseQueryResult<DashboardAccounts>;
  isDesktop: boolean;
}) {
  return (
    <section
      aria-labelledby="account-balances-title"
      className={cn(
        'flex min-w-0 flex-col gap-3.5 bg-paper',
        isDesktop ? 'flex-[1_1_340px] px-8 py-6' : 'border-b border-line px-5 py-6',
      )}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="account-balances-title" className="type-section-title">
          Saldo por conta
        </h2>
        <Link href="/contas" className="focus-ring text-[13px] text-muted hover:underline">
          Contas →
        </Link>
      </div>

      {query.isError ? (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="type-body">Não foi possível carregar o saldo por conta.</p>
          <Button onClick={() => void query.refetch()}>Tentar de novo</Button>
        </div>
      ) : query.data ? (
        <ul className="flex flex-col gap-3.5">
          {buildAccountBars(query.data.accounts).map((account) => (
            <li key={account.id}>
              <AccountRow account={account} />
            </li>
          ))}
        </ul>
      ) : (
        <p role="status" className="type-body text-muted">
          Carregando saldo por conta…
        </p>
      )}
    </section>
  );
}

function AccountRow({ account }: { account: AccountBar }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between gap-2">
        <span className="min-w-0">
          {account.name} <span className="text-[13px] text-muted">· {account.typeLabel}</span>
        </span>
        <Money
          cents={account.balance}
          tone={account.negative ? 'alert' : 'neutral'}
          className="type-data flex-none"
        />
      </div>
      {/* O saldo já está escrito: a barra é só desenho */}
      <div aria-hidden="true" className="h-1 bg-surface-active">
        {account.fraction > 0 && (
          <div
            data-testid="account-bar"
            className={cn('h-full', account.negative ? 'bg-alert' : 'bg-ink')}
            style={{ width: `${account.fraction * 100}%` }}
          />
        )}
      </div>
    </div>
  );
}
