export const SISTEMLER = ['iskelet', 'kas', 'organ', 'diger'] as const;
export const TURLER = ['sican', 'fare', 'ikisi'] as const;
export const DOGRULAMA = ['dogrulandi', 'dogrulanmadi'] as const;

export type Sistem = (typeof SISTEMLER)[number];
export type Tur = (typeof TURLER)[number];
export type Dogrulama = (typeof DOGRULAMA)[number];

/** Kaynağı henüz bilinmeyen alanlar için tek izinli yer tutucu. */
export const TODO = 'TODO: kaynak gerekli';

export interface Terim {
  id: string;
  latin: string;
  tr: string;
  en: string;
  sistem: Sistem;
  bolge: string;
  /** sican: yalnız sıçan · fare: yalnız fare · ikisi: her iki türde ortak */
  tur: Tur;
  aciklama: string;
  /** data/kaynaklar.json içindeki kaynak kimlikleri (en az bir tane). */
  kaynak: string[];
  dogrulama: Dogrulama;
  notlar: string;
}

export interface Kaynak {
  id: string;
  tur: 'terim' | 'model';
  kunye: string;
  url: string;
  lisans: string;
  erisim: string;
  not: string;
}

export interface MeshEslestirme {
  modeller: {
    dosya: string;
    /** mesh adı → terim id */
    eslesmeler: Record<string, string>;
  }[];
}

export const SISTEM_ADLARI: Record<Sistem, string> = {
  iskelet: 'İskelet',
  kas: 'Kas',
  organ: 'Organ',
  diger: 'Diğer',
};

export const TUR_ADLARI: Record<Tur, string> = {
  sican: 'Sıçan',
  fare: 'Fare',
  ikisi: 'Sıçan ve fare',
};
