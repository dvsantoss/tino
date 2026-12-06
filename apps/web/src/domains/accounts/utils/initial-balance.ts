import { formatBRL, type AccountType } from '@repo/shared';

// No cartão, o usuário pensa na dívida em positivo; a API guarda o valor com sinal (dívida < 0)
function isDebtShownPositive(type: AccountType): boolean {
  return type === 'CREDIT_CARD';
}

function negate(cents: number): number {
  return cents === 0 ? 0 : -cents;
}

export function toStoredBalance(type: AccountType, formCents: number): number {
  return isDebtShownPositive(type) ? negate(formCents) : formCents;
}

export function toFormBalance(type: AccountType, storedCents: number): number {
  return isDebtShownPositive(type) ? negate(storedCents) : storedCents;
}

// Texto do campo ao editar: "1.284,90", que o toCents lê de volta
export function formatBalanceInput(type: AccountType, storedCents: number): string {
  return formatBRL(toFormBalance(type, storedCents), { withSymbol: false });
}

export function initialBalanceLabel(type: AccountType): string {
  return isDebtShownPositive(type) ? 'Saldo devedor inicial' : 'Saldo inicial';
}
