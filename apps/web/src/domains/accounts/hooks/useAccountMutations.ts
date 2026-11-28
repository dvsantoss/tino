import { useMutation, useQueryClient } from '@tanstack/react-query';

import { ACCOUNTS_QUERY_KEY } from '@/domains/accounts/hooks/useAccounts';
import {
  createAccount,
  deleteAccount,
  updateAccount,
  type UpdateAccountPayload,
} from '@/domains/accounts/services/accounts';

function useInvalidateAccounts() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: ACCOUNTS_QUERY_KEY });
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
