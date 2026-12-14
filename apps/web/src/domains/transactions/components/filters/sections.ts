export const FILTER_SECTIONS = ['period', 'account', 'category', 'type', 'amount', 'tag'] as const;

export type FilterSection = (typeof FILTER_SECTIONS)[number];
