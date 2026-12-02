// Kullanım: node araclar/bosluk-ayir.mjs <dosya.stl> <cikti-oneki> [voksel-mm=0.25] [kesme-mm=0.6]
//
// 3D yazıcı modelinde organlar katı bir blok içindeki boşluklardır ve ince dolum kanallarıyla
// dışarı açılır. Bu betik:
//  1. Bloğu voksellere böler, katı/boş ayırır (z ekseni boyunca ışın paritesi).
//  2. Boş alanı "kesme-mm" kadar daraltarak ince kanalları koparır, kalan boşlukları numaralar.
//  3. Her boşluğun duvarındaki özgün üçgenleri o boşluğa atar (yüzeyi organ dışına bakacak
//     şekilde çevirir) ve dış yüzey/kanal üçgenlerini atar.
// Çıktı: <önek>-<n>.bin (Float32 üçgenler), <önek>.json (özet), <önek>-ust.png, <önek>-yan.png
import { writeFileSync } from 'node:fs';
import { stlOku } from './stl.mjs';
import { ciz, pngYaz, PALET } from './png.mjs';

const [yol, onek, vArg, rArg] = process.argv.slice(2);
const V = Number(vArg ?? 0.25);
const KESME = Number(rArg ?? 0.6);
const U = stlOku(yol);
const nT = U.length / 9;

const min = [Infinity, Infinity, Infinity];
const max = [-Infinity, -Infinity, -Infinity];
for (let i = 0; i < U.length; i += 3)
  for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], U[i + k]);
    max[k] = Math.max(max[k], U[i + k]);
  }
const PAD = 3;
const o = min.map((m) => m - PAD * V);
const N = [0, 1, 2].map((k) => Math.ceil((max[k] - min[k]) / V) + PAD * 2);
const [NX, NY, NZ] = N;
const idx = (x, y, z) => (z * NY + y) * NX + x;
console.log(
  `ızgara ${NX}×${NY}×${NZ} = ${((NX * NY * NZ) / 1e6).toFixed(1)} M voksel, ${nT} üçgen`,
);

// 1) Katı maskesi: her (x,y) sütunu için z kesişimleri.
const kesisim = Array.from({ length: NX * NY }, () => []);
const EPS = 1.2345e-5;
for (let t = 0; t < nT; t++) {
  const b = t * 9;
  const ax = U[b],
    ay = U[b + 1],
    az = U[b + 2];
  const bx = U[b + 3],
    by = U[b + 4],
    bz = U[b + 5];
  const cx = U[b + 6],
    cy = U[b + 7],
    cz = U[b + 8];
  const alan = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
  if (Math.abs(alan) < 1e-14) continue;
  const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - o[0]) / V - 0.5));
  const i1 = Math.min(NX - 1, Math.floor((Math.max(ax, bx, cx) - o[0]) / V - 0.5));
  const j0 = Math.max(0, Math.ceil((Math.min(ay, by, cy) - o[1]) / V - 0.5));
  const j1 = Math.min(NY - 1, Math.floor((Math.max(ay, by, cy) - o[1]) / V - 0.5));
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const px = o[0] + (i + 0.5) * V + EPS,
        py = o[1] + (j + 0.5) * V + EPS * 0.7;
      const w0 = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / alan;
      const w1 = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / alan;
      const w2 = 1 - w0 - w1;
      if (w0 < 0 || w1 < 0 || w2 < 0) continue;
      kesisim[j * NX + i].push(w0 * az + w1 * bz + w2 * cz);
    }
}
const kati = new Uint8Array(NX * NY * NZ);
let tek = 0;
for (let j = 0; j < NY; j++)
  for (let i = 0; i < NX; i++) {
    const zs = kesisim[j * NX + i].sort((p, q) => p - q);
    if (zs.length % 2) tek++;
    for (let s = 0; s + 1 < zs.length; s += 2) {
      const k0 = Math.max(0, Math.ceil((zs[s] - o[2]) / V - 0.5));
      const k1 = Math.min(NZ - 1, Math.floor((zs[s + 1] - o[2]) / V - 0.5));
      for (let k = k0; k <= k1; k++) kati[idx(i, j, k)] = 1;
    }
  }
if (tek) console.log(`uyarı: ${tek} sütunda tek sayıda kesişim (yüzey açık olabilir)`);

// 2) Boş vokseller için katıya uzaklık (6-komşu BFS, voksel adımı).
const komsu = [1, -1, NX, -NX, NX * NY, -NX * NY];
const top = NX * NY * NZ;
const uzak = new Int32Array(top).fill(-1);
let kuyruk = new Int32Array(top);
let bas = 0,
  son = 0;
for (let i = 0; i < top; i++)
  if (kati[i]) {
    uzak[i] = 0;
    kuyruk[son++] = i;
  }
