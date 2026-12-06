import { AccountSummary } from '@/domains/accounts/components/AccountSummary';
import type { Account } from '@/domains/accounts/services/accounts';
import { Button } from '@/shared/components/Button';
import { ChevronDownIcon } from '@/shared/components/icons';

type ArchivedAccountsProps = {
  accounts: Account[];
  onSelect: (account: Account) => void;
  onUnarchive: (account: Account) => void;
  pending: boolean;
  error: boolean;
};

// Fechada por padrão: arquivadas saem das listas, mas ficam a um clique de voltar
export function ArchivedAccounts({
  accounts,
  onSelect,
  onUnarchive,
  pending,
  error,
}: ArchivedAccountsProps) {
  return (
    <details className="group flex flex-col pt-5.5">
      <summary className="focus-ring flex cursor-pointer list-none items-center gap-2 border-b border-line pb-2.5">
        <span className="-rotate-90 group-open:rotate-0">
          <ChevronDownIcon size={14} strokeWidth={1.8} />
        </span>
        <h2 className="type-section-title">Arquivadas ({accounts.length})</h2>
      </summary>
      {error && (
        <p role="alert" className="type-note pt-3 text-alert">
          Não foi possível desarquivar. Tente de novo.
        </p>
      )}
      <ul>
        {accounts.map((account) => (
          <li
            key={account.id}
            className="flex items-center justify-between gap-4 border-b border-surface-active py-3.5"
          >
            <button
              type="button"
              aria-label={`Editar ${account.name}`}
              onClick={() => onSelect(account)}
              className="focus-ring min-w-0 text-left hover:bg-surface"
            >
              <AccountSummary account={account} />
            </button>
            <Button disabled={pending} onClick={() => onUnarchive(account)}>
              Desarquivar
            </Button>
          </li>
        ))}
      </ul>
    </details>
  );
}
