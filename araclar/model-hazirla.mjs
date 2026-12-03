// Ham modellerden sitede kullanılan GLB dosyalarını üretir.
// Önce: araclar/bosluk-ayir.mjs ile modeller-ham/ara/ altındaki parça dosyaları üretilmiş olmalı
// (komutlar README'deki "3D modelleri yeniden üretme" bölümünde).
// Kullanım: node araclar/model-hazirla.mjs
import { readFileSync, mkdirSync, statSync } from 'node:fs';
import { weld, simplify, dedup, prune } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import { stlOku } from './stl.mjs';
import { glbYaz, ucgenSay, glbIO, sikistir } from './glb-yaz.mjs';
import { semaOrganlar, gozler } from './sema-organlar.mjs';
import { waxholmBeyin } from './waxholm-beyin.mjs';

const HAM = 'modeller-ham';
const ARA = `${HAM}/ara`;
const ZEN = `${HAM}/zenodo/mgraeser-3DAnatomicalRatModel-face987`;
const CIKTI = 'public/modeller';
mkdirSync(CIKTI, { recursive: true });

const binOku = (yol) => {
  const b = readFileSync(yol);
  return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);
};

// Beyin yerleşimi: araclar/beyin-yerlestir.mjs ve deri yükseklik haritasından (README'de açıklandı).
// Beyin x ekseni gövde z eksenine, tek parçalı arka bölüm (beyincik) kaudale bakacak biçimde.
const BEYIN_MERKEZ = [13.5, 6.6, 10.5];
const BEYIN_YER = [28.5, 32, 37.5];
function beyinDonustur(f) {
  const o = new Float32Array(f.length);
  for (let i = 0; i < f.length; i += 3) {
    const x = f[i] - BEYIN_MERKEZ[0],
      y = f[i + 1] - BEYIN_MERKEZ[1],
      z = f[i + 2] - BEYIN_MERKEZ[2];
    o[i] = z + BEYIN_YER[0];
    o[i + 1] = y + BEYIN_YER[1];
    o[i + 2] = -x + BEYIN_YER[2];
  }
  return o;
}

// Kalp/damar ayrımı: ince kesmede (2a-2) kalp+damarlar birlikte, kalın kesmede (2aK-1) yalnız kalp.
function fark(a, b) {
  const anahtar = (f, i) => Array.from(f.subarray(i, i + 9), (v) => v.toFixed(3)).join(',');
  const kume = new Set();
  for (let i = 0; i < b.length; i += 9) kume.add(anahtar(b, i));
  const out = [];
  for (let i = 0; i < a.length; i += 9)
    if (!kume.has(anahtar(a, i))) out.push(...a.subarray(i, i + 9));
  return Float32Array.from(out);
}

const kalp = binOku(`${ARA}/2aK-1.bin`);
/** ad: GLB'deki mesh adı (mesh-eslestirme.json bunu kullanır). oran: bırakılacak üçgen oranı. */
const ORGANLAR = [
  {
    ad: 'beyin-arka',
    ucgen: beyinDonustur(binOku(`${ARA}/1-0.bin`)),
    renk: [0.93, 0.72, 0.68],
    oran: 0.5,
  },
  {
    ad: 'beyin-yarikure-1',
    ucgen: beyinDonustur(binOku(`${ARA}/1-1.bin`)),
    renk: [0.95, 0.78, 0.74],
    oran: 0.5,
  },
  {
    ad: 'beyin-yarikure-2',
    ucgen: beyinDonustur(binOku(`${ARA}/1-2.bin`)),
    renk: [0.95, 0.78, 0.74],
    oran: 0.5,
  },
  { ad: 'karaciger', ucgen: binOku(`${ARA}/2a-0.bin`), renk: [0.55, 0.18, 0.16], oran: 0.06 },
  { ad: 'akciger-sag', ucgen: binOku(`${ARA}/2a-1.bin`), renk: [0.93, 0.6, 0.62], oran: 0.1 },
  { ad: 'akciger-sol', ucgen: binOku(`${ARA}/2a-4.bin`), renk: [0.93, 0.6, 0.62], oran: 0.1 },
  { ad: 'kalp', ucgen: kalp, renk: [0.75, 0.15, 0.2], oran: 0.12 },
  {
    ad: 'damarlar',
    ucgen: fark(binOku(`${ARA}/2a-2.bin`), kalp),
    renk: [0.45, 0.25, 0.6],
    oran: 0.15,
  },
  { ad: 'bobrek-sag', ucgen: binOku(`${ARA}/2a-3.bin`), renk: [0.6, 0.3, 0.2], oran: 0.12 },
  { ad: 'bobrek-sol', ucgen: binOku(`${ARA}/3-0.bin`), renk: [0.6, 0.3, 0.2], oran: 0.12 },
  { ad: 'dalak', ucgen: binOku(`${ARA}/3-1.bin`), renk: [0.5, 0.15, 0.3], oran: 0.15 },
  {
    ad: 'govde',
    ucgen: stlOku(`${ZEN}/4SupportSkin.STL`),
    renk: [0.92, 0.88, 0.78],
    oran: 0.05,
    saydam: true,
  },
];

// Ortak yönelim (tüm modellerde): +X kafa (kraniyal), +Y sırt (dorsal), +Z = X × Y.
// Zenodo modelinde kafa -z, sırt +y yönündedir (beyin en küçük z'de ve üstte; kalp akciğerlerin
// altında): (x, y, z) → (-z, y, x). Bu bir dönmedir (ayna değil), sağ/sol korunur.
function yonelt(f) {
  const o = new Float32Array(f.length);
  for (let i = 0; i < f.length; i += 3) {
    o[i] = -f[i + 2];
    o[i + 1] = f[i + 1];
    o[i + 2] = f[i];
  }
  return o;
}
for (const o of ORGANLAR) o.ucgen = yonelt(o.ucgen);

