/**
 * Yalnızca bu cihazdaki tarayıcıda (localStorage) saklanan veriler.
 * Hiçbir veri sunucuya gönderilmez. Kişisel bilgi (ad, e-posta vb.) saklanmaz.
 */
const ON_EK = 'kemirgen-anatomi:v1:';

export interface SinavSonucu {
  tarih: string;
  yon: string;
  dogru: number;
  toplam: number;
}

export interface Tercihler {
  diller: { tr: boolean; la: boolean; en: boolean };
}

const VARSAYILAN_TERCIH: Tercihler = { diller: { tr: true, la: true, en: true } };

function oku<T>(anahtar: string, varsayilan: T): T {
  try {
    const ham = localStorage.getItem(ON_EK + anahtar);
    return ham ? (JSON.parse(ham) as T) : varsayilan;
  } catch {
    return varsayilan;
  }
}

function yaz(anahtar: string, deger: unknown): void {
  try {
    localStorage.setItem(ON_EK + anahtar, JSON.stringify(deger));
  } catch {
    // Gizli sekme veya dolu depolama: sessizce geç, site çalışmaya devam eder.
  }
}

export const depo = {
  tercihler: (): Tercihler => ({ ...VARSAYILAN_TERCIH, ...oku('tercihler', VARSAYILAN_TERCIH) }),
  tercihleriKaydet: (t: Tercihler) => yaz('tercihler', t),

  sinavSonuclari: (): SinavSonucu[] => oku<SinavSonucu[]>('sinav', []),
  sinavSonucuEkle: (s: SinavSonucu) => yaz('sinav', [s, ...depo.sinavSonuclari()].slice(0, 20)),

  bilinenKartlar: (): string[] => oku<string[]>('kartlar', []),
  bilinenKartlariKaydet: (idler: string[]) => yaz('kartlar', idler),

  /** "Verilerimi sil": bu siteye ait her şeyi kaldırır. */
  hepsiniSil: () => {
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith(ON_EK))
        .forEach((k) => localStorage.removeItem(k));
    } catch {
      /* yok say */
    }
  },
};
