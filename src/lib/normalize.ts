/**
 * Türkçe duyarlı arama normalleştirmesi.
 *
 * 1. NFC'ye getir (ayrık yazılmış aksanları birleştir).
 * 2. toLocaleLowerCase('tr'): I → ı, İ → i (varsayılan toLowerCase "İ"yi "i̇" yapar).
 * 3. Türkçe harfleri aksansız eşine indir: ı→i, ş→s, ğ→g, ç→c, ö→o, ü→u.
 * 4. NFD + birleşik işaretleri sil (Latince/İngilizce aksanlar: é, ä, â …).
 * 5. Latin bitişik harfleri aç (æ→ae, œ→oe), boşlukları sadeleştir.
 *
 * Sonuç: "ISIK", "ışık", "Işık", "isik" aynı anahtara ("isik") iner.
 */
const HARF_ESLE: Record<string, string> = {
  ı: 'i',
  ş: 's',
  ğ: 'g',
  ç: 'c',
  ö: 'o',
  ü: 'u',
  æ: 'ae',
  œ: 'oe',
};

export function trKucukHarf(metin: string): string {
  return metin.normalize('NFC').toLocaleLowerCase('tr-TR');
}

export function aramaAnahtari(metin: string): string {
  return trKucukHarf(metin)
    .replace(/[ışğçöüæœ]/g, (h) => HARF_ESLE[h] ?? h)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Sorgu boşsa her metin eşleşir. */
export function eslesir(metin: string, sorgu: string): boolean {
  const q = aramaAnahtari(sorgu);
  if (q === '') return true;
  return aramaAnahtari(metin).includes(q);
}

/** Türkçe alfabe sırasıyla karşılaştırma (ç, ğ, ı, ö, ş, ü doğru yere girer). */
export const trSirala = new Intl.Collator('tr-TR', { sensitivity: 'base' }).compare;
