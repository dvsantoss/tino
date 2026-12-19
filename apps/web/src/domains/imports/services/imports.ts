import type { IsoDate } from '@repo/shared';

import type { ImportPayloadRow } from '@/domains/imports/utils/import-review';
import { api } from '@/shared/lib/api';

export type CreateImportPayload = {
  accountId: string;
  fileName: string;
  keepBalance: boolean;
  // Nomes, sem o #: a API cria as que ainda não existem
  tags: string[];
  rows: ImportPayloadRow[];
};

export type ImportResult = {
  id: string;
  fileName: string;
  account: { id: string; name: string };
  transactionCount: number;
  // Centavos sem sinal
  income: number;
  expense: number;
  // Somado ao saldo inicial; 0 sem "Manter o saldo atual"
  balanceAdjustment: number;
  initialBalance: number;
  balance: number;
};

export type ImportBatch = {
  id: string;
  fileName: string;
  account: { id: string; name: string };
  transactionCount: number;
  remainingCount: number;
  // Período das transações que ainda existem; null com o lote esvaziado
  firstDate: IsoDate | null;
  lastDate: IsoDate | null;
  createdAt: string;
};

export type UndoImportResult = { removedCount: number; initialBalance: number };

export type DuplicateCheckPayload = {
  accountId: string;
  rows: { date: IsoDate; amount: number; description: string }[];
};

export async function checkDuplicates(payload: DuplicateCheckPayload): Promise<number[]> {
  const { data } = await api.post<{ duplicates: number[] }>('/imports/duplicates', payload);
  return data.duplicates;
}

export async function createImport(payload: CreateImportPayload): Promise<ImportResult> {
  const { data } = await api.post<ImportResult>('/imports', payload);
  return data;
}

export async function getImportBatch(id: string): Promise<ImportBatch> {
  const { data } = await api.get<ImportBatch>(`/imports/${id}`);
  return data;
}

export async function undoImport(id: string): Promise<UndoImportResult> {
  const { data } = await api.delete<UndoImportResult>(`/imports/${id}`);
  return data;
}
