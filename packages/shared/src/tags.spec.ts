import { describe, expect, it } from 'vitest';

import { formatTag, normalizeTagName, TAG_MESSAGES, tagKey } from './tags.ts';

describe('normalizeTagName', () => {
  it('tira o # do começo e os espaços das pontas', () => {
    expect(normalizeTagName('  #viagem-recife ')).toBe('viagem-recife');
    expect(normalizeTagName('##viagem')).toBe('viagem');
  });

  it('troca espaços internos por hífen', () => {
    expect(normalizeTagName('viagem  recife')).toBe('viagem-recife');
  });

  it('guarda maiúsculas e acentos como digitados', () => {
    expect(normalizeTagName('São-Paulo')).toBe('São-Paulo');
    expect(normalizeTagName('Ano2026')).toBe('Ano2026');
  });

  it('recusa vazio, símbolos e mais de 30 caracteres', () => {
    expect(normalizeTagName('')).toBeNull();
    expect(normalizeTagName('#')).toBeNull();
    expect(normalizeTagName('viagem!')).toBeNull();
    expect(normalizeTagName('a_b')).toBeNull();
    expect(normalizeTagName('a'.repeat(30))).toBe('a'.repeat(30));
    expect(normalizeTagName('a'.repeat(31))).toBeNull();
  });
});

describe('tagKey', () => {
  it('ignora maiúsculas e acentos', () => {
    expect(tagKey('Viágem')).toBe('viagem');
    expect(tagKey('SÃO-paulo')).toBe('sao-paulo');
    expect(tagKey('Ação')).toBe(tagKey('acao'));
  });
});

describe('formatTag', () => {
  it('exibe com #', () => {
    expect(formatTag('viagem')).toBe('#viagem');
    expect(TAG_MESSAGES.nameTaken('viagem')).toBe('Já existe a tag #viagem.');
  });
});
