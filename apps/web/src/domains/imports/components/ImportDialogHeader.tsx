import { Fragment, type Ref } from 'react';

import type { WizardStep } from '@/domains/imports/utils/import-wizard';
import { CheckIcon, CloseIcon } from '@/shared/components/icons';
import { cn } from '@/shared/utils/cn';

const STEPS: { step: WizardStep; label: string }[] = [
  { step: 'file', label: 'Arquivo' },
  { step: 'review', label: 'Conferir' },
  { step: 'result', label: 'Pronto' },
];

type ImportDialogHeaderProps = {
  titleId: string;
  step: WizardStep;
  onClose: () => void;
  closeDisabled?: boolean;
  titleRef?: Ref<HTMLHeadingElement>;
};

// Desktop: título e "×"; celular: "×" · "Importar"; as etapas embaixo nos dois
export function ImportDialogHeader({
  titleId,
  step,
  onClose,
  closeDisabled,
  titleRef,
}: ImportDialogHeaderProps) {
  const current = STEPS.findIndex((item) => item.step === step);

  return (
    <div className="flex items-start justify-between gap-4 border-b border-line px-5 pt-3 pb-4 max-md:flex-col md:px-7 md:py-5">
      <div className="flex w-full flex-col gap-3.5">
        <div className="grid grid-cols-[44px_1fr_44px] items-center md:block">
          <button
            type="button"
            aria-label="Fechar"
            disabled={closeDisabled}
            onClick={onClose}
            className="focus-ring flex size-11 items-center md:hidden"
          >
            <CloseIcon size={16} strokeWidth={1.8} />
          </button>
          <h2
            id={titleId}
            ref={titleRef}
            tabIndex={-1}
            className="type-section-title text-center outline-none md:text-left md:text-[22px]"
          >
            <span className="md:hidden">Importar</span>
            <span className="max-md:hidden">Importar transações</span>
          </h2>
        </div>
        <ol aria-label="Etapas da importação" className="flex flex-wrap items-center gap-3">
          {STEPS.map((item, index) => (
            <Fragment key={item.step}>
              {index > 0 && (
                <li aria-hidden="true" className="font-mono text-mist">
                  →
                </li>
              )}
              <li
                aria-current={index === current ? 'step' : undefined}
                className="flex items-center gap-2"
              >
                <span
                  className={cn(
                    'flex size-6 items-center justify-center font-mono text-[12px]',
                    index <= current ? 'bg-ink text-paper' : 'border border-line text-muted',
                  )}
                >
                  {index < current ? (
                    <>
                      <CheckIcon size={12} strokeWidth={2.6} />
                      <span className="sr-only">concluída:</span>
                    </>
                  ) : (
                    index + 1
                  )}
                </span>
                <span className={index <= current ? 'text-ink' : 'text-muted'}>{item.label}</span>
              </li>
            </Fragment>
          ))}
        </ol>
      </div>
      <button
        type="button"
        aria-label="Fechar"
        disabled={closeDisabled}
        onClick={onClose}
        className="focus-ring flex size-9 flex-none items-center justify-center max-md:hidden"
      >
        <CloseIcon size={16} strokeWidth={1.8} />
      </button>
    </div>
  );
}
