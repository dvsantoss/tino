import type { Account } from '@/domains/accounts/services/accounts';

export type AssetSlice = {
  name: string;
  cents: number;
  // Fração de 0 a 1 do total dos ativos
  share: number;
  colorClass: string;
};

const COLOR_CLASSES = ['bg-ink', 'bg-muted', 'bg-hatch', 'bg-mist'];
const MAX_SLICES = 4;
const OTHERS_LABEL = 'Outras contas';

// Ativas com saldo positivo, da maior para a menor; com 5 ou mais, as 3 maiores e "Outras contas"
export function composeAssets(accounts: Account[]): AssetSlice[] {
  // O sort do JS é estável: empate mantém a ordem da lista
  const assets = accounts
    .filter((account) => !account.archived && account.balance > 0)
    .sort((a, b) => b.balance - a.balance);
  const total = assets.reduce((sum, account) => sum + account.balance, 0);

  let items = assets.map((account) => ({ name: account.name, cents: account.balance }));
  if (items.length >= MAX_SLICES + 1) {
    const rest = items.slice(MAX_SLICES - 1);
    items = [
      ...items.slice(0, MAX_SLICES - 1),
      { name: OTHERS_LABEL, cents: rest.reduce((sum, item) => sum + item.cents, 0) },
    ];
  }

  return items.map((item, index) => ({
    ...item,
    share: item.cents / total,
    colorClass: COLOR_CLASSES[index]!,
  }));
}

// 0,589 → "58,9%"
export function formatShare(share: number): string {
  return `${(share * 100).toFixed(1).replace('.', ',')}%`;
}
