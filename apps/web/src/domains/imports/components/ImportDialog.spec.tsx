// @vitest-environment jsdom
import { IMPORT_MESSAGES } from '@repo/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AxiosError, type AxiosResponse } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ImportDialog } from '@/domains/imports/components/ImportDialog';
import type { ImportResult } from '@/domains/imports/services/imports';
import { account, category } from '@/shared/testing/fixtures';

const service = vi.hoisted(() => ({
  checkDuplicates: vi.fn(),
  createImport: vi.fn(),
  getImportBatch: vi.fn(),
  undoImport: vi.fn(),
}));
const router = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('@/domains/imports/services/imports', () => service);
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const NUBANK = account({ id: '0192f2c0-0000-7000-8000-000000000001', name: 'Nubank' });
const ARCHIVED = account({
  id: '0192f2c0-0000-7000-8000-000000000002',
  name: 'Antiga',
  archived: true,
});
const CATEGORIES = [
  category({ id: 'food', name: 'Alimentação' }),
  category({ id: 'leisure', name: 'Lazer' }),
  category({ id: 'salary', name: 'Salário', type: 'INCOME' }),
];

const CSV = [
  'data;valor;descricao;categoria;nota',
  '01/11/2026;-68,60;Mercado;Alimentação;',
  '05/11/2026;5000,00;Salário;Salário;',
  '06/11/2026;-30,00;Cinema;;',
  '07/11/2026;0;Zerada;Lazer;',
].join('\n');

const RESULT: ImportResult = {
  id: '0192f2c0-0000-7000-8000-0000000000b1',
  fileName: 'nov.csv',
  account: { id: NUBANK.id, name: 'Nubank' },
  transactionCount: 3,
  income: 500000,
  expense: 9860,
  balanceAdjustment: -490140,
  initialBalance: -490140,
  balance: 120000,
};

function renderDialog({ isDesktop = true } = {}) {
  const onClose = vi.fn();
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={queryClient}>
      <ImportDialog
        open
        onClose={onClose}
        accounts={[NUBANK, ARCHIVED]}
        categories={CATEGORIES}
        knownTags={[]}
        isDesktop={isDesktop}
      />
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), onClose, container: view.container };
}

function fileInput(container: HTMLElement) {
  return container.querySelector<HTMLInputElement>('input[type="file"]')!;
}

function continueButton() {
  return screen.getByRole<HTMLButtonElement>('button', { name: 'Continuar →' });
}

async function goToReview(user: ReturnType<typeof userEvent.setup>, container: HTMLElement) {
  await user.selectOptions(screen.getByLabelText(/Conta/), NUBANK.id);
  await user.upload(fileInput(container), new File([CSV], 'nov.csv', { type: 'text/csv' }));
  await screen.findByText('nov.csv');
  await user.click(continueButton());
  await screen.findByText('Clique em qualquer célula para editar');
}

