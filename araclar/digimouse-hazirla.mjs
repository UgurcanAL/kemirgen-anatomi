// Fare 3D modeli: Digimouse atlası (Dogdas ve ark. 2007; CC BY-SA 4.0).
// Ham veri: http://neuroimage.usc.edu/mouse_atlas/atlas.zip → modeller-ham/digimouse/atlas/
// Etiket listesi: atlas/atlas_380x992x208.txt. Voksel 0,1 mm.
// Kullanım: node araclar/digimouse-hazirla.mjs [önizleme-öneki]
import { mkdirSync } from 'node:fs';
import { analyzeOku, bulaniklastir, yuzeyCikar, yumusat, ucgenListesi } from './hacim.mjs';
import { glbYaz } from './glb-yaz.mjs';
import { ciz, pngYaz } from './png.mjs';
import { fareBagirsaklari } from './sema-organlar.mjs';

const onizleme = process.argv[2];
const { X, Y, Z, voksel, veri } = analyzeOku('modeller-ham/digimouse/atlas/atlas_380x992x208');
const id = (x, y, z) => x + X * (y + Y * z);

/**
 * Etiket kümesinin yüzeyi (mm, ortak yönelimde). f: küçültme katsayısı (hız için),
 * sigma: küçültülmüş vokselde Gauss bulanıklığı.
 */
function parcaYuzeyi(etiketler, f, sigma, yumusatma = 8) {
  const kume = new Uint8Array(256);
  for (const e of etiketler) kume[e] = 1;
  let k = [X, -1, Y, -1, Z, -1];
  for (let z = 0; z < Z; z++)
    for (let y = 0; y < Y; y++) {
      const o = X * (y + Y * z);
      for (let x = 0; x < X; x++)
        if (kume[veri[o + x]]) {
          if (x < k[0]) k[0] = x;
          if (x > k[1]) k[1] = x;
          if (y < k[2]) k[2] = y;
          if (y > k[3]) k[3] = y;
          if (z < k[4]) k[4] = z;
          if (z > k[5]) k[5] = z;
        }
    }
  if (k[1] < 0) throw new Error(`Boş etiket: ${etiketler}`);
  const p = 3; // küçültülmüş vokselde kenar boşluğu
  const [x0, y0, z0] = [k[0] - p * f, k[2] - p * f, k[4] - p * f];
  const nx = Math.ceil((k[1] - k[0] + 1) / f) + 2 * p;
  const ny = Math.ceil((k[3] - k[2] + 1) / f) + 2 * p;
  const nz = Math.ceil((k[5] - k[4] + 1) / f) + 2 * p;
  const alan = new Float32Array(nx * ny * nz);
  const pay = 1 / (f * f * f);
  for (let z = Math.max(0, z0); z < Math.min(Z, z0 + nz * f); z++)
    for (let y = Math.max(0, y0); y < Math.min(Y, y0 + ny * f); y++)
      for (let x = Math.max(0, x0); x < Math.min(X, x0 + nx * f); x++)
        if (kume[veri[id(x, y, z)]])
          alan[(((x - x0) / f) | 0) + nx * ((((y - y0) / f) | 0) + ny * (((z - z0) / f) | 0))] +=
            pay;
  const b = sigma > 0 ? bulaniklastir(alan, nx, ny, nz, sigma) : alan;
  const { konum, indis } = yuzeyCikar(b, nx, ny, nz, 0.5);
  yumusat(konum, indis, yumusatma);
  // Ortak yönelim: +X kafa, +Y sırt. Atlasta kafa -y (koku soğanı y≈151, mesane y≈698),
  // sırt +z (böbrekler z≈148, kalp z≈78): (x, y, z) → (-y, z, -x). Dönmedir, ayna değil.
  const m = (i) => (i * f + (f - 1) / 2) * voksel;
  for (let i = 0; i < konum.length; i += 3) {
    const vx = m(konum[i]) + x0 * voksel;
    const vy = m(konum[i + 1]) + y0 * voksel;
    const vz = m(konum[i + 2]) + z0 * voksel;
    konum[i] = -vy;
    konum[i + 1] = vz;
    konum[i + 2] = -vx;
  }
  return ucgenListesi(konum, indis);
}

