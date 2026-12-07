export const FILTER_SECTIONS = ['period', 'account', 'category', 'type', 'amount'] as const;

export type FilterSection = (typeof FILTER_SECTIONS)[number];
