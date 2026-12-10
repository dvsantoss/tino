import type { ReactNode } from 'react';

import { DialogDemo } from '@/domains/design/components/DialogDemo';
import { ShowcaseSection } from '@/domains/design/components/ShowcaseSection';
import { TabsDemo } from '@/domains/design/components/TabsDemo';
import { Button } from '@/shared/components/Button';
import { CoinIcon } from '@/shared/components/CoinIcon';
import { Input } from '@/shared/components/Input';
import { Label } from '@/shared/components/Label';
import { BrandMark } from '@/shared/components/layout/BrandMark';
import { Money } from '@/shared/components/Money';
import { PasswordInput } from '@/shared/components/PasswordInput';
import { Select } from '@/shared/components/Select';

const plusIcon = (
  <svg
    aria-hidden="true"
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
  >
    <path d="M12 5v14M5 12h14" />
  </svg>
);

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="type-label">{title}</h3>
      {children}
    </div>
  );
}

const MONEY_SAMPLES = [
  { props: { cents: 123456 }, note: 'padrão' },
  {
    props: { cents: 123456, sign: 'always', tone: 'positive' },
    note: 'sign="always" · tone="positive"',
  },
  { props: { cents: -123456, sign: 'always' }, note: 'sign="always", negativo' },
  { props: { cents: -128490, tone: 'alert' }, note: 'tone="alert"' },
  { props: { cents: 3050, withCents: false }, note: 'withCents={false}' },
  { props: { cents: 1714565, withSymbol: false }, note: 'withSymbol={false}' },
  { props: { cents: 0, sign: 'always' }, note: 'zero não tem sinal' },
] as const;

export function ComponentsSection() {
  return (
    <ShowcaseSection
      title="Componentes"
      description="Passe o mouse e navegue com Tab para ver hover e foco."
    >
      <div className="flex flex-col gap-8">
        <Group title="Button">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary" icon={plusIcon}>
              Nova conta
            </Button>
            <Button>Reordenar</Button>
            <Button variant="primary" size="lg">
              Salvar
            </Button>
            <Button size="lg">Cancelar</Button>
            <Button variant="primary" size="xl">
              Criar conta
            </Button>
            <Button variant="primary" disabled>
              Primário desabilitado
            </Button>
            <Button disabled>Secundário desabilitado</Button>
          </div>
        </Group>

        <Group title="Input e Select">
          <div className="grid max-w-[600px] grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Input label="Descrição" placeholder="Ex.: Mercado do mês" />
            <Input label="Valor" defaultValue="12,345" error="Use no máximo duas casas decimais" />
            <Input label="Tags" defaultValue="#viagem" disabled />
            <Select label="Conta" defaultValue="corrente">
              <option value="corrente">Conta corrente</option>
              <option value="digital">Conta digital</option>
              <option value="carteira">Carteira</option>
            </Select>
            <Select label="Repetir" error="Escolha uma frequência" defaultValue="">
              <option value="" disabled>
                Selecione
              </option>
              <option value="mensal">Todo mês</option>
            </Select>
            <Select label="Categoria" disabled defaultValue="lazer">
              <option value="lazer">Lazer</option>
            </Select>
          </div>
        </Group>

        <Group title='Telas de entrada (fieldSize="lg", PasswordInput, BrandMark lg)'>
          <div className="flex max-w-[420px] flex-col gap-4">
            <BrandMark size="lg" />
            <Input label="E-mail" type="email" placeholder="voce@email.com" fieldSize="lg" />
            <PasswordInput
              label="Senha"
              placeholder="••••••••"
              fieldSize="lg"
              hint="De 8 a 64 caracteres, com letra maiúscula, minúscula, número e caractere especial."
            />
            <PasswordInput label="Senha" fieldSize="lg" error="Informe a senha." />
          </div>
        </Group>

        <Group title="Label">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="showcase-label-target">Clique no rótulo</Label>
            <input
              id="showcase-label-target"
              className="focus-ring h-10.5 max-w-[293px] border border-line bg-paper px-3"
              placeholder="O foco vem para cá"
            />
          </div>
        </Group>

        <Group title="CoinIcon">
          <div className="flex flex-wrap items-end gap-6">
            <CoinIcon className="size-30 -rotate-12" />
            <CoinIcon className="size-16" label="Moeda com cifrão" />
            <CoinIcon className="size-8" />
          </div>
        </Group>

        <Group title="Dialog">
          <div>
            <DialogDemo />
          </div>
        </Group>

        <Group title="Tabs">
          <TabsDemo />
        </Group>

        <Group title="Money">
          <ul className="flex flex-col">
            {MONEY_SAMPLES.map(({ props, note }) => (
              <li
                key={note}
                className="flex max-w-[600px] items-baseline justify-between gap-6 border-b border-line py-2.5"
              >
                <code className="type-note text-muted">{note}</code>
                <Money {...props} className="type-data" />
              </li>
            ))}
          </ul>
        </Group>
      </div>
    </ShowcaseSection>
  );
}
