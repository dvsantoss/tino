import { describe, expect, it } from 'vitest';

import { existingSpelling, MAX_SUGGESTIONS, tagOptions } from '@/domains/tags/utils/tag-options';

const TAGS = [{ name: 'Viagem-Recife' }, { name: 'namorada' }, { name: 'trabalho' }];

describe('tagOptions', () => {
  it('sem texto, sugere as tags na ordem de uso', () => {
    expect(tagOptions('', TAGS, [])).toEqual([
      { kind: 'existing', name: 'Viagem-Recife' },
      { kind: 'existing', name: 'namorada' },
      { kind: 'existing', name: 'trabalho' },
    ]);
  });

  it('acha sem diferenciar maiúsculas, acentos, # e espaços', () => {
    expect(tagOptions('#viágem rec', TAGS, [])).toEqual([
      { kind: 'existing', name: 'Viagem-Recife' },
      { kind: 'create', name: 'viágem-rec' },
    ]);
    expect(tagOptions('NAMO', TAGS, [])[0]).toEqual({ kind: 'existing', name: 'namorada' });
  });

  it('não sugere as já escolhidas', () => {
    expect(tagOptions('', TAGS, ['NAMORADA']).map(({ name }) => name)).toEqual([
      'Viagem-Recife',
      'trabalho',
    ]);
  });

  it('só oferece criar quando o nome é válido e não existe', () => {
    expect(tagOptions('trabalho', TAGS, [])).toEqual([{ kind: 'existing', name: 'trabalho' }]);
    expect(tagOptions('Trabálho', TAGS, [])).toEqual([{ kind: 'existing', name: 'trabalho' }]);
    expect(tagOptions('casa!', TAGS, [])).toEqual([]);
    expect(tagOptions('casa', TAGS, ['casa'])).toEqual([]);
  });

  it(`mostra até ${MAX_SUGGESTIONS} sugestões`, () => {
    const many = Array.from({ length: 12 }, (_, index) => ({ name: `tag${index}` }));
    expect(tagOptions('tag', many, [])).toHaveLength(MAX_SUGGESTIONS + 1);
  });
});

describe('existingSpelling', () => {
  it('usa a grafia guardada quando o nome já existe', () => {
    expect(existingSpelling('viagem-recife', TAGS)).toBe('Viagem-Recife');
    expect(existingSpelling('casa', TAGS)).toBe('casa');
  });
});
