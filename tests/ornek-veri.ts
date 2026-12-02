import type { Kaynak, Terim } from '../src/lib/tipler';

/**
 * YALNIZCA TEST İÇİN yapay veri. Gerçek anatomi terimi değildir; sitede kullanılmaz.
 */
export const testKaynak: Kaynak = {
  id: 'test-kaynak',
  tur: 'terim',
  kunye: 'Test künyesi',
  url: '',
  lisans: '',
  erisim: '2026-01-01',
  not: '',
};

export function testTerim(no: number, ek: Partial<Terim> = {}): Terim {
  return {
    id: `test-${no}`,
    latin: `Latin${no}`,
    tr: `Türkçe${no}`,
    en: `English${no}`,
    sistem: 'iskelet',
    bolge: 'bolge-a',
    tur: 'ikisi',
    aciklama: '',
    kaynak: ['test-kaynak'],
    dogrulama: 'dogrulanmadi',
    notlar: '',
    ...ek,
  };
}
