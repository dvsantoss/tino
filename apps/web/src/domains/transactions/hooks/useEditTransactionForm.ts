'use client';

import type { TransactionType } from '@repo/shared';
import { isAxiosError } from 'axios';
import { useState } from 'react';

import { useUpdateTransaction } from '@/domains/transactions/hooks/useUpdateTransaction';
import {
  editTransactionSchema,
  toEditTransactionErrors,
  type EditTransactionErrors,
  type EditTransactionValues,
} from '@/domains/transactions/schemas/edit-transaction.schema';
import type { TransactionDetail } from '@/domains/transactions/services/transactions';
import { digitsToAmount } from '@/shared/utils/amount-input';

export const SAVE_ERROR = 'Não foi possível salvar. Tente de novo.';

// O valor vai sem sinal para o campo: o tipo diz se é despesa ou receita
export function toEditValues(detail: TransactionDetail): EditTransactionValues {
  const transfer = detail.type === 'TRANSFER';
  return {
    type: detail.type,
    amount: digitsToAmount(String(Math.abs(detail.amount))),
    description: detail.description,
    date: detail.date,
    accountId: detail.account.id,
    toAccountId: transfer ? detail.toAccount.id : '',
    categoryId: transfer ? '' : detail.category.id,
    tags: detail.tags.map(({ name }) => name),
    note: detail.note ?? '',
  };
}

function isSame(a: EditTransactionValues, b: EditTransactionValues): boolean {
  return (Object.keys(a) as (keyof EditTransactionValues)[]).every((field) => {
    const [left, right] = [a[field], b[field]];
    // As tags são uma lista: iguais quando têm os mesmos nomes na mesma ordem
    return Array.isArray(left) && Array.isArray(right)
      ? left.join('\n') === right.join('\n')
      : left === right;
  });
}

// A API manda a mensagem do que recusou (conta arquivada, categoria do tipo errado, não encontrada)
function apiMessage(error: unknown): string {
  if (!isAxiosError<{ message?: string }>(error)) return SAVE_ERROR;
  const status = error.response?.status;
  const message = error.response?.data?.message;
  return status && status < 500 && message ? message : SAVE_ERROR;
}

export function useEditTransactionForm(detail: TransactionDetail) {
  // O último detalhe recebido, para notar quando ele é buscado de novo
  const [seen, setSeen] = useState(detail);
  const [initial, setInitial] = useState(() => toEditValues(detail));
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<EditTransactionErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const mutation = useUpdateTransaction(detail.id);
  const isDirty = !isSame(values, initial);

  // Detalhe buscado de novo (outra tela mudou a transação): só substitui o que não foi editado
  if (detail !== seen) {
    setSeen(detail);
    if (!isDirty) {
      const fresh = toEditValues(detail);
      setInitial(fresh);
      setValues(fresh);
    }
  }

  function change<Field extends keyof EditTransactionValues>(
    field: Field,
    value: EditTransactionValues[Field],
  ) {
    setValues((current) => {
      const next = { ...current, [field]: value };
      // Origem igual ao destino não vale: o destino volta a ser escolhido
      if (field === 'accountId' && value === current.toAccountId) next.toAccountId = '';
      return next;
    });
  }

  // A categoria escolhida é de um tipo: trocar o tipo a descarta
  function changeType(type: TransactionType) {
    setValues((current) =>
      current.type === type ? current : { ...current, type, categoryId: '' },
    );
  }

  function reset() {
    setValues(initial);
    setErrors({});
    setSubmitError(null);
  }

  // true quando gravou; o formulário passa a partir do que foi gravado
  async function submit(): Promise<boolean> {
    if (mutation.isPending) return false;
    setSubmitError(null);

    const parsed = editTransactionSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(toEditTransactionErrors(parsed.error));
      return false;
    }
    setErrors({});

    try {
      const saved = await mutation.mutateAsync(parsed.data);
      const fresh = toEditValues(saved);
      setInitial(fresh);
      setValues(fresh);
      return true;
    } catch (error) {
      setSubmitError(apiMessage(error));
      return false;
    }
  }

  return {
    values,
    errors,
    submitError,
    isDirty,
    pending: mutation.isPending,
    change,
    changeType,
    reset,
    submit,
  };
}

export type EditTransactionFormState = ReturnType<typeof useEditTransactionForm>;
