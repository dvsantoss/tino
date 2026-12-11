import type { IsoDate } from '@repo/shared';

import { AccountSummary } from '@/domains/accounts/components/AccountSummary';
import { Sparkline } from '@/domains/accounts/components/Sparkline';
import type { Account } from '@/domains/accounts/services/accounts';
import { formatLastActivity } from '@/domains/accounts/utils/last-activity';
import { Money } from '@/shared/components/Money';

type AccountRowProps = {
  account: Account;
  day: IsoDate;
  onSelect: (account: Account) => void;
};

// Abaixo de `md` ficam só a conta e o saldo; o "atualizado" passa para a segunda linha da conta
export function AccountRow({ account, day, onSelect }: AccountRowProps) {
  const negative = account.balance < 0;
  const lastActivity = formatLastActivity(account.lastTransactionDate, day);

  return (
    <button
      type="button"
      aria-label={`Editar ${account.name}`}
      onClick={() => onSelect(account)}
      className="focus-ring grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-3.5 text-left hover:bg-surface md:grid-cols-[minmax(0,1fr)_130px_140px_140px]"
    >
      <AccountSummary account={account} detail={lastActivity} />
      <span className="hidden md:block">
        <Sparkline values={account.balanceHistory} negative={negative} day={day} />
      </span>
      <span className="type-note hidden text-muted md:block">{lastActivity}</span>
      <Money
        cents={account.balance}
        tone={negative ? 'alert' : 'neutral'}
        className="type-data text-right text-[14px] font-medium"
      />
    </button>
  );
}
