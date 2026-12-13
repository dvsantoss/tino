import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ACCOUNTS_QUERY_KEY } from '@/domains/accounts/hooks/useAccounts';
import {
  createAccount,
  deleteAccount,
  updateAccount,
  type UpdateAccountPayload,
} from '@/domains/accounts/services/accounts';
import { DASHBOARD_QUERY_KEY } from '@/domains/dashboard/hooks/useOverview';

function useInvalidateAccounts() {
  const queryClient = useQueryClient();
  // A visão geral mostra o saldo e a lista de contas
  return () =>
    Promise.all(
      [ACCOUNTS_QUERY_KEY, DASHBOARD_QUERY_KEY].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    );
}

export function useCreateAccount() {
  const invalidate = useInvalidateAccounts();
  return useMutation({ mutationFn: createAccount, onSuccess: invalidate });
}

export function useUpdateAccount() {
  const invalidate = useInvalidateAccounts();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateAccountPayload }) =>
      updateAccount(id, payload),
    onSuccess: invalidate,
  });
}

export function useDeleteAccount() {
  const invalidate = useInvalidateAccounts();
  return useMutation({ mutationFn: deleteAccount, onSuccess: invalidate });
}
