import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import manifest from './manifest';

describe('manifest', () => {
  const { icons = [] } = manifest();

  it('lista os ícones de 192 e 512px', () => {
    expect(icons.map((icon) => icon.sizes)).toEqual(['192x192', '512x512']);
  });

  it('aponta para arquivos que existem em public', () => {
    for (const icon of icons) {
      expect(existsSync(join(process.cwd(), 'public', icon.src))).toBe(true);
    }
  });
});
