import {
  DOGRULAMA,
  SISTEMLER,
  TURLER,
  type Kaynak,
  type MeshEslestirme,
  type Terim,
} from './tipler';

const ID_DESENI = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TARIH_DESENI = /^\d{4}-\d{2}-\d{2}$/;

const METIN_ALANLARI = ['id', 'latin', 'tr', 'en', 'bolge', 'aciklama', 'notlar'] as const;

function metinMi(v: unknown): v is string {
  return typeof v === 'string';
}

/** Terim listesini denetler; hata yoksa boş dizi döner. */
export function terimleriDogrula(veri: unknown, kaynaklar: readonly Kaynak[]): string[] {
  const hatalar: string[] = [];
  if (!Array.isArray(veri)) return ['terimler.json bir dizi olmalı.'];

  const kaynakIdleri = new Set(kaynaklar.map((k) => k.id));
  const gorulen = new Set<string>();

  veri.forEach((ham, i) => {
    const yer = `terim[${i}]`;
    if (typeof ham !== 'object' || ham === null) {
      hatalar.push(`${yer}: nesne olmalı.`);
      return;
    }
    const t = ham as Record<string, unknown>;
    const ad = metinMi(t.id) ? `${yer} (${t.id})` : yer;

    for (const alan of METIN_ALANLARI) {
      if (!metinMi(t[alan])) hatalar.push(`${ad}: "${alan}" metin olmalı.`);
    }
    for (const alan of ['id', 'latin', 'tr', 'en', 'bolge'] as const) {
      if (metinMi(t[alan]) && t[alan].trim() === '') hatalar.push(`${ad}: "${alan}" boş olamaz.`);
    }
    if (metinMi(t.id)) {
      if (!ID_DESENI.test(t.id)) hatalar.push(`${ad}: id yalnızca a-z, 0-9 ve tire içermeli.`);
      if (gorulen.has(t.id)) hatalar.push(`${ad}: tekrarlı id.`);
      gorulen.add(t.id);
    }
    if (!(SISTEMLER as readonly unknown[]).includes(t.sistem))
      hatalar.push(`${ad}: "sistem" şunlardan biri olmalı: ${SISTEMLER.join(', ')}.`);
    if (!(TURLER as readonly unknown[]).includes(t.tur))
      hatalar.push(`${ad}: "tur" şunlardan biri olmalı: ${TURLER.join(', ')}.`);
    if (!(DOGRULAMA as readonly unknown[]).includes(t.dogrulama))
      hatalar.push(`${ad}: "dogrulama" şunlardan biri olmalı: ${DOGRULAMA.join(', ')}.`);

    if (!Array.isArray(t.kaynak) || t.kaynak.length === 0) {
      hatalar.push(`${ad}: "kaynak" en az bir kaynak kimliği içeren dizi olmalı.`);
    } else {
      for (const k of t.kaynak) {
        if (!metinMi(k) || !kaynakIdleri.has(k))
          hatalar.push(`${ad}: bilinmeyen kaynak "${String(k)}" (data/kaynaklar.json'a ekleyin).`);
      }
    }

    // Uzman onayı izlenebilir olmalı: kim, ne zaman.
    if (t.dogrulama === 'dogrulandi' && metinMi(t.notlar) && !/dogrulayan:/i.test(t.notlar))
      hatalar.push(`${ad}: "dogrulandi" için notlar alanına "dogrulayan: <uzman>, <tarih>" yazın.`);
  });

  return hatalar;
}

export function kaynaklariDogrula(veri: unknown): string[] {
  const hatalar: string[] = [];
  if (!Array.isArray(veri)) return ['kaynaklar.json bir dizi olmalı.'];
  const gorulen = new Set<string>();
  veri.forEach((ham, i) => {
    const k = (ham ?? {}) as Record<string, unknown>;
    const ad = `kaynak[${i}]${metinMi(k.id) ? ` (${k.id})` : ''}`;
    for (const alan of ['id', 'kunye', 'url', 'lisans', 'erisim', 'not'] as const) {
      if (!metinMi(k[alan])) hatalar.push(`${ad}: "${alan}" metin olmalı.`);
    }
    if (metinMi(k.id)) {
      if (!ID_DESENI.test(k.id)) hatalar.push(`${ad}: geçersiz id.`);
      if (gorulen.has(k.id)) hatalar.push(`${ad}: tekrarlı id.`);
      gorulen.add(k.id);
    }
    if (metinMi(k.kunye) && k.kunye.trim() === '') hatalar.push(`${ad}: künye boş olamaz.`);
    if (k.tur !== 'terim' && k.tur !== 'model') hatalar.push(`${ad}: "tur" terim | model olmalı.`);
    if (metinMi(k.erisim) && !TARIH_DESENI.test(k.erisim))
      hatalar.push(`${ad}: "erisim" YYYY-AA-GG biçiminde olmalı.`);
    if (metinMi(k.url) && k.url !== '' && !k.url.startsWith('https://'))
      hatalar.push(`${ad}: url https:// ile başlamalı.`);
    // Model lisansı zorunlu ve yalnızca izinli lisanslar.
    if (k.tur === 'model' && metinMi(k.lisans) && !IZINLI_MODEL_LISANSLARI.includes(k.lisans))
      hatalar.push(
        `${ad}: model lisansı "${k.lisans}" izinli değil (${IZINLI_MODEL_LISANSLARI.join(', ')}).`,
      );
  });
  return hatalar;
}

/** Değiştirmeye (mesh ayırma, sıkıştırma) izin veren lisanslar. ND lisanslar bilinçli olarak yok. */
// CC-BY-SA-4.0: kullanıcı Digimouse için onayladı (2026-12-03); türetilen model dosyası da CC BY-SA 4.0.
export const IZINLI_MODEL_LISANSLARI = ['CC0-1.0', 'CC-BY-4.0', 'CC-BY-NC-4.0', 'CC-BY-SA-4.0'];

export function eslestirmeyiDogrula(veri: unknown, terimler: readonly Terim[]): string[] {
  const hatalar: string[] = [];
  const e = veri as MeshEslestirme;
  if (!e || !Array.isArray(e.modeller)) return ['mesh-eslestirme.json: "modeller" dizisi yok.'];
  const idler = new Set(terimler.map((t) => t.id));
  for (const m of e.modeller) {
    if (!metinMi(m.dosya) || !m.dosya.endsWith('.glb')) {
      hatalar.push(`model "${String(m.dosya)}": dosya .glb olmalı.`);
    }
    for (const [mesh, id] of Object.entries(m.eslesmeler ?? {})) {
      if (!idler.has(id))
        hatalar.push(`${m.dosya}: mesh "${mesh}" var olmayan terime bağlı: "${id}".`);
    }
  }
  return hatalar;
}