const sinirda = (i) => {
  const x = i % NX,
    y = Math.floor(i / NX) % NY,
    z = Math.floor(i / (NX * NY));
  return x === 0 || y === 0 || z === 0 || x === NX - 1 || y === NY - 1 || z === NZ - 1;
};
while (bas < son) {
  const i = kuyruk[bas++];
  if (sinirda(i)) continue;
  for (const d of komsu)
    if (uzak[i + d] < 0) {
      uzak[i + d] = uzak[i] + 1;
      kuyruk[son++] = i + d;
    }
}
const esik = Math.ceil(KESME / V);

// 3) Daraltılmış boşluğun bileşenleri; dış bileşen etiketi 1.
const etiket = new Int32Array(top);
let sayac = 0;
const tohum = [];
for (let s = 0; s < top; s++) {
  if (kati[s] || etiket[s] || !(uzak[s] > esik || (uzak[s] < 0 && !sinirda(s)))) continue;
  if (uzak[s] < 0) continue;
  sayac++;
  bas = son = 0;
  kuyruk[son++] = s;
  etiket[s] = sayac;
  let adet = 0;
  while (bas < son) {
    const i = kuyruk[bas++];
    adet++;
    if (sinirda(i)) continue;
    for (const d of komsu) {
      const j = i + d;
      if (!etiket[j] && !kati[j] && uzak[j] > esik) {
        etiket[j] = sayac;
        kuyruk[son++] = j;
      }
    }
  }
  tohum.push({ etiket: sayac, adet });
}
// Kenarlara değen bileşen dış ortamdır.
const dis = new Set();
for (let i = 0; i < top; i++) if (etiket[i] && sinirda(i)) dis.add(etiket[i]);
// Sınır vokselleri (uzak<0 kalmış olabilir) dışa aittir.
for (let i = 0; i < top; i++)
  if (!kati[i] && sinirda(i) && !etiket[i]) etiket[i] = [...dis][0] ?? -1;

// 4) Etiketleri boş alanın tamamına yay (en yakın tohum).
bas = son = 0;
for (let i = 0; i < top; i++) if (etiket[i]) kuyruk[son++] = i;
while (bas < son) {
  const i = kuyruk[bas++];
  if (sinirda(i)) continue;
  for (const d of komsu) {
    const j = i + d;
    if (!kati[j] && !etiket[j]) {
      etiket[j] = etiket[i];
      kuyruk[son++] = j;
    }
  }
}

// 5) Üçgenleri, normalinin baktığı boş vokselin etiketine göre dağıt.
const gruplar = new Map();
for (let t = 0; t < nT; t++) {
  const b = t * 9;
  const P = [0, 1, 2].map((k) => [U[b + k * 3], U[b + k * 3 + 1], U[b + k * 3 + 2]]);
  const u = P[1].map((v, k) => v - P[0][k]);
  const w = P[2].map((v, k) => v - P[0][k]);
  const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const nl = Math.hypot(...n);
  if (nl < 1e-12) continue;
  const m = [0, 1, 2].map((k) => (P[0][k] + P[1][k] + P[2][k]) / 3);
  let et = 0;
  for (const adim of [0.6, 1.2, 2]) {
    const q = m.map((v, k) => Math.floor((v + (n[k] / nl) * V * adim - o[k]) / V));
    if (q.some((v, k) => v < 0 || v >= N[k])) break;
    const e = etiket[idx(q[0], q[1], q[2])];
    if (e) {
      et = e;
      break;
    }
  }
  if (!et || dis.has(et)) continue;
  if (!gruplar.has(et)) gruplar.set(et, []);
  // Organ yüzeyi dışa baksın diye sarım ters çevrilir.
  gruplar.get(et).push(...P[0], ...P[2], ...P[1]);
}

const ozet = [];
const katmanlar = [];
[...gruplar.entries()]
  .sort((a, b) => b[1].length - a[1].length)
  .forEach(([et, dizi], n) => {
    const f = Float32Array.from(dizi);
    writeFileSync(`${onek}-${n}.bin`, Buffer.from(f.buffer));
    const mn = [Infinity, Infinity, Infinity],
      mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < f.length; i += 3)
      for (let k = 0; k < 3; k++) {
        mn[k] = Math.min(mn[k], f[i + k]);
        mx[k] = Math.max(mx[k], f[i + k]);
      }
    const hacim = tohum.find((s) => s.etiket === et)?.adet ?? 0;
    const renk = PALET[n % PALET.length];
    ozet.push({
      n,
      renk: renk[0],
      ucgen: f.length / 9,
      cekirdekHacimMm3: +(hacim * V ** 3).toFixed(1),
      min: mn.map((v) => +v.toFixed(1)),
      max: mx.map((v) => +v.toFixed(1)),
    });
    if (n < PALET.length) katmanlar.push({ ucgen: f, renk: renk[1] });
  });
writeFileSync(`${onek}.json`, JSON.stringify(ozet, null, 1));
for (const s of ozet) console.log(JSON.stringify(s));
const ust = ciz(katmanlar, [2, 0, 1], 6);
pngYaz(`${onek}-ust.png`, ust.gen, ust.yuk, ust.rgb);
const yan = ciz(katmanlar, [2, 1, 0], 6);
pngYaz(`${onek}-yan.png`, yan.gen, yan.yuk, yan.rgb);
