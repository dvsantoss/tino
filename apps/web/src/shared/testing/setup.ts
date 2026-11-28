import { afterEach } from 'vitest';

type DialogMethods = {
  showModal?: (this: HTMLDialogElement) => void;
  close?: (this: HTMLDialogElement) => void;
};

// Só os testes com "// @vitest-environment jsdom" têm DOM; os outros seguem no node
if (typeof window !== 'undefined') {
  const { cleanup } = await import('@testing-library/react');
  afterEach(cleanup);

  // O jsdom não implementa o <dialog> modal: abre e fecha pelo atributo, sem inércia nem foco
  const dialogPrototype = window.HTMLDialogElement.prototype as DialogMethods;
  if (!('showModal' in dialogPrototype)) {
    dialogPrototype.showModal = function showModal(this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    dialogPrototype.close = function close(this: HTMLDialogElement) {
      if (!this.open) return;
      this.removeAttribute('open');
      this.dispatchEvent(new window.Event('close'));
    };
  }
}
