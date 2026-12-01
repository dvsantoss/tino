import type { NetWorthPoint } from '@/domains/accounts/services/accounts';
import { netWorthVariation } from '@/domains/accounts/utils/net-worth-chart';
import { Money } from '@/shared/components/Money';

export function NetWorthVariation({ points }: { points: NetWorthPoint[] }) {
  const { direction, amount } = netWorthVariation(points);

  if (direction === 'flat') {
    return <p className="type-data text-muted">Sem variação nos últimos 12 meses</p>;
  }

  const up = direction === 'up';

  return (
    <p className={`type-data ${up ? 'text-positive' : 'text-alert'}`}>
      <span aria-hidden="true">{up ? '↑' : '↓'} </span>
      <span className="sr-only">{up ? 'Subiu ' : 'Caiu '}</span>
      <Money cents={amount} /> nos últimos 12 meses
    </p>
  );
}
