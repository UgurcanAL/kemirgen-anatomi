// Sıçan beyni: Waxholm Space atlas of the Sprague Dawley rat brain v4 (CC BY 4.0).
// Ham veri (Zenodo 8092060, BigDataViewer HDF5): modeller-ham/waxholm/WHS_SD_rat_atlas_v4p1.h5
// ve WHS_SD_rat_atlas_v4_labels.ilf (labels.ilf). LABELS görünümü (setup 3) kaba seviyeden okunur.
import { readFileSync } from 'node:fs';
import h5wasm from 'h5wasm/node';
import { bulaniklastir, yuzeyCikar, yumusat, ucgenListesi } from './hacim.mjs';

const KLASOR = 'modeller-ham/waxholm';
const SETUP = 's03'; // XML: ViewSetup 3 = LABELS
const VOKSEL0 = 0.0390625; // mm, en ince seviye

/** ilf hiyerarşisinden: yaprak etiket → üst grup kimlikleri listesi. */
function hiyerarsi() {
  const s = readFileSync(`${KLASOR}/labels.ilf`, 'utf8');
  const yol = [];
  const ust = new Map();
  for (const m of s.matchAll(/<(\/?)label\b([^>]*?)(\/?)>/g)) {
    if (m[1]) {
      yol.pop();
      continue;
    }
    const id = Number(m[2].match(/id="(\d+)"/)[1]);
    ust.set(id, [...yol, id]);
    if (!m[3]) yol.push(id);
  }
  return ust;
}

/** Grup: 1 telensefalon (koku soğanı hariç), 2 koku soğanı, 3 beyincik, 4 miyelensefalon,
 *  5 diğer gri madde; 9 = beyaz cevher/karıncıklar (en yakın gruba katılır); 0 = dışarıda. */
function grupBul(yol) {
  if (!yol || yol.includes(1049) || yol.includes(45)) return 0; // iç kulak, omurilik
  if (yol.includes(1001) || yol.includes(1048)) return 9;
  if (yol.includes(1020)) return 2;
  if (yol.includes(1052)) return 1;
  if (yol.includes(1047)) return 3;
  if (yol.includes(1101)) return 4;
  if (yol.includes(1013)) return 5;
  return 0;
}

export const GRUPLAR = [
  { grup: 1, ad: 'beyin-buyuk', renk: [0.95, 0.78, 0.74], oran: 0.12 },
  { grup: 2, ad: 'koku-sogani', renk: [0.96, 0.82, 0.7], oran: 0.3 },
  { grup: 3, ad: 'beyincik', renk: [0.93, 0.68, 0.64], oran: 0.2 },
  { grup: 4, ad: 'medulla', renk: [0.9, 0.72, 0.7], oran: 0.3 },
  { grup: 5, ad: 'beyin-diger', renk: [0.88, 0.7, 0.7], oran: 0.2 },
];

/**
 * Beyin parçalarını ortak yönelimde (+X kafa, +Y sırt) döndürür; hedef kutunun merkezine
 * oturtulur ve kafa-kuyruk boyu hedefBoy olacak biçimde eşit ölçeklenir.
 */
