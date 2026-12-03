// Fare 3D modeli: Rosenhain ve ark. (2018) CC0 mikro-BT veritabanındaki elle çizilmiş organ
// etiketlerinden yüzey çıkarılır. Ham veri (indirme: README "3D modelleri yeniden üretme"):
//   modeller-ham/rosenhain/M01/{Organ2,CT280,Bed}.{hdr,img,cls}
// Kullanım: node araclar/fare-hazirla.mjs [önizleme-öneki]
import { mkdirSync } from 'node:fs';
import {
  analyzeOku,
  sinifAdlari,
  bulaniklastir,
  yuzeyCikar,
  yumusat,
  ucgenListesi,
} from './hacim.mjs';
import { glbYaz } from './glb-yaz.mjs';
import { ciz, pngYaz } from './png.mjs';

const KLASOR = 'modeller-ham/rosenhain/M01';
const onizleme = process.argv[2];

const etiket = analyzeOku(`${KLASOR}/Organ2`);
const adlar = sinifAdlari(`${KLASOR}/Organ2`);
const yatak = analyzeOku(`${KLASOR}/Bed`);
const { X, Y, Z, voksel } = etiket;
const N = X * Y * Z;
const id = (x, y, z) => x + X * (y + Y * z);

// Gövde: Bed dosyasında 1 = hayvanın gövdesi, 2-5 = tutucu plakalar (kesitlerde görülerek
// belirlendi). İçteki boşluklar (akciğer havası vb.) kenarlardan doldurma ile gövdeye katılır.
const govdeEtiketi = new Uint8Array(N);
for (let i = 0; i < N; i++) govdeEtiketi[i] = yatak.veri[i] === 1 ? 1 : 0;
const dis = new Uint8Array(N);
{
  const kuyruk = new Int32Array(N);
  let bas = 0,
    son = 0;
  const ekle = (i) => {
    if (!dis[i] && !govdeEtiketi[i]) {
      dis[i] = 1;
      kuyruk[son++] = i;
    }
  };
  // Yalnızca yan yüzlerden (x, y kenarları) doldurulur: tarama z yönünde gövdeyi kestiği için
  // z kenarları açık bırakılır ve gövde kesit yüzeyinde kapanır.
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++) {
      ekle(id(0, y, z));
      ekle(id(X - 1, y, z));
    }
  for (let z = 0; z < Z; z++)
    for (let x = 0; x < X; x++) {
      ekle(id(x, 0, z));
      ekle(id(x, Y - 1, z));
    }
  while (bas < son) {
    const i = kuyruk[bas++];
    const x = i % X,
      y = Math.floor(i / X) % Y,
      z = Math.floor(i / (X * Y));
    if (x > 0) ekle(i - 1);
    if (x < X - 1) ekle(i + 1);
    if (y > 0) ekle(i - X);
    if (y < Y - 1) ekle(i + X);
    if (z > 0) ekle(i - X * Y);
    if (z < Z - 1) ekle(i + X * Y);
  }
}

