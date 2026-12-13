// "18,1%": uma casa, "−" no negativo, nunca "−0,0%"
export function formatPercent(ratio: number): string {
  const tenths = Math.round(Math.abs(ratio) * 1000);
  const sign = ratio < 0 && tenths > 0 ? '−' : '';
  return `${sign}${Math.floor(tenths / 10)},${tenths % 10}%`;
}
