import { describe, expect, it } from 'vitest';

import {
  isApplePlatform,
  isSaveShortcut,
  saveShortcutLabel,
} from '@/domains/transactions/utils/shortcut-label';

function nav(platform: string, uaPlatform?: string) {
  return {
    platform,
    userAgentData: uaPlatform ? { platform: uaPlatform } : undefined,
  } as unknown as Navigator;
}

describe('shortcut-label', () => {
  it('mostra ⌘ no Mac e Ctrl nos outros sistemas', () => {
    expect(saveShortcutLabel(nav('MacIntel'))).toBe('⌘↵');
    expect(saveShortcutLabel(nav('Linux x86_64'))).toBe('Ctrl ↵');
    expect(saveShortcutLabel(nav('Win32'))).toBe('Ctrl ↵');
  });

  it('prefere o userAgentData quando existe', () => {
    expect(isApplePlatform(nav('', 'macOS'))).toBe(true);
    expect(isApplePlatform(nav('MacIntel', 'Windows'))).toBe(false);
  });

  it('reconhece ⌘↵ e Ctrl+↵, não o Enter sozinho', () => {
    expect(isSaveShortcut({ key: 'Enter', metaKey: true, ctrlKey: false })).toBe(true);
    expect(isSaveShortcut({ key: 'Enter', metaKey: false, ctrlKey: true })).toBe(true);
    expect(isSaveShortcut({ key: 'Enter', metaKey: false, ctrlKey: false })).toBe(false);
    expect(isSaveShortcut({ key: 'n', metaKey: true, ctrlKey: false })).toBe(false);
  });
});
