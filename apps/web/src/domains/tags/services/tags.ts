import { api } from '@/shared/lib/api';

// Como vem nas transações: só o necessário para exibir
export type TagRef = { id: string; name: string };

export type Tag = TagRef & {
  // Linhas do extrato com a tag; a transferência conta uma vez
  transactionCount: number;
};

// Das mais usadas para as menos
export async function listTags(): Promise<Tag[]> {
  const { data } = await api.get<Tag[]>('/tags');
  return data;
}

export async function renameTag(id: string, name: string): Promise<TagRef> {
  const { data } = await api.put<TagRef>(`/tags/${id}`, { name });
  return data;
}

export async function deleteTag(id: string): Promise<void> {
  await api.delete(`/tags/${id}`);
}
