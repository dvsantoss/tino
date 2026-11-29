import { Button } from '@/shared/components/Button';
import { CoinIcon } from '@/shared/components/CoinIcon';
import { PlusIcon } from '@/shared/components/icons';

export function AccountsEmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center gap-5 px-5 py-16 text-center md:px-8">
      <CoinIcon className="size-20 -rotate-12" />
      <h2 className="font-display text-[24px] font-extrabold tracking-[-0.02em]">
        Nenhuma conta por aqui
      </h2>
      <p className="type-body max-w-105 text-prose">
        Cadastre sua conta corrente, poupança, carteira ou cartão para ver seu patrimônio em um só
        lugar.
      </p>
      <Button
        variant="primary"
        size="lg"
        icon={<PlusIcon size={15} strokeWidth={1.8} />}
        onClick={onCreate}
      >
        Nova conta
      </Button>
    </div>
  );
}
