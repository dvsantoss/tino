'use client';

import { useState } from 'react';

import { Button } from '@/shared/components/Button';
import { Dialog } from '@/shared/components/Dialog';

export function DialogDemo() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>Abrir diálogo</Button>
      <Dialog open={open} onClose={() => setOpen(false)} labelledBy="showcase-dialog-title">
        <div className="flex flex-col gap-4 p-6">
          <h2 id="showcase-dialog-title" className="type-section-title">
            Diálogo
          </h2>
          <p className="type-body text-prose">
            O fundo fica inerte, Esc fecha e o foco volta para o botão que abriu.
          </p>
          <div>
            <Button variant="primary" onClick={() => setOpen(false)}>
              Fechar
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
