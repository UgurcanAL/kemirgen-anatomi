import { TODO, type Terim } from './tipler';

export type Yon = 'la-tr' | 'tr-la' | 'la-en';

export interface Soru {
  terimId: string;
  soru: string;
  secenekler: string[];
  dogru: number;
}

export const YON_ADLARI: Record<Yon, string> = {
  'la-tr': 'Latince → Türkçe',
  'tr-la': 'Türkçe → Latince',
  'la-en': 'Latince → İngilizce',
};

function alanlar(yon: Yon): [keyof Terim, keyof Terim] {
  if (yon === 'la-tr') return ['latin', 'tr'];
  if (yon === 'tr-la') return ['tr', 'latin'];
  return ['latin', 'en'];
}

function karistir<T>(dizi: T[], rng: () => number): T[] {
  const a = [...dizi];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
}

/**
 * Çoktan seçmeli sorular üretir. Yanlış seçenekler önce aynı sistemden seçilir.
 * Kaynağı eksik (TODO) alanı olan terimler sınava girmez.
 */
export function sorulariUret(
  terimler: readonly Terim[],
  adet: number,
  yon: Yon,
  rng: () => number = Math.random,
  secenekSayisi = 4,
): Soru[] {
  const [sAlan, cAlan] = alanlar(yon);
  const uygun = terimler.filter(
    (t) => t[sAlan] !== TODO && t[cAlan] !== TODO && String(t[sAlan]) && String(t[cAlan]),
  );
  if (uygun.length < secenekSayisi) return [];

  return karistir(uygun, rng)
    .slice(0, adet)
    .map((t) => {
      const dogruCevap = String(t[cAlan]);
      const ayni = uygun.filter((d) => d.sistem === t.sistem);
      const diger = uygun.filter((d) => d.sistem !== t.sistem);
      const celdiriciler: string[] = [];
      for (const d of [...karistir(ayni, rng), ...karistir(diger, rng)]) {
        const c = String(d[cAlan]);
        if (c !== dogruCevap && !celdiriciler.includes(c)) celdiriciler.push(c);
        if (celdiriciler.length === secenekSayisi - 1) break;
      }
      const secenekler = karistir([dogruCevap, ...celdiriciler], rng);
      return {
        terimId: t.id,
        soru: String(t[sAlan]),
        secenekler,
        dogru: secenekler.indexOf(dogruCevap),
      };
    });
}