/** maske(i) doğruysa 1 olan bölgenin yüzeyi, mm cinsinden üçgen listesi. */
function parcaYuzeyi(maske, sigma, yumusatma = 8) {
  let k = [X, -1, Y, -1, Z, -1];
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++)
      for (let x = 0; x < X; x++)
        if (maske(id(x, y, z))) {
          k = [
            Math.min(k[0], x),
            Math.max(k[1], x),
            Math.min(k[2], y),
            Math.max(k[3], y),
            Math.min(k[4], z),
            Math.max(k[5], z),
          ];
        }
  const p = 4;
  const [x0, y0, z0] = [k[0] - p, k[2] - p, k[4] - p];
  const [nx, ny, nz] = [k[1] - k[0] + 1 + 2 * p, k[3] - k[2] + 1 + 2 * p, k[5] - k[4] + 1 + 2 * p];
  const alan = new Float32Array(nx * ny * nz);
  for (let z = 0; z < nz; z++)
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++) {
        const [gx, gy, gz] = [x + x0, y + y0, z + z0];
        if (gx < 0 || gy < 0 || gz < 0 || gx >= X || gy >= Y || gz >= Z) continue;
        alan[x + nx * (y + ny * z)] = maske(id(gx, gy, gz)) ? 1 : 0;
      }
  const b = sigma > 0 ? bulaniklastir(alan, nx, ny, nz, sigma) : alan;
  const { konum, indis } = yuzeyCikar(b, nx, ny, nz, 0.5);
  yumusat(konum, indis, yumusatma);
  // Ortak yönelim: +X kafa, +Y sırt. Bu taramada kafa +z (soluk borusu en büyük z'de), sırt -y
  // (böbrekler y 33-52, bağırsaklar y 44-78): (x, y, z) → (z, -y, x). Dönmedir, ayna değil.
  for (let i = 0; i < konum.length; i += 3) {
    const [vx, vy, vz] = [
      (konum[i] + x0) * voksel,
      (konum[i + 1] + y0) * voksel,
      (konum[i + 2] + z0) * voksel,
    ];
    konum[i] = vz;
    konum[i + 1] = -vy;
    konum[i + 2] = vx;
  }
  return ucgenListesi(konum, indis);
}

const L = (ad) => {
  const i = adlar.indexOf(ad);
  if (i < 0) throw new Error(`Etiket yok: ${ad}`);
  return i;
};

const PARCALAR = [
  { ad: 'kalp', etiket: 'Heart', renk: [0.75, 0.15, 0.2], oran: 0.25 },
  { ad: 'akciger', etiket: 'Lung', renk: [0.93, 0.6, 0.62], oran: 0.2 },
  { ad: 'soluk-borusu', etiket: 'Trachea', renk: [0.85, 0.85, 0.7], oran: 0.5 },
  { ad: 'karaciger', etiket: 'Liver', renk: [0.55, 0.18, 0.16], oran: 0.12 },
  { ad: 'mide', etiket: 'Stomach', renk: [0.9, 0.7, 0.55], oran: 0.25 },
  { ad: 'dalak', etiket: 'Spleen', renk: [0.5, 0.15, 0.3], oran: 0.3 },
  { ad: 'bobrekler', etiket: 'Kidneys', renk: [0.6, 0.3, 0.2], oran: 0.25 },
  { ad: 'bagirsaklar', etiket: 'Intestine', renk: [0.95, 0.75, 0.6], oran: 0.1 },
  { ad: 'idrar-kesesi', etiket: 'Bladder', renk: [0.95, 0.85, 0.3], oran: 0.4 },
].map((p) => {
  const e = L(p.etiket);
  return { ...p, ucgen: parcaYuzeyi((i) => etiket.veri[i] === e, 0.8) };
});
PARCALAR.push({
  ad: 'iskelet',
  renk: [0.93, 0.91, 0.85],
  oran: 0.15,
  ucgen: parcaYuzeyi((i) => etiket.veri[i] === L('Bone'), 0.6, 4),
});
PARCALAR.push({
  ad: 'govde',
  renk: [0.92, 0.88, 0.78],
  oran: 0.05,
  saydam: true,
  alfa: 0.2,
  ucgen: parcaYuzeyi((i) => !dis[i], 1.5),
});

if (onizleme) {
  const katman = PARCALAR.filter((p) => p.ad !== 'govde').map((p) => ({
    ucgen: p.ucgen,
    renk: p.renk.map((c) => Math.round(c * 255)),
  }));
  // karın (alttan) ve yandan bakış
  for (const [ek, eksen] of [
    ['karin', [2, 0, 1]],
    ['yan', [0, 1, 2]],
  ]) {
    const { gen, yuk, rgb } = ciz(katman, eksen, 4);
    pngYaz(`${onizleme}-${ek}.png`, gen, yuk, rgb);
  }
}

mkdirSync('public/modeller', { recursive: true });
await glbYaz('public/modeller/fare-organlar.glb', PARCALAR);
