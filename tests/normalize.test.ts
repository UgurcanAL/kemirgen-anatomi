import { describe, expect, it } from 'vitest';
import { aramaAnahtari, eslesir, trKucukHarf, trSirala } from '../src/lib/normalize';

describe('trKucukHarf', () => {
  it('I → ı, İ → i (Türkçe kuralı)', () => {
    expect(trKucukHarf('I')).toBe('ı');
    expect(trKucukHarf('İ')).toBe('i');
  });

  it('varsayılan toLowerCase tuzağına düşmez: "İ" tek karakter "i" olur', () => {
    expect('İ'.toLowerCase()).not.toBe('i'); // i + U+0307 (birleşik nokta)
    expect(trKucukHarf('İ')).toHaveLength(1);
  });
});

describe('aramaAnahtari', () => {
  it.each([
    ['ISIK', 'isik'],
    ['IŞIK', 'isik'],
    ['ışık', 'isik'],
    ['Işık', 'isik'],
    ['İĞNE', 'igne'],
    ['iğne', 'igne'],
    ['ÇÖĞÜŞ', 'cogus'],
    ['çöğüş', 'cogus'],
    ['  çok   boşluk  ', 'cok bosluk'],
  ])('%s → %s', (girdi, beklenen) => {
    expect(aramaAnahtari(girdi)).toBe(beklenen);
  });

  it('ayrık yazılmış (NFD) Türkçe harfleri de tanır', () => {
    const nfd = 'ŞOK'; // S + birleşik çengel = Ş
    expect(aramaAnahtari(nfd)).toBe('sok');
  });

  it('Latince/İngilizce aksanları ve bitişik harfleri açar', () => {
    expect(aramaAnahtari('Æ')).toBe('ae');
    expect(aramaAnahtari('œ')).toBe('oe');
    expect(aramaAnahtari('é')).toBe('e');
  });
});

describe('eslesir', () => {
  it('boş sorgu her şeyle eşleşir', () => {
    expect(eslesir('herhangi', '')).toBe(true);
    expect(eslesir('herhangi', '   ')).toBe(true);
  });

  it('büyük/küçük harf ve Türkçe karakterden bağımsız arar', () => {
    expect(eslesir('Işık', 'isi')).toBe(true);
    expect(eslesir('isik', 'IŞI')).toBe(true);
    expect(eslesir('İğne', 'igne')).toBe(true);
    expect(eslesir('ÇÖĞÜŞ', 'cogus')).toBe(true);
  });

  it('alakasız sorguda eşleşmez', () => {
    expect(eslesir('ışık', 'kemik')).toBe(false);
  });
});

describe('trSirala', () => {
  it('Türkçe alfabe sırasını uygular (c < ç < d, o < ö < p)', () => {
    expect(['d', 'ç', 'c'].sort(trSirala)).toEqual(['c', 'ç', 'd']);
    expect(['p', 'ö', 'o'].sort(trSirala)).toEqual(['o', 'ö', 'p']);
  });
});
