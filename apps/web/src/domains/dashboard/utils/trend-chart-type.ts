export const TREND_CHART_TYPES = ['income-expense', 'balance', 'categories'] as const;

export type TrendChartType = (typeof TREND_CHART_TYPES)[number];

export const DEFAULT_TREND_CHART: TrendChartType = 'income-expense';

export const TREND_CHART_LABELS: Record<TrendChartType, string> = {
  'income-expense': 'Receitas × despesas',
  balance: 'Saldo',
  categories: 'Por categoria',
};

export const TREND_CHART_PARAM = 'grafico';

// Valores da URL em pt-BR; o padrão não tem valor
const PARAM_VALUES: Partial<Record<TrendChartType, string>> = {
  balance: 'saldo',
  categories: 'categorias',
};

type ReadableParams = { get: (name: string) => string | null };

// Valor desconhecido vira o padrão
export function parseTrendChart(params: ReadableParams): TrendChartType {
  const value = params.get(TREND_CHART_PARAM);
  const found = TREND_CHART_TYPES.find((type) => PARAM_VALUES[type] === value);
  return found ?? DEFAULT_TREND_CHART;
}

export function serializeTrendChart(type: TrendChartType): string {
  const value = PARAM_VALUES[type];
  return value ? `${TREND_CHART_PARAM}=${value}` : '';
}
