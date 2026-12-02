import { describe, expect, it } from 'vitest';
import { sorulariUret } from '../src/lib/sinav-uret';
import { TODO } from '../src/lib/tipler';
import { testTerim } from './ornek-veri';

/** Tekrarlanabilir testler için basit tohumlu rastgele sayı üreteci. */
function tohumlu(tohum: number) {
  let s = tohum;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const veri = Array.from({ length: 8 }, (_, i) =>
  testTerim(i + 1, { sistem: i < 4 ? 'iskelet' : 'kas' }),
);

describe('sorulariUret', () => {
  it('istenen sayıda, 4 farklı seçenekli soru üretir', () => {
    const sorular = sorulariUret(veri, 5, 'la-tr', tohumlu(1));
    expect(sorular).toHaveLength(5);
    for (const s of sorular) {
      expect(s.secenekler).toHaveLength(4);
      expect(new Set(s.secenekler).size).toBe(4);
      const terim = veri.find((t) => t.id === s.terimId)!;
      expect(s.soru).toBe(terim.latin);
      expect(s.secenekler[s.dogru]).toBe(terim.tr);
    }
  });

  it('yanlış seçenekleri önce aynı sistemden seçer', () => {
    const [s] = sorulariUret(veri, 1, 'la-tr', tohumlu(7));
    const terim = veri.find((t) => t.id === s!.terimId)!;
    const ayniSistemTr = veri.filter((t) => t.sistem === terim.sistem).map((t) => t.tr);
    for (const sec of s!.secenekler) expect(ayniSistemTr).toContain(sec);
  });

  it('TODO alanlı terimleri sınava almaz', () => {
    const eksikli = [...veri, testTerim(99, { tr: TODO })];
    const sorular = sorulariUret(eksikli, 50, 'la-tr', tohumlu(3));
    expect(sorular.some((s) => s.terimId === 'test-99')).toBe(false);
    expect(sorular.flatMap((s) => s.secenekler)).not.toContain(TODO);
  });

  it('yeterli terim yoksa boş döner', () => {
    expect(sorulariUret(veri.slice(0, 3), 5, 'la-tr')).toEqual([]);
  });
});
