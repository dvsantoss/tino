'use client';

import { IMPORT_MESSAGES } from '@repo/shared';
import { useEffect, useId, useRef, useState } from 'react';

import {
  IMPORT_RULES,
  IMPORT_RULES_EXAMPLE,
  importRulesText,
  type RulePart,
} from '@/domains/imports/utils/import-rules';
import { CheckIcon, ChevronDownIcon, CopyIcon } from '@/shared/components/icons';
import { cn } from '@/shared/utils/cn';

const FEEDBACK_MS = 2000;

type CopyState = 'idle' | 'copied' | 'failed';

function Part({ part }: { part: RulePart }) {
  return part.code ? <span className="font-mono text-ink">{part.text}</span> : part.text;
}

// "Como montar o arquivo": recolhível, com o ícone de copiar as regras fora do botão que abre
export function ImportRules({ defaultOpen }: { defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [copy, setCopy] = useState<CopyState>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const contentId = useId();

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copyRules() {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(importRulesText());
      setCopy('copied');
    } catch {
      setCopy('failed');
    }
    timer.current = setTimeout(() => setCopy('idle'), FEEDBACK_MS);
  }

  return (
    <div className="border-t border-line">
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={contentId}
          onClick={() => setOpen((value) => !value)}
          className="focus-ring flex h-12 flex-1 items-center justify-between text-left"
        >
          Como montar o arquivo
          <span className={cn('flex', open && 'rotate-180')}>
            <ChevronDownIcon size={14} strokeWidth={1.8} />
          </span>
        </button>
        <span aria-live="polite" className="type-note text-muted">
          {copy === 'copied' && IMPORT_MESSAGES.rulesCopied}
          {copy === 'failed' && (
            <span className="text-alert">{IMPORT_MESSAGES.rulesCopyFailed}</span>
          )}
        </span>
        <button
          type="button"
          aria-label="Copiar regras"
          title="Copiar regras"
          onClick={() => void copyRules()}
          className="focus-ring flex size-8 flex-none items-center justify-center text-muted hover:text-ink"
        >
          {copy === 'copied' ? (
            <CheckIcon size={15} strokeWidth={1.8} />
          ) : (
            <CopyIcon size={15} strokeWidth={1.6} />
          )}
        </button>
      </div>

      {open && (
        <div id={contentId} className="flex flex-col gap-3.5 py-1">
          <dl className="grid grid-cols-[110px_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-[13px] text-prose">
            {IMPORT_RULES.map((group) => (
              <div key={group.title} className="contents">
                <dt className="type-label pt-0.5">{group.title}</dt>
                <dd className="flex flex-col gap-1.5">
                  {group.items.map((parts, index) => (
                    <span key={index}>
                      {parts.map((part, partIndex) => (
                        <Part key={partIndex} part={part} />
                      ))}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
          <pre className="overflow-x-auto border border-line bg-surface px-3.5 py-3 font-mono text-[12px] leading-[1.7] text-ink">
            {IMPORT_RULES_EXAMPLE}
          </pre>
        </div>
      )}
    </div>
  );
}
