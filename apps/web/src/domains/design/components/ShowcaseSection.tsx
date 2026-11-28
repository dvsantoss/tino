import type { ReactNode } from 'react';

type ShowcaseSectionProps = {
  title: string;
  description?: string;
  children: ReactNode;
};

export function ShowcaseSection({ title, description, children }: ShowcaseSectionProps) {
  return (
    <section className="flex flex-col gap-6 border-b border-line px-8 py-7">
      <div className="flex flex-col gap-1">
        <h2 className="type-section-title">{title}</h2>
        {description && <p className="type-note text-muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}