// Deri (govde) kesitleri: yerleşimler deriye göre ölçülür.
const deri = ORGANLAR.find((o) => o.ad === 'govde').ucgen;
/** X ve Y çevresindeki deri noktalarının Z aralığı. */
function deriZ(x, y, pay = 1.5) {
  let min = Infinity,
    max = -Infinity;
  for (let i = 0; i < deri.length; i += 3)
    if (Math.abs(deri[i] - x) < pay && Math.abs(deri[i + 1] - y) < pay) {
      min = Math.min(min, deri[i + 2]);
      max = Math.max(max, deri[i + 2]);
    }
  return [min, max];
}
/** X aralığındaki derinin en üst (sırt) noktası. */
function deriUst(x0, x1) {
  let max = -Infinity;
  for (let i = 0; i < deri.length; i += 3)
    if (deri[i] >= x0 && deri[i] <= x1) max = Math.max(max, deri[i + 1]);
  return max;
}
const kutuBul = (parcalar) => {
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity];
  for (const o of parcalar)
    for (let i = 0; i < o.ucgen.length; i += 3)
      for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], o.ucgen[i + k]);
        max[k] = Math.max(max[k], o.ucgen[i + k]);
      }
  return { min, max };
};

// Beyin: baskı modelinin şekilsiz beyni yerine Waxholm atlası (CC BY 4.0). Eski beynin kafa-kuyruk
// boyu ve X konumu korunur; Z deri orta hattına, üstü deriden 1,5 mm (kafatası) aşağıya oturtulur.
{
  const eski = kutuBul(ORGANLAR.filter((o) => o.ad.startsWith('beyin-')));
  const merkez = eski.min.map((v, k) => (v + eski.max[k]) / 2);
  const yeni = await waxholmBeyin(merkez, eski.max[0] - eski.min[0]);
  const k = kutuBul(yeni);
  const xOrta = (k.min[0] + k.max[0]) / 2;
  const [z0, z1] = deriZ(xOrta, (k.min[1] + k.max[1]) / 2, 2);
  const kaydir = [
    0,
    deriUst(k.min[0], k.max[0]) - 1.5 - k.max[1],
    (z0 + z1) / 2 - (k.min[2] + k.max[2]) / 2,
  ];
  console.log(
    'beyin kaydırma',
    kaydir.map((v) => v.toFixed(1)),
  );
  for (const o of yeni)
    for (let i = 0; i < o.ucgen.length; i += 3)
      for (let j = 0; j < 3; j++) o.ucgen[i + j] += kaydir[j];
  ORGANLAR.splice(
    0,
    ORGANLAR.length,
    ...ORGANLAR.filter((o) => !o.ad.startsWith('beyin-')),
    ...yeni,
  );

  // Gözler (şematik): koku soğanlarının hizasında, kafanın iki yanında, deriden biraz içeride.
  const kb = kutuBul(yeni.filter((o) => o.ad === 'koku-sogani'));
  const r = 3; // sıçan gözü çapı yaklaşık 6 mm (uzman doğrulaması bekler)
  const gx = kb.min[0];
  const gy = (kb.min[1] + kb.max[1]) / 2;
  const [gz0, gz1] = deriZ(gx, gy);
  console.log('göz', gx.toFixed(1), gy.toFixed(1), gz0.toFixed(1), gz1.toFixed(1));
  ORGANLAR.push({
    ad: 'goz-sema',
    ucgen: gozler(
      [
        [gx, gy, gz0 + r * 0.8],
        [gx, gy, gz1 - r * 0.8],
      ],
      r,
    ),
    renk: [0.12, 0.1, 0.12],
    oran: 1,
  });
}

// Modelde olmayan sindirim organları: şematik (araclar/sema-organlar.mjs).
for (const o of semaOrganlar()) ORGANLAR.push({ ...o, oran: 1 });

await glbYaz(`${CIKTI}/sican-organlar.glb`, ORGANLAR);

// İskelet: NIH modeli tek parça; yalnızca sadeleştirilir. Yönelimi zaten ortak düzende
// (+X kafa: göğüs kafesi bu uçta; +Y sırt: bel bölgesinde yalnız omurga, en üstte).
{
  const io = await glbIO();
  const doc = await io.read(`${HAM}/nih/rat_skeleton.glb`);
  await MeshoptSimplifier.ready;
  for (const m of doc.getRoot().listMeshes())
    for (const prim of m.listPrimitives()) prim.setAttribute('NORMAL', null);
  await doc.transform(
    weld(),
    simplify({ simplifier: MeshoptSimplifier, ratio: 0.35, error: 0.002 }),
    dedup(),
    prune(),
  );
  await sikistir(doc);
  for (const m of doc.getRoot().listMeshes()) m.setName('iskelet');
  for (const n of doc.getRoot().listNodes()) if (n.getMesh()) n.setName('iskelet');
  const dosya = `${CIKTI}/sican-iskelet.glb`;
  await io.write(dosya, doc);
  const u = ucgenSay(doc.getRoot().listMeshes()[0]);
  console.log(dosya, (statSync(dosya).size / 1024).toFixed(0), 'KB', `iskelet=${u}`);
}
