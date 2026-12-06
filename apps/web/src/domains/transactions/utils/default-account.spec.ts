// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';

import {
  activeAccountsInOrder,
  LAST_ACCOUNT_STORAGE_KEY,
  readLastAccountId,
  saveLastAccountId,
  suggestAccountId,
} from '@/domains/transactions/utils/default-account';
import { account } from '@/shared/testing/fixtures';

const CARD = account({ id: 'card', name: 'Cartão principal', type: 'CREDIT_CARD' });
const CHECKING = account({ id: 'checking', name: 'Conta corrente' });
const OLD = account({ id: 'old', name: 'Antiga', archived: true });
const ACCOUNTS = [CARD, OLD, CHECKING];

describe('default-account', () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it('lista as ativas na ordem da tela de Contas', () => {
    expect(activeAccountsInOrder(ACCOUNTS).map(({ id }) => id)).toEqual(['checking', 'card']);
  });

  it('sugere a última usada se ela continua ativa', () => {
    expect(suggestAccountId(ACCOUNTS, 'card')).toBe('card');
  });

  it('cai na primeira ativa sem última, com a última arquivada ou que não existe mais', () => {
    expect(suggestAccountId(ACCOUNTS, null)).toBe('checking');
    expect(suggestAccountId(ACCOUNTS, 'old')).toBe('checking');
    expect(suggestAccountId(ACCOUNTS, 'deleted')).toBe('checking');
  });

  it('não sugere nada sem conta ativa', () => {
    expect(suggestAccountId([OLD], null)).toBe('');
  });

  it('guarda e lê a última conta no navegador', () => {
    expect(readLastAccountId()).toBeNull();
    saveLastAccountId('card');
    expect(window.localStorage.getItem(LAST_ACCOUNT_STORAGE_KEY)).toBe('card');
    expect(readLastAccountId()).toBe('card');
  });
});
