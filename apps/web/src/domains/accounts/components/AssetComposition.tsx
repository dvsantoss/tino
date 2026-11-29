import type { Account } from '@/domains/accounts/services/accounts';
import { composeAssets, formatShare } from '@/domains/accounts/utils/asset-composition';

export function AssetComposition({ accounts }: { accounts: Account[] }) {
  const slices = composeAssets(accounts);

  return (
    <div className="flex flex-col gap-4">
      <h2 className="type-section-title">Composição dos ativos</h2>

      {slices.length === 0 ? (
        <p className="type-body text-muted">Nenhuma conta com saldo positivo.</p>
      ) : (
        <>
          <div
            role="img"
            aria-label="Distribuição do saldo entre as contas"
            className="flex h-3.5 gap-0.5"
          >
            {slices.map((slice) => (
              // A largura é dado (a fração da conta), por isso vai em style; a cor segue em classe
              <div
                key={slice.name}
                className={slice.colorClass}
                style={{ width: `${slice.share * 100}%` }}
              />
            ))}
          </div>

          <ul className="flex flex-col gap-2.5">
            {slices.map((slice) => (
              <li key={slice.name} className="flex items-center gap-2.5">
                <span aria-hidden="true" className={`size-2.5 flex-none ${slice.colorClass}`} />
                <span className="type-body min-w-0 flex-1 truncate">{slice.name}</span>
                <span className="type-data">{formatShare(slice.share)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
