import { today } from '@repo/shared';

import { AccountRow } from '@/domains/accounts/components/AccountRow';
import type { Account } from '@/domains/accounts/services/accounts';
import { formatAccountCount, type AccountGroup } from '@/domains/accounts/utils/account-groups';
import { ChevronDownIcon } from '@/shared/components/icons';
import { Money } from '@/shared/components/Money';

type AccountGroupsProps = {
  groups: AccountGroup[];
  onSelect: (account: Account) => void;
};

export function AccountGroups({ groups, onSelect }: AccountGroupsProps) {
  const day = today();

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
            <Money cents={group.total} className="type-data text-[14px] font-medium" />
          </div>
          <ul>
            {group.accounts.map((account) => (
              <li key={account.id} className="border-b border-surface-active">
                <AccountRow account={account} day={day} onSelect={onSelect} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}
