import { useQuery } from '@tanstack/react-query';

import { listTags } from '@/domains/tags/services/tags';

export const TAGS_QUERY_KEY = ['tags'] as const;

export function useTags() {
  return useQuery({ queryKey: TAGS_QUERY_KEY, queryFn: listTags });
}
