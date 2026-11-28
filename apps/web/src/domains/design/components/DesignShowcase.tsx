import { CategoryPaletteSection } from '@/domains/design/components/CategoryPaletteSection';
import { ColorsSection } from '@/domains/design/components/ColorsSection';
import { ComponentsSection } from '@/domains/design/components/ComponentsSection';
import { TypographySection } from '@/domains/design/components/TypographySection';

export function DesignShowcase() {
  return (
    <main className="min-h-screen">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-8 py-3.5">
        <h1 className="type-page-title">Design</h1>
        <span className="type-note text-muted">Só em desenvolvimento</span>
      </header>
      <ColorsSection />
      <CategoryPaletteSection />
      <TypographySection />
      <ComponentsSection />
    </main>
  );
}
