import Link from 'next/link';

import { CoinIcon } from '@/shared/components/CoinIcon';
import { BrandMark } from '@/shared/components/layout/BrandMark';
import { cn } from '@/shared/utils/cn';

const PAGE_GUTTER = 'px-[clamp(20px,4vw,32px)]';

// Mesmas cores do Button, na altura de 44px do artboard (Button é <button>, aqui são links)
const ACTION_CLASSES = 'focus-ring inline-flex h-11 items-center gap-2 border px-4.5';
const PRIMARY_ACTION = 'border-ink bg-ink text-paper';
const SECONDARY_ACTION = 'border-line bg-paper text-ink hover:bg-surface';

const GUIDE_LINES = ['top-[22%]', 'top-1/2', 'top-[78%]'];

export function NotFoundScreen() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header
        className={cn(
          'flex items-center justify-between gap-3 border-b border-line py-4.5',
          PAGE_GUTTER,
        )}
      >
        <Link href="/" aria-label="tino, ir para a visão geral" className="focus-ring">
          <BrandMark />
        </Link>
        <span className="type-label">Erro 404</span>
      </header>

      <main
        className={cn(
          'flex flex-1 items-center justify-center py-[clamp(32px,6vw,64px)]',
          PAGE_GUTTER,
        )}
      >
        <div className="flex w-full max-w-190 flex-col items-center gap-7 text-center">
          <div className="relative flex w-full justify-center">
            {GUIDE_LINES.map((top) => (
              <div
                key={top}
                aria-hidden="true"
                className={cn('absolute inset-x-0 border-t border-dashed border-line', top)}
              />
            ))}
            <div
              role="img"
              aria-label="404"
              className="relative flex items-center gap-[0.04em] font-display text-[clamp(120px,24vw,260px)] leading-none font-extrabold tracking-[-0.04em]"
            >
              <span aria-hidden="true">4</span>
              <span className="block size-[0.78em] flex-none -rotate-12 [perspective:600px]">
                <CoinIcon className="block size-full animate-coin-spin motion-reduce:animate-none" />
              </span>
              <span aria-hidden="true">4</span>
            </div>
          </div>

          <div className="flex flex-col items-center gap-3">
            <h1 className="type-page-title text-[clamp(28px,4vw,40px)]">
              Essa página não está no extrato
            </h1>
            <p className="max-w-115 leading-[1.6] text-prose">
              O endereço que você abriu não existe ou mudou de lugar. Fica tranquilo: seu dinheiro
              continua exatamente onde estava.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            <Link href="/" className={cn(ACTION_CLASSES, PRIMARY_ACTION)}>
              Voltar para a visão geral
            </Link>
            <Link href="/transacoes" className={cn(ACTION_CLASSES, SECONDARY_ACTION)}>
              Ver transações
            </Link>
          </div>

          <div className="flex flex-wrap justify-center border border-line">
            <span className="type-note px-3.5 py-2 text-muted">SALDO DESTA PÁGINA</span>
            <span className="type-data border-l border-line px-3.5 py-2">R$ 0,00</span>
          </div>
        </div>
      </main>

      <footer
        className={cn(
          'flex flex-wrap justify-between gap-2 border-t border-line py-4',
          PAGE_GUTTER,
        )}
      >
        <span className="type-note text-muted">tino · código 404</span>
        <Link href="/" className="type-note focus-ring text-muted underline">
          Precisa de ajuda? Volte ao início <span aria-hidden="true">→</span>
        </Link>
      </footer>
    </div>
  );
}
