import { eslesir, trSirala } from './normalize';
import type { Sistem, Terim, Tur } from './tipler';

export interface Filtre {
  sorgu: string;
  sistem: Sistem | '';
  bolge: string;
  /** '' = hepsi. 'sican' seçilince "ikisi" (ortak) terimler de gelir. */
  tur: Exclude<Tur, 'ikisi'> | '';
}

export const BOS_FILTRE: Filtre = { sorgu: '', sistem: '', bolge: '', tur: '' };

export function filtrele(terimler: readonly Terim[], f: Filtre): Terim[] {
  return terimler
    .filter((t) => (f.sistem ? t.sistem === f.sistem : true))
    .filter((t) => (f.bolge ? t.bolge === f.bolge : true))
    .filter((t) => (f.tur ? t.tur === f.tur || t.tur === 'ikisi' : true))
    .filter(
      (t) =>
        eslesir(t.latin, f.sorgu) ||
        eslesir(t.tr, f.sorgu) ||
        eslesir(t.en, f.sorgu) ||
        eslesir(t.bolge, f.sorgu),
    )
    .sort((a, b) => trSirala(a.latin, b.latin));
}

export function bolgeler(terimler: readonly Terim[]): string[] {
  return [...new Set(terimler.map((t) => t.bolge))].sort(trSirala);
}
