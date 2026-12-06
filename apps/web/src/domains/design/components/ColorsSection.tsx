import { CssVariableValue } from '@/domains/design/components/CssVariableValue';
import { ShowcaseSection } from '@/domains/design/components/ShowcaseSection';

// A classe fica escrita por extenso para o Tailwind encontrá-la e gerar a variável
const COLOR_TOKENS = [
  {
    name: 'Tinta',
    variable: '--color-ink',
    swatch: 'bg-ink',
    use: 'Texto principal, botão primário',
  },
  {
    name: 'Papel',
    variable: '--color-paper',
    swatch: 'bg-paper',
    use: 'Fundo da página e dos campos',
  },
  { name: 'Névoa', variable: '--color-mist', swatch: 'bg-mist', use: 'Borda tracejada' },
  {
    name: 'Cinza de apoio',
    variable: '--color-muted',
    swatch: 'bg-muted',
    use: 'Rótulos e textos secundários',
  },
  {
    name: 'Texto corrido',
    variable: '--color-prose',
    swatch: 'bg-prose',
    use: 'Subitens e textos de apoio',
  },
  { name: 'Linha', variable: '--color-line', swatch: 'bg-line', use: 'Bordas e divisórias de 1px' },
  {
    name: 'Positivo',
    variable: '--color-positive',
    swatch: 'bg-positive',
    use: 'Receitas e variações boas',
  },
  {
    name: 'Alerta',
    variable: '--color-alert',
    swatch: 'bg-alert',
    use: 'Estouro, saldo negativo, erro',
  },
  {
    name: 'Superfície',
    variable: '--color-surface',
    swatch: 'bg-surface',
    use: 'Rodapé de diálogo, linha selecionada',
  },
  {
    name: 'Superfície ativa',
    variable: '--color-surface-active',
    swatch: 'bg-surface-active',
    use: 'Item ativo do menu, trilho',
  },
  {
    name: 'Atenção',
    variable: '--color-caution',
    swatch: 'bg-caution',
    use: 'Orçamento perto do limite',
  },
] as const;

export function ColorsSection() {
  return (
    <ShowcaseSection title="Cores" description="Hex lido do CSS aplicado na página.">
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-px border border-line bg-line">
        {COLOR_TOKENS.map((token) => (
          <li key={token.variable} className="flex items-center gap-3 bg-paper p-4">
            <span
              aria-hidden="true"
              className={`size-10 flex-none border border-line ${token.swatch}`}
            />
            <span className="flex min-w-0 flex-col">
              <span>{token.name}</span>
              <span className="type-data">
                <CssVariableValue name={token.variable} />
              </span>
              <span className="type-note text-muted">{token.variable}</span>
              <span className="type-note text-muted">{token.use}</span>
            </span>
          </li>
        ))}
      </ul>
    </ShowcaseSection>
  );
}
