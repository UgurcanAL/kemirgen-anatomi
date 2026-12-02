import { describe, expect, it } from 'vitest';
import { BOS_FILTRE, bolgeler, filtrele } from '../src/lib/filtre';
import { testTerim } from './ornek-veri';

const veri = [
  testTerim(1, { tur: 'sican', sistem: 'kas', tr: 'Işık' }),
  testTerim(2, { tur: 'fare', bolge: 'bolge-b' }),
  testTerim(3, { tur: 'ikisi' }),
];

describe('filtrele', () => {
  it('filtre yoksa hepsini döndürür', () => {
    expect(filtrele(veri, BOS_FILTRE)).toHaveLength(3);
  });

  it('tür=sican ortak (ikisi) terimleri de getirir, fareyi getirmez', () => {
    const ids = filtrele(veri, { ...BOS_FILTRE, tur: 'sican' }).map((t) => t.id);
    expect(ids).toEqual(['test-1', 'test-3']);
  });

  it('sistem ve bölge filtreleri çalışır', () => {
    expect(filtrele(veri, { ...BOS_FILTRE, sistem: 'kas' }).map((t) => t.id)).toEqual(['test-1']);
    expect(filtrele(veri, { ...BOS_FILTRE, bolge: 'bolge-b' }).map((t) => t.id)).toEqual([
      'test-2',
    ]);
  });

  it('arama Türkçe karakterden bağımsızdır', () => {
    expect(filtrele(veri, { ...BOS_FILTRE, sorgu: 'ISIK' }).map((t) => t.id)).toEqual(['test-1']);
  });
});

describe('bolgeler', () => {
  it('tekil ve sıralı bölge listesi verir', () => {
    expect(bolgeler(veri)).toEqual(['bolge-a', 'bolge-b']);
  });
});
