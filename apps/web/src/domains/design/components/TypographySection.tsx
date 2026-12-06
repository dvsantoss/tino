import type { ReactNode } from 'react';

import { ShowcaseSection } from '@/domains/design/components/ShowcaseSection';
import { Money } from '@/shared/components/Money';

type TypeSample = { utility: string; spec: string; sample: ReactNode };

const TYPE_SAMPLES: TypeSample[] = [
  {
    utility: 'type-page-title',
    spec: 'Archivo 800 · 26px · −0,03em · 1,05',
    sample: <span className="type-page-title">Visão geral</span>,
  },
  {
    utility: 'type-section-title',
    spec: 'Archivo 700 · 17px · −0,02em · 1,1',
    sample: <span className="type-section-title">Gastos por categoria</span>,
  },
  {
    utility: 'type-figure',
    spec: 'Archivo 800 · −0,03em · tabular · tamanho pela tela',
    sample: <Money cents={1714565} withSymbol={false} className="type-figure text-[52px]" />,
  },
  {
    utility: 'type-body',
    spec: 'Space Grotesk 400 · 14px · 1,55',
    sample: <span className="type-body">Texto das telas, de listas e de formulários.</span>,
  },
  {
    utility: 'type-label',
    spec: 'IBM Plex Mono 500 · 11px · maiúsculo · +0,14em · Cinza de apoio',
    sample: <span className="type-label">Patrimônio líquido</span>,
  },
  {
    utility: 'type-data',
    spec: 'IBM Plex Mono 400 · 13px · tabular',
    sample: <Money cents={624030} className="type-data" />,
  },
  {
    utility: 'type-note',
    spec: 'IBM Plex Mono 400 · 12px · tabular',
    sample: <span className="type-note text-muted">Atualizado há pouco</span>,
  },
];

export function TypographySection() {
  return (
    <ShowcaseSection title="Estilos de texto">
      <dl className="flex flex-col">
        {TYPE_SAMPLES.map(({ utility, spec, sample }) => (
          <div
            key={utility}
            className="grid grid-cols-[minmax(0,1fr)] items-baseline gap-2 border-b border-line py-4 last:border-b-0 md:grid-cols-[280px_minmax(0,1fr)] md:gap-6"
          >
            <dt className="flex flex-col">
              <code className="type-data">{utility}</code>
              <span className="type-note text-muted">{spec}</span>
            </dt>
            <dd>{sample}</dd>
          </div>
        ))}
      </dl>
    </ShowcaseSection>
  );
}
