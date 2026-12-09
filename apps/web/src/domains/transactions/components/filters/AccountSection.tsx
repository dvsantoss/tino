import type { Account } from '@/domains/accounts/services/accounts';
import {
  CheckboxRow,
  FilterFieldset,
  toggle,
} from '@/domains/transactions/components/filters/FilterFieldset';
import { activeAccountsInOrder } from '@/domains/transactions/utils/default-account';

type AccountSectionProps = {
  accounts: Account[];
  selected: string[];
  onChange: (accountIds: string[]) => void;
};

// Arquivadas ao fim: o histórico delas continua no extrato
export function AccountSection({ accounts, selected, onChange }: AccountSectionProps) {
  const archived = accounts.filter((account) => account.archived);

  const row = (account: Account) => (
    <CheckboxRow
      key={account.id}
      label={account.name}
      checked={selected.includes(account.id)}
      onChange={(checked) => onChange(toggle(selected, account.id, checked))}
    />
  );

  return (
    <FilterFieldset section="account" legend="Conta">
      {accounts.length === 0 && <p className="type-note text-muted">Nenhuma conta.</p>}
      {activeAccountsInOrder(accounts).map(row)}
      {archived.length > 0 && (
        <>
          <p className="type-note mt-1 text-muted">Arquivadas</p>
          {archived.map(row)}
        </>
      )}
    </FilterFieldset>
  );
}