describe('ImportDialog', () => {
  beforeEach(() => {
    service.checkDuplicates.mockResolvedValue([]);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('etapa 1', () => {
    it('"Continuar" fica desabilitado e o rodapé diz o que falta', async () => {
      const { user, container } = renderDialog();

      expect(continueButton().disabled).toBe(true);
      expect(screen.getByText('Escolha a conta para continuar')).toBeTruthy();
      // Conta arquivada não recebe importação
      expect(screen.queryByRole('option', { name: /Antiga/ })).toBeNull();

      await user.selectOptions(screen.getByLabelText(/Conta/), NUBANK.id);
      expect(screen.getByText('Escolha um arquivo .csv para continuar')).toBeTruthy();

      await user.upload(fileInput(container), new File([CSV], 'nov.csv'));
      expect(await screen.findByText('nov.csv')).toBeTruthy();
      expect(screen.getByText(/4 linhas · separador ;/)).toBeTruthy();
      expect(screen.getByText('4 linhas prontas para conferir')).toBeTruthy();
      expect(continueButton().disabled).toBe(false);
    });

    it('mostra o erro do arquivo e "Escolher outro arquivo" volta à área de arrastar', async () => {
      const { container } = renderDialog();
      // O accept do campo filtraria o .xlsx; arrastar não passa por ele
      const user = userEvent.setup({ applyAccept: false });

      await user.upload(fileInput(container), new File(['x'], 'extrato.xlsx'));

      const alert = await screen.findByRole('alert');
      expect(alert.textContent).toContain('extrato.xlsx');
      expect(alert.textContent).toContain(IMPORT_MESSAGES.fileInvalid);
      await user.click(within(alert).getByRole('button', { name: 'Escolher outro arquivo' }));
      expect(screen.getByText(/escolha no computador/)).toBeTruthy();
    });

    it('recusa o arquivo sem as colunas obrigatórias', async () => {
      const { user, container } = renderDialog();

      await user.upload(fileInput(container), new File(['descricao;nota\nPão;x'], 'a.csv'));

      expect((await screen.findByRole('alert')).textContent).toContain(
        IMPORT_MESSAGES.missingColumns(['data', 'valor']),
      );
    });

    it('"Remover" tira o arquivo escolhido', async () => {
      const { user, container } = renderDialog();
      await user.upload(fileInput(container), new File([CSV], 'nov.csv'));

      await user.click(await screen.findByRole('button', { name: 'Remover' }));

      expect(screen.queryByText('nov.csv')).toBeNull();
    });

    it('baixa o modelo .csv', async () => {
      const createObjectURL = vi.fn(() => 'blob:modelo');
      Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
      const { user } = renderDialog();

      await user.click(screen.getByRole('button', { name: '↓ Baixar modelo .csv' }));

      expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
    });

    it('abre e fecha "Como montar o arquivo"', async () => {
      const { user } = renderDialog();
      const toggle = screen.getByRole('button', { name: 'Como montar o arquivo' });

      expect(toggle.getAttribute('aria-expanded')).toBe('true');
      await user.click(toggle);
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      expect(screen.queryByText('Obrigatórias')).toBeNull();
    });

    it('copia as regras pelo ícone e avisa', async () => {
      const { user } = renderDialog();
      const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();

      await user.click(screen.getByRole('button', { name: 'Copiar regras' }));

      expect(writeText).toHaveBeenCalledWith(expect.stringContaining('data;valor;descricao'));
      expect(await screen.findByText(IMPORT_MESSAGES.rulesCopied)).toBeTruthy();
    });

    it('avisa quando o navegador recusa copiar', async () => {
      const { user } = renderDialog();
      vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('negado'));

      await user.click(screen.getByRole('button', { name: 'Copiar regras' }));

      expect(await screen.findByText(IMPORT_MESSAGES.rulesCopyFailed)).toBeTruthy();
    });
  });

  describe('etapa 2', () => {
    it('mostra o resumo e cada linha com o status', async () => {
      const { user, container } = renderDialog();
      await goToReview(user, container);

      const table = screen.getByRole('table');
      expect(within(table).getAllByRole('row')).toHaveLength(5);
      const row = (line: string) =>
        screen.getByRole('checkbox', { name: `Importar linha ${line}` }).closest('tr')!;
      expect(within(row('04')).getByText('AVISO')).toBeTruthy();
      expect(row('04').textContent).toContain(IMPORT_MESSAGES.categoryRequired);
      expect(within(row('05')).getByText('ERRO')).toBeTruthy();
      expect(within(row('05')).getByText(IMPORT_MESSAGES.amountZero)).toBeTruthy();
      expect(
        screen.getByRole<HTMLInputElement>('checkbox', { name: 'Importar linha 05' }).disabled,
      ).toBe(true);
      expect(screen.getByRole('button', { name: 'Importar 2 transações' })).toBeTruthy();
      expect(screen.getByText('2 linhas ficarão de fora')).toBeTruthy();
      expect(service.checkDuplicates).toHaveBeenCalledWith(
        expect.objectContaining({ accountId: NUBANK.id }),
      );
    });

    it('corrigir a célula torna a linha válida e marcada', async () => {
      const { user, container } = renderDialog();
      await goToReview(user, container);

      await user.click(screen.getByRole('button', { name: 'Valor da linha 05: 0' }));
      const input = screen.getByRole('textbox', { name: 'Valor da linha 05' });
      await user.clear(input);
      await user.type(input, '-12,00{Enter}');

      expect(
        screen.getByRole<HTMLInputElement>('checkbox', { name: 'Importar linha 05' }).checked,
      ).toBe(true);
      expect(screen.getByRole('button', { name: 'Importar 3 transações' })).toBeTruthy();
    });

    it('a categoria para as linhas sem categoria preenche só as que têm aviso', async () => {
      const { user, container } = renderDialog();
      await goToReview(user, container);

      await user.selectOptions(screen.getByLabelText('Despesas sem categoria'), 'leisure');

      expect(
        screen.getByRole<HTMLSelectElement>('combobox', { name: 'Categoria da linha 04' }).value,
      ).toBe('leisure');
      expect(
        screen.getByRole<HTMLSelectElement>('combobox', { name: 'Categoria da linha 02' }).value,
      ).toBe('food');
      expect(screen.getByRole('button', { name: 'Importar 3 transações' })).toBeTruthy();
    });

    it('as abas mostram só as linhas do grupo, com a contagem', async () => {
      service.checkDuplicates.mockResolvedValue([0]);
      const { user, container } = renderDialog();
      await goToReview(user, container);

      expect(await screen.findByText('POSSÍVEL DUPLICADA')).toBeTruthy();
      await user.click(screen.getByRole('tab', { name: /Duplicadas/ }));
      expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(2);

      await user.click(screen.getByRole('tab', { name: /Com problema 2/ }));
      expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(3);
    });

    it('com linhas de fora, pergunta antes de importar e explica por quê', async () => {
      const { user, container } = renderDialog();
      await goToReview(user, container);
      const submit = screen.getByRole('button', { name: 'Importar 2 transações' });

      await user.click(submit);

      const question = screen.getByRole('group', { name: '2 linhas vão ficar de fora' });
      expect(question.textContent).toContain('1 com erro e 1 com aviso');
      expect(service.createImport).not.toHaveBeenCalled();
      const review = within(question).getByRole('button', { name: 'Voltar e revisar' });
      expect(document.activeElement).toBe(review);

      await user.click(review);
      expect(screen.queryByRole('group', { name: /ficar de fora/ })).toBeNull();
      expect(document.activeElement).toBe(
        screen.getByRole('button', { name: 'Importar 2 transações' }),
      );
    });

    it('sem linhas de fora, importa direto', async () => {
      service.createImport.mockResolvedValue(RESULT);
      const { user, container } = renderDialog();
      await goToReview(user, container);
      await user.selectOptions(screen.getByLabelText('Despesas sem categoria'), 'leisure');
      await user.click(screen.getByRole('button', { name: 'Valor da linha 05: 0' }));
      const amount = screen.getByRole('textbox', { name: 'Valor da linha 05' });
      await user.clear(amount);
      await user.type(amount, '-1{Enter}');

      await user.click(screen.getByRole('button', { name: 'Importar 4 transações' }));

      expect(service.createImport).toHaveBeenCalled();
      expect(screen.queryByRole('group', { name: /ficar de fora/ })).toBeNull();
    });

    it('voltar com correções pergunta antes de descartar', async () => {
      const { user, container } = renderDialog();
      await goToReview(user, container);
      await user.click(screen.getByRole('checkbox', { name: 'Importar linha 02' }));

      await user.click(screen.getByRole('button', { name: 'Voltar' }));
      expect(screen.getByText('Descartar as alterações?')).toBeTruthy();
      await user.click(screen.getByRole('button', { name: 'Continuar editando' }));
      expect(screen.getByRole('table')).toBeTruthy();

      await user.click(screen.getByRole('button', { name: 'Voltar' }));
      await user.click(screen.getByRole('button', { name: 'Descartar' }));
      expect(screen.getByText('nov.csv')).toBeTruthy();
      expect(continueButton()).toBeTruthy();
    });

    it('no celular, mostra cartões que abrem para edição', async () => {
      const { user, container } = renderDialog({ isDesktop: false });
      await user.selectOptions(screen.getByLabelText(/Conta/), NUBANK.id);
      await user.upload(fileInput(container), new File([CSV], 'nov.csv'));
      await screen.findByText('nov.csv');
      await user.click(continueButton());

      expect(screen.queryByRole('table')).toBeNull();
      const card = screen.getByText('LINHA 05').closest('li')!;
      await user.click(within(card).getByRole('button', { expanded: false }));
      const amount = within(card).getByLabelText('Valor');
      await user.clear(amount);
      await user.type(amount, '-12,00');
      await user.click(within(card).getByRole('button', { name: 'Concluir edição' }));

      expect(within(card).getByText('VÁLIDA')).toBeTruthy();
    });
  });

  describe('etapa 3', () => {
    it('importa as marcadas, mostra o saldo e leva ao extrato do lote', async () => {
      service.createImport.mockResolvedValue(RESULT);
      const { user, container, onClose } = renderDialog();
      await goToReview(user, container);
      await user.selectOptions(screen.getByLabelText('Despesas sem categoria'), 'leisure');

      await user.click(screen.getByRole('button', { name: 'Importar 3 transações' }));
      await user.click(screen.getByRole('button', { name: 'Importar 3 mesmo assim' }));

      expect(service.createImport).toHaveBeenCalledWith(
        {
          accountId: NUBANK.id,
          fileName: 'nov.csv',
          keepBalance: true,
          tags: [],
          rows: [
            expect.objectContaining({ line: 2, amount: -6860, categoryId: 'food' }),
            expect.objectContaining({ line: 3, amount: 500000, categoryId: 'salary' }),
            expect.objectContaining({ line: 4, date: '2026-11-06', categoryId: 'leisure' }),
          ],
        },
        expect.anything(),
      );
      expect(await screen.findByText('3 transações importadas em Nubank')).toBeTruthy();
      const balance = screen.getByRole('region', { name: 'Saldo' });
      expect(balance.textContent).toContain('Saldo de hoje');
      expect(balance.textContent).toContain('não mudou');
      // Saldo inicial de antes → depois, e o porquê com o total até hoje
      expect(balance.textContent).toMatch(/R\$\s0,00.*−R\$\s4\.901,40/);
      expect(balance.textContent).toContain('somam +R$');
      expect(balance.textContent).toContain('Para não contá-las duas vezes');

      await user.click(screen.getByRole('button', { name: 'Ver no extrato →' }));
      expect(onClose).toHaveBeenCalled();
      expect(router.push).toHaveBeenCalledWith(
        `/transacoes?de=2026-11-01&ate=2026-11-06&importacao=${RESULT.id}`,
      );
    });

    it('na falha, diz que nada foi salvo e "Tentar de novo" reenvia o mesmo lote', async () => {
      service.createImport.mockRejectedValueOnce(
        new AxiosError('400', '400', undefined, undefined, {
          status: 400,
          data: { message: 'Linha 3: Escolha uma categoria de receita.' },
        } as AxiosResponse),
      );
      service.createImport.mockResolvedValueOnce(RESULT);
      const { user, container } = renderDialog();
      await goToReview(user, container);

      await user.click(screen.getByRole('button', { name: 'Importar 2 transações' }));
      await user.click(screen.getByRole('button', { name: 'Importar 2 mesmo assim' }));

      expect(await screen.findByText(IMPORT_MESSAGES.nothingSaved)).toBeTruthy();
      expect(screen.getByText('Linha 3: Escolha uma categoria de receita.')).toBeTruthy();
      await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));

      expect(await screen.findByText('3 transações importadas em Nubank')).toBeTruthy();
      expect(service.createImport.mock.calls[1]?.[0]).toEqual(
        service.createImport.mock.calls[0]?.[0],
      );
    });

    it('desfaz a importação', async () => {
      service.createImport.mockResolvedValue(RESULT);
      service.undoImport.mockResolvedValue({ removedCount: 3, initialBalance: 0 });
      const { user, container } = renderDialog();
      await goToReview(user, container);
      await user.click(screen.getByRole('button', { name: 'Importar 2 transações' }));
      await user.click(screen.getByRole('button', { name: 'Importar 2 mesmo assim' }));

      await user.click(await screen.findByRole('button', { name: 'Desfazer importação' }));

      expect(await screen.findByText('Importação desfeita')).toBeTruthy();
      expect(
        screen.getByText(
          'As 3 transações foram removidas e o saldo inicial da Nubank voltou ao valor anterior.',
        ),
      ).toBeTruthy();
      expect(service.undoImport).toHaveBeenCalledWith(RESULT.id, expect.anything());
      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Importar de novo' })).toBeTruthy(),
      );
    });
  });
});