export async function waxholmBeyin(hedefMerkez, hedefBoy, seviye = 1, seyrelt = 2) {
  await h5wasm.ready;
  const f = new h5wasm.File(`${KLASOR}/WHS_SD_rat_atlas_v4p1.h5`, 'r');
  const ds = f.get(`t00000/${SETUP}/${seviye}/cells`);
  const [z0, y0, x0] = ds.shape; // BDV: [z][y][x]
  const tam = ds.value;
  const faktor = f.get(`${SETUP}/resolutions`).value.slice(seviye * 3, seviye * 3 + 3);
  f.close();
  // Hız için her `seyrelt` vokselden biri alınır.
  const [nx, ny, nz] = [x0, y0, z0].map((n) => Math.floor(n / seyrelt));
  const ham = new Int32Array(nx * ny * nz);
  for (let z = 0; z < nz; z++)
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++)
        ham[x + nx * (y + ny * z)] = Number(
          tam[x * seyrelt + x0 * (y * seyrelt + y0 * z * seyrelt)],
        );
  const vs = [0, 1, 2].map((k) => VOKSEL0 * faktor[k] * seyrelt);

  const ust = hiyerarsi();
  const grupOnbellek = new Map();
  const N = nx * ny * nz;
  const g = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const e = Number(ham[i]);
    if (!e) continue;
    let gr = grupOnbellek.get(e);
    if (gr === undefined) {
      gr = grupBul(ust.get(e));
      grupOnbellek.set(e, gr);
    }
    g[i] = gr;
  }
  // Beyaz cevher ve karıncıklar: en yakın gri madde grubuna (çok kaynaklı BFS).
  {
    const kuyruk = new Int32Array(N);
    let bas = 0,
      son = 0;
    for (let i = 0; i < N; i++) if (g[i] >= 1 && g[i] <= 5) kuyruk[son++] = i;
    while (bas < son) {
      const i = kuyruk[bas++];
      const x = i % nx,
        y = Math.floor(i / nx) % ny,
        z = Math.floor(i / (nx * ny));
      for (const [ok, j] of [
        [x > 0, i - 1],
        [x < nx - 1, i + 1],
        [y > 0, i - nx],
        [y < ny - 1, i + nx],
        [z > 0, i - nx * ny],
        [z < nz - 1, i + nx * ny],
      ])
        if (ok && g[j] === 9) {
          g[j] = g[i];
          kuyruk[son++] = j;
        }
    }
    for (let i = 0; i < N; i++) if (g[i] === 9) g[i] = 0;
  }

  // Her grupta yalnızca büyük bağlı bölgeler kalır (en büyüğün %5'inden küçük kopuk parçalar atılır).
  {
    const bilesen = new Int32Array(N).fill(-1);
    const kuyruk = new Int32Array(N);
    const boylar = [];
    for (let s0 = 0; s0 < N; s0++) {
      if (!g[s0] || bilesen[s0] >= 0) continue;
      const no = boylar.length;
      let bas = 0,
        son = 0;
      kuyruk[son++] = s0;
      bilesen[s0] = no;
      while (bas < son) {
        const i = kuyruk[bas++];
        const x = i % nx,
          y = Math.floor(i / nx) % ny,
          z = Math.floor(i / (nx * ny));
        for (const [ok, j] of [
          [x > 0, i - 1],
          [x < nx - 1, i + 1],
          [y > 0, i - nx],
          [y < ny - 1, i + nx],
          [z > 0, i - nx * ny],
          [z < nz - 1, i + nx * ny],
        ])
          if (ok && bilesen[j] < 0 && g[j] === g[s0]) {
            bilesen[j] = no;
            kuyruk[son++] = j;
          }
      }
      boylar.push({ grup: g[s0], boy: son });
    }
    const enBuyuk = {};
    for (const b of boylar) enBuyuk[b.grup] = Math.max(enBuyuk[b.grup] ?? 0, b.boy);
    let atilan = 0;
    for (let i = 0; i < N; i++) {
      const b = boylar[bilesen[i]];
      if (b && b.boy < enBuyuk[b.grup] * 0.05) {
        g[i] = 0;
        atilan++;
      }
    }
    console.log('Waxholm: atılan küçük parça vokseli', atilan);
  }

  // Yönelim: kafa = beyincikten koku soğanına; sırt = beyin dışı gri madde (hipotalamus vb., grup 5)
  // ağırlık merkezinden telensefalona. Eksenler en büyük bileşene yuvarlanır.
  const merkez = (gr) => {
    const t = [0, 0, 0, 0];
    for (let i = 0; i < N; i++)
      if (g[i] === gr) {
        t[0] += (i % nx) * vs[0];
        t[1] += (Math.floor(i / nx) % ny) * vs[1];
        t[2] += Math.floor(i / (nx * ny)) * vs[2];
        t[3]++;
      }
    return [t[0] / t[3], t[1] / t[3], t[2] / t[3]];
  };
  const [cOlf, cCb, cTel, cDig] = [merkez(2), merkez(3), merkez(1), merkez(5)];
  const eksen = (a, b, haric) => {
    const d = b.map((v, k) => v - a[k]);
    let k = -1;
    for (let i = 0; i < 3; i++)
      if (i !== haric && (k < 0 || Math.abs(d[i]) > Math.abs(d[k]))) k = i;
    return { k, s: Math.sign(d[k]) };
  };
  const kafa = eksen(cCb, cOlf, -1);
  const sirt = eksen(cDig, cTel, kafa.k);
  const yan = 3 - kafa.k - sirt.k;
  // Dönme (ayna değil): Z = X × Y.
  const e = (k, s) => {
    const v = [0, 0, 0];
    v[k] = s;
    return v;
  };
  const ex = e(kafa.k, kafa.s),
    ey = e(sirt.k, sirt.s);
  const ez = [
    ex[1] * ey[2] - ex[2] * ey[1],
    ex[2] * ey[0] - ex[0] * ey[2],
    ex[0] * ey[1] - ex[1] * ey[0],
  ];
  console.log('Waxholm yönelim: kafa', kafa, 'sırt', sirt, 'yan ekseni', yan, 'ez', ez);
  const dondur = (p) => [0, 1, 2].map((r) => [ex, ey, ez][r].reduce((t, c, k) => t + c * p[k], 0));

  const parcalar = GRUPLAR.map((p) => {
    const alan = new Float32Array(N);
    for (let i = 0; i < N; i++) alan[i] = g[i] === p.grup ? 1 : 0;
    const b = bulaniklastir(alan, nx, ny, nz, 0.9);
    const { konum, indis } = yuzeyCikar(b, nx, ny, nz, 0.5);
    yumusat(konum, indis, 10);
    for (let i = 0; i < konum.length; i += 3) {
      const q = dondur([konum[i] * vs[0], konum[i + 1] * vs[1], konum[i + 2] * vs[2]]);
      konum.set(q, i);
    }
    return { ...p, ucgen: ucgenListesi(konum, indis) };
  });
  // Ölçek ve yerleşim: tüm parçaların kutusu hedefe oturtulur.
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity];
  for (const p of parcalar)
    for (let i = 0; i < p.ucgen.length; i += 3)
      for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], p.ucgen[i + k]);
        max[k] = Math.max(max[k], p.ucgen[i + k]);
      }
  const olcek = hedefBoy / (max[0] - min[0]);
  const m0 = min.map((v, k) => (v + max[k]) / 2);
  console.log('Waxholm beyin boyu (mm)', (max[0] - min[0]).toFixed(1), 'ölçek', olcek.toFixed(3));
  for (const p of parcalar)
    for (let i = 0; i < p.ucgen.length; i += 3)
      for (let k = 0; k < 3; k++)
        p.ucgen[i + k] = (p.ucgen[i + k] - m0[k]) * olcek + hedefMerkez[k];
  return parcalar;
}
