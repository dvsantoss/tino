import { useEffect, useMemo, useState } from 'react';

import { checkDuplicates } from '@/domains/imports/services/imports';
import { rowsToCheck, type ReviewedRow } from '@/domains/imports/utils/import-review';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';

const EDIT_DELAY_MS = 400;

export type DuplicateCheck = {
  // Chaves iguais a transações já gravadas na conta
  existingKeys: ReadonlySet<string>;
  // A última conferência falhou: a tela avisa, e a próxima edição tenta de novo
  hasFailed: boolean;
};

type Cache = { scope: string; checked: ReadonlySet<string>; existing: ReadonlySet<string> };

const EMPTY: ReadonlySet<string> = new Set();

// Na entrada da etapa 2, confere todas as linhas; depois, só as chaves novas de cada edição.
// scope (importação e conta) zera o que já foi conferido: outra conta, ou o lote já gravado
export function useDuplicateCheck(
  accountId: string | null,
  scope: string,
  rows: ReviewedRow[],
): DuplicateCheck {
  const [cache, setCache] = useState<Cache>({ scope, checked: EMPTY, existing: EMPTY });
  const [hasFailed, setHasFailed] = useState(false);
  const current = cache.scope === scope ? cache : { scope, checked: EMPTY, existing: EMPTY };

  const pending = useMemo(() => rowsToCheck(rows, current.checked), [rows, current.checked]);
  // A primeira conferência sai na hora; as das edições esperam a digitação parar
  const debounced = useDebouncedValue(pending, current.checked.size === 0 ? 0 : EDIT_DELAY_MS);

  useEffect(() => {
    if (!accountId || debounced.length === 0) return;
    let active = true;
    checkDuplicates({
      accountId,
      rows: debounced.map(({ date, amount, description }) => ({ date, amount, description })),
    })
      .then((indexes) => {
        if (!active) return;
        setHasFailed(false);
        setCache((previous) => {
          const base = previous.scope === scope ? previous : { checked: EMPTY, existing: EMPTY };
          return {
            scope,
            checked: new Set([...base.checked, ...debounced.map((row) => row.key)]),
            existing: new Set([
              ...base.existing,
              ...indexes.flatMap((index) => debounced[index]?.key ?? []),
            ]),
          };
        });
      })
      .catch(() => {
        if (active) setHasFailed(true);
      });
    return () => {
      active = false;
    };
  }, [accountId, scope, debounced]);

  return { existingKeys: current.existing, hasFailed };
}
