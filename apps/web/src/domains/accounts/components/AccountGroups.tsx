import { AccountSummary } from '@/domains/accounts/components/AccountSummary';
import type { Account } from '@/domains/accounts/services/accounts';
import { formatAccountCount, type AccountGroup } from '@/domains/accounts/utils/account-groups';
import { ChevronDownIcon } from '@/shared/components/icons';

type AccountGroupsProps = {
  groups: AccountGroup[];
  onSelect: (account: Account) => void;
};

export function AccountGroups({ groups, onSelect }: AccountGroupsProps) {
  return (
    <>
      {groups.map((group) => (
        <div key={group.type} className="flex flex-col pt-5.5">
          <div className="flex items-baseline justify-between border-b border-line pb-2.5">
            <span className="flex items-center gap-2">
              <ChevronDownIcon size={14} strokeWidth={1.8} />
              <h2 className="type-section-title">{group.label}</h2>
              <span className="type-note text-muted">
                {formatAccountCount(group.accounts.length)}
              </span>
            </span>
          </div>
          <ul>
            {group.accounts.map((account) => (
              <li key={account.id} className="border-b border-surface-active">
                {/* As colunas de saldo, mini-gráfico e atualização entram na T10 e depois */}
                <button
                  type="button"
                  aria-label={`Editar ${account.name}`}
                  onClick={() => onSelect(account)}
                  className="focus-ring grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-3.5 text-left hover:bg-surface md:grid-cols-[minmax(0,1fr)_130px_140px_140px]"
                >
                  <AccountSummary account={account} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}