/** ad: GLB mesh adı; e: atlas etiketleri; f: küçültme; oran: bırakılacak üçgen oranı. */
const TANIM = [
  { ad: 'beyin-buyuk', e: [7], f: 1, renk: [0.95, 0.78, 0.74], oran: 0.08 },
  { ad: 'beyincik', e: [5], f: 1, renk: [0.93, 0.68, 0.64], oran: 0.15 },
  { ad: 'koku-sogani', e: [6], f: 1, renk: [0.96, 0.82, 0.7], oran: 0.25 },
  { ad: 'medulla', e: [4], f: 1, renk: [0.9, 0.72, 0.7], oran: 0.2 },
  { ad: 'beyin-diger', e: [8, 10], f: 1, renk: [0.88, 0.7, 0.7], oran: 0.1 },
  { ad: 'goz', e: [3], f: 1, renk: [0.2, 0.2, 0.25], oran: 0.4 },
  { ad: 'gozyasi-bezi', e: [12], f: 1, renk: [0.85, 0.75, 0.55], oran: 0.2 },
  { ad: 'cigneme-kasi', e: [11], f: 2, renk: [0.7, 0.3, 0.3], oran: 0.15 },
  { ad: 'kalp', e: [9], f: 2, renk: [0.75, 0.15, 0.2], oran: 0.25 },
  { ad: 'akciger', e: [21], f: 2, renk: [0.93, 0.6, 0.62], oran: 0.15, sigma: 1.8, yum: 25 },
  { ad: 'karaciger', e: [18], f: 2, renk: [0.55, 0.18, 0.16], oran: 0.08, sigma: 1.8, yum: 25 },
  { ad: 'mide', e: [15], f: 2, renk: [0.9, 0.7, 0.55], oran: 0.2 },
  { ad: 'dalak', e: [16], f: 2, renk: [0.5, 0.15, 0.3], oran: 0.25 },
  { ad: 'pankreas', e: [17], f: 1, renk: [0.95, 0.8, 0.5], oran: 0.15 },
  { ad: 'bobrekler', e: [19], f: 2, renk: [0.6, 0.3, 0.2], oran: 0.15 },
  { ad: 'bobrekustu-bezleri', e: [20], f: 1, renk: [0.95, 0.65, 0.2], oran: 0.3 },
  { ad: 'testisler', e: [14], f: 2, renk: [0.92, 0.85, 0.75], oran: 0.2 },
  { ad: 'idrar-kesesi', e: [13], f: 2, renk: [0.95, 0.85, 0.3], oran: 0.25 },
  { ad: 'iskelet', e: [2], f: 2, renk: [0.93, 0.91, 0.85], oran: 0.12, sigma: 0.6, yum: 4 },
];
const PARCALAR = TANIM.map((t) => {
  const bas = Date.now();
  const ucgen = parcaYuzeyi(t.e, t.f, t.sigma ?? 1.2, t.yum ?? 15);
  console.log(t.ad, ucgen.length / 9, 'üçgen', Date.now() - bas, 'ms');
  return { ...t, ucgen };
});
// Atlasta bağırsak yok: şematik bağırsaklar (gerçek tarama değil; sayfada belirtilir).
for (const b of fareBagirsaklari()) PARCALAR.push({ ...b, oran: 1 });

// Gövde: atlastaki tüm etiketlerin dış yüzeyi (deri dahil).
PARCALAR.push({
  ad: 'govde',
  renk: [0.92, 0.88, 0.78],
  oran: 0.04,
  saydam: true,
  alfa: 0.18,
  ucgen: parcaYuzeyi(
    Array.from({ length: 21 }, (_, i) => i + 1),
    3,
    0.8,
  ),
});

if (onizleme) {
  const katman = PARCALAR.filter((p) => p.ad !== 'govde' && p.ad !== 'iskelet').map((p) => ({
    ucgen: p.ucgen,
    renk: p.renk.map((c) => Math.round(c * 255)),
  }));
  for (const [ek, eksen] of [
    ['karin', [2, 0, 1]],
    ['yan', [0, 1, 2]],
  ]) {
    const { gen, yuk, rgb } = ciz(katman, eksen, 6);
    pngYaz(`${onizleme}-${ek}.png`, gen, yuk, rgb);
  }
}

mkdirSync('public/modeller', { recursive: true });
await glbYaz('public/modeller/fare-organlar.glb', PARCALAR);
