import type { Account } from '@/domains/accounts/services/accounts';
import { ACCOUNT_TYPE_LABELS } from '@/domains/accounts/utils/account-groups';

type AccountSummaryProps = {
  account: Account;
  // Complemento do tipo, só abaixo de `md`
  detail?: string;
};

// Inicial no quadrado, nome e tipo, como no artboard de Contas
export function AccountSummary({ account, detail }: AccountSummaryProps) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden="true"
        className="flex size-9 flex-none items-center justify-center border border-line font-display text-[15px] font-extrabold"
      >
        {account.name.charAt(0).toUpperCase()}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="type-body truncate">{account.name}</span>
        <span className="type-note text-muted">
          {ACCOUNT_TYPE_LABELS[account.type]}
          {detail && <span className="md:hidden"> · {detail}</span>}
        </span>
      </span>
    </span>
  );
}
