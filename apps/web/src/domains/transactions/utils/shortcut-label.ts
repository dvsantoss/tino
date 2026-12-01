type NavigatorWithPlatform = Navigator & { userAgentData?: { platform?: string } };

export function isApplePlatform(nav: NavigatorWithPlatform = navigator): boolean {
  const platform = nav.userAgentData?.platform ?? nav.platform;
  return /mac|iphone|ipad/i.test(platform);
}

// Dica do botão Salvar: ⌘ no Mac, Ctrl nos outros sistemas
export function saveShortcutLabel(nav?: NavigatorWithPlatform): string {
  return isApplePlatform(nav) ? '⌘↵' : 'Ctrl ↵';
}

export function isSaveShortcut(event: { key: string; metaKey: boolean; ctrlKey: boolean }) {
  return event.key === 'Enter' && (event.metaKey || event.ctrlKey);
}
