// Dados de exemplo tirados das telas do design (Finanças Pessoais — Telas)

export const SEED_USER = {
  name: 'Davi',
  email: 'davi@tino.local',
  // Não corresponde a nenhuma senha: o login (e o hash) chegam na M1
  passwordHash: '!seed-sem-senha',
} as const;

export type AccountKey = 'checking' | 'digital' | 'reserve' | 'wallet' | 'card';

// finalBalance: saldo do mês atual nas telas, em centavos
export const ACCOUNTS: Record<
  AccountKey,
  { name: string; type: 'CHECKING' | 'SAVINGS' | 'CASH' | 'CREDIT_CARD'; finalBalance: number }
> = {
  checking: { name: 'Conta corrente', type: 'CHECKING', finalBalance: 624030 },
  digital: { name: 'Conta digital', type: 'CHECKING', finalBalance: 100000 },
  reserve: { name: 'Reserva de emergência', type: 'SAVINGS', finalBalance: 1085000 },
  wallet: { name: 'Carteira', type: 'CASH', finalBalance: 34025 },
  card: { name: 'Cartão principal', type: 'CREDIT_CARD', finalBalance: -128490 },
};

export const COLORS = {
  housing: '#6E7FD9',
  food: '#E0A44A',
  transport: '#4FA3C7',
  leisure: '#D9779C',
  health: '#9B85D6',
  subscriptions: '#4FB3A2',
  other: '#A3A39E',
  income: '#17794A',
} as const;

// Subcategorias herdam a cor da categoria-pai
export const EXPENSE_CATEGORIES: { name: string; color: string; children?: string[] }[] = [
  { name: 'Moradia', color: COLORS.housing },
  { name: 'Alimentação', color: COLORS.food, children: ['Mercado', 'Restaurantes', 'Delivery'] },
  { name: 'Transporte', color: COLORS.transport },
  { name: 'Lazer', color: COLORS.leisure, children: ['Shows e eventos'] },
  { name: 'Saúde', color: COLORS.health },
  { name: 'Assinaturas', color: COLORS.subscriptions },
  { name: 'Outros', color: COLORS.other },
];

export const INCOME_CATEGORIES: { name: string; color: string }[] = [
  { name: 'Salário', color: COLORS.income },
  { name: 'Freelas', color: COLORS.income },
  { name: 'Reembolso', color: COLORS.income },
  { name: 'Outras receitas', color: COLORS.other },
];

// Orçamentos vigentes desde o primeiro mês do histórico
export const BUDGETS: Record<string, number> = {
  Alimentação: 90000,
  Moradia: 170000,
  Assinaturas: 20000,
  Lazer: 50000,
  Transporte: 60000,
  Saúde: 40000,
};

export const SALARY = 580000;
export const RESERVE_TRANSFER_CURRENT_MONTH = 150000;
// Aportes na reserva nos 11 meses anteriores (somam 6.350,00)
export const RESERVE_TRANSFERS_HISTORY = [
  57500, 57500, 57500, 57500, 57500, 57500, 57500, 57500, 57500, 57500, 60000,
];

// Séries de 12 meses das telas; índice 11 é o mês atual
export const MONTHLY_INCOME = [
  580000, 580000, 580000, 640000, 580000, 610000, 580000, 620000, 580000, 690000, 580000, 685000,
];
export const MONTHLY_EXPENSE = [
  515000, 525000, 525000, 668000, 462000, 535000, 490000, 510000, 430000, 560000, 455000, 431240,
];
export const FOOD_BY_MONTH = [
  88000, 91000, 86000, 104000, 82000, 95000, 90000, 94000, 87000, 98000, 90500, 102040,
];
// Os 6 últimos meses de Orçamentos (índices 6–11); antes disso repete o primeiro valor
export const LAST_SIX_MONTHS: Record<string, number[]> = {
  Moradia: [165000, 169000, 165000, 170000, 165000, 165000],
  Assinaturas: [15000, 16000, 17200, 17200, 18600, 18600],
  Lazer: [34000, 29500, 41000, 32000, 33500, 41200],
  Transporte: [52000, 61000, 48000, 56000, 50500, 48600],
  Saúde: [12000, 8000, 31000, 9500, 14000, 29800],
};
