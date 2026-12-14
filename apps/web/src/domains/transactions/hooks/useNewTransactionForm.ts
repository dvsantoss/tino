'use client';

import type { TransactionType } from '@repo/shared';
import { isAxiosError } from 'axios';
import { useState } from 'react';

import { useCreateTransaction } from '@/domains/transactions/hooks/useCreateTransaction';
import {
  toTransactionFormErrors,
  transactionFormSchema,
  type TransactionFormErrors,
  type TransactionFormValues,
} from '@/domains/transactions/schemas/transaction-form.schema';
import { saveLastAccountId } from '@/domains/transactions/utils/default-account';
import { quickDates } from '@/domains/transactions/utils/quick-dates';

const SAVE_ERROR = 'Não foi possível salvar. Tente de novo.';

type UseNewTransactionFormOptions = {
  initialAccountId: string;
  createAnother: boolean;
  onClose: () => void;
  // Chamado depois de salvar com "Criar outra", para voltar o foco ao valor
  onSavedAgain?: () => void;
};

// A API manda a mensagem do campo que recusou (conta arquivada, categoria do tipo errado…)
function apiMessage(error: unknown): string {
  if (!isAxiosError<{ message?: string }>(error)) return SAVE_ERROR;
  const status = error.response?.status;
  const message = error.response?.data?.message;
  return status && status < 500 && message ? message : SAVE_ERROR;
}

export function useNewTransactionForm({
  initialAccountId,
  createAnother,
  onClose,
  onSavedAgain,
}: UseNewTransactionFormOptions) {
  const [values, setValues] = useState<TransactionFormValues>(() => ({
    type: 'EXPENSE',
    amount: '',
    description: '',
    date: quickDates().today,
    accountId: initialAccountId,
    toAccountId: '',
    categoryId: '',
    tags: [],
  }));
  const [errors, setErrors] = useState<TransactionFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const mutation = useCreateTransaction();

  function change<Field extends keyof TransactionFormValues>(
    field: Field,
    value: TransactionFormValues[Field],
  ) {
    setValues((current) => {
      const next = { ...current, [field]: value };
      // Origem igual ao destino não vale: o destino volta a ser escolhido
      if (field === 'accountId' && value === current.toAccountId) next.toAccountId = '';
      return next;
    });
    setSaved(false);
  }

  // A categoria é de um tipo e o destino só existe na transferência: trocar o tipo descarta os dois
  function changeType(type: TransactionType) {
    setValues((current) =>
      current.type === type ? current : { ...current, type, categoryId: '', toAccountId: '' },
    );
    setSaved(false);
  }

  async function submit() {
    if (mutation.isPending) return;
    setSubmitError(null);

    const parsed = transactionFormSchema.safeParse(values);
    if (!parsed.success) {
      setErrors(toTransactionFormErrors(parsed.error));
      setSaved(false);
      return;
    }
    setErrors({});

    try {
      await mutation.mutateAsync(parsed.data);
    } catch (error) {
      setSubmitError(apiMessage(error));
      return;
    }

    saveLastAccountId(parsed.data.accountId);
    if (!createAnother) {
      onClose();
      return;
    }
    // Mantém tipo, contas, data e tags para o próximo lançamento
    setValues((current) => ({ ...current, amount: '', description: '', categoryId: '' }));
    setSaved(true);
    onSavedAgain?.();
  }

  return {
    values,
    errors,
    submitError,
    saved,
    pending: mutation.isPending,
    change,
    changeType,
    submit,
  };
}

export type NewTransactionFormState = ReturnType<typeof useNewTransactionForm>;
