import { NetWorthChart } from '@/domains/accounts/components/NetWorthChart';
import { NetWorthVariation } from '@/domains/accounts/components/NetWorthVariation';
import type { Account, NetWorthPoint } from '@/domains/accounts/services/accounts';
import { summarizeNetWorth } from '@/domains/accounts/utils/net-worth';
import { Money } from '@/shared/components/Money';

type NetWorthSummaryProps = {
  accounts: Account[];
  history: NetWorthPoint[];
};

export function NetWorthSummary({ accounts, history }: NetWorthSummaryProps) {
  const { netWorth, assets, liabilities } = summarizeNetWorth(accounts);
  const negative = netWorth < 0;

  return (
    <section
      aria-label="Patrimônio"
      className="flex flex-col gap-6 border-b border-line px-5 pt-8 pb-6 md:px-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div className="flex flex-col gap-2">
          <h2 className="type-label">Patrimônio líquido</h2>
          <p className="flex items-baseline gap-2">
            <span className="font-display text-[22px] font-extrabold text-muted md:text-[28px]">
              {negative && <span className="text-alert">−</span>}R$
            </span>
            <Money
              cents={Math.abs(netWorth)}
              withSymbol={false}
              tone={negative ? 'alert' : 'neutral'}
              className="type-figure text-[48px] md:text-[64px]"
            />
          </p>
          <NetWorthVariation points={history} />
        </div>

        <dl className="grid w-full grid-cols-2 border border-line md:w-auto md:min-w-[360px]">
          <div className="flex flex-col gap-1.5 border-r border-line px-5 py-4">
            <dt className="type-label">Ativos</dt>
            <dd>
              <Money cents={assets} className="type-figure text-[22px]" />
            </dd>
          </div>
          <div className="flex flex-col gap-1.5 px-5 py-4">
            <dt className="type-label">Passivos</dt>
            <dd>
              <Money cents={liabilities} className="type-figure text-[22px]" />
            </dd>
          </div>
        </dl>
      </div>

      <NetWorthChart points={history} />
    </section>
  );
}
