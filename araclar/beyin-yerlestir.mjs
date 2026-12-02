// Beyin STL'i kendi koordinatlarında gelir. Deri/destek modelinin kafasındaki yuvaya en iyi oturan
// dönüş + ötelemeyi kaba kuvvet aramasıyla bulur (yüzeyler arası yakınlık oranı en yüksek olan).
// Kullanım: node araclar/beyin-yerlestir.mjs <deri.stl> <beyin.stl>
import { stlOku } from './stl.mjs';

const [deriYol, beyinYol] = process.argv.slice(2);
const deri = stlOku(deriYol);
const beyin = stlOku(beyinYol);

// Deri yüzeyini 0,5 mm ızgarada işaretle, sonra 6-komşu uzaklık alanı (en çok 6 adım).
const V = 0.5;
const B = { min: [0, 0, 0], max: [70, 40, 90] };
const N = B.max.map((m, k) => Math.ceil((m - B.min[k]) / V));
const ix = (x, y, z) => (z * N[1] + y) * N[0] + x;
const uz = new Int8Array(N[0] * N[1] * N[2]).fill(99);
const q = [];
for (let i = 0; i < deri.length; i += 3) {
  const c = [0, 1, 2].map((k) => Math.floor((deri[i + k] - B.min[k]) / V));
  if (c.some((v, k) => v < 0 || v >= N[k])) continue;
  const j = ix(c[0], c[1], c[2]);
  if (uz[j]) {
    uz[j] = 0;
    q.push(j);
  }
}
const kom = [1, -1, N[0], -N[0], N[0] * N[1], -N[0] * N[1]];
for (let h = 0; h < q.length; h++) {
  const j = q[h];
  if (uz[j] >= 6) continue;
  for (const d of kom) {
    const t = j + d;
    if (t >= 0 && t < uz.length && uz[t] > uz[j] + 1) {
      uz[t] = uz[j] + 1;
      q.push(t);
    }
  }
}

// Beyinden örnek noktalar.
const ornek = [];
for (let i = 0; i < beyin.length; i += 3 * 97) ornek.push([beyin[i], beyin[i + 1], beyin[i + 2]]);
const merkez = [0, 1, 2].map((k) => ornek.reduce((s, p) => s + p[k], 0) / ornek.length);

// Aday dönüşler: gövde ekseni z, beyin uzun ekseni x; y (sırt-karın) korunur ya da ters çevrilir.
const donusler = {
  'y+90 (beyin x -> gövde -z)': (p) => [p[2], p[1], -p[0]],
  'y-90 (beyin x -> gövde +z)': (p) => [-p[2], p[1], p[0]],
  'y+90, x180': (p) => [p[2], -p[1], p[0]],
  'y-90, x180': (p) => [-p[2], -p[1], -p[0]],
};

let enIyi = null;
for (const [ad, R] of Object.entries(donusler)) {
  const P = ornek.map((p) => R(p.map((v, k) => v - merkez[k])));
  for (let tz = 15; tz <= 65; tz += 0.5)
    for (let tx = 15; tx <= 45; tx += 0.5)
      for (let ty = 2; ty <= 30; ty += 0.5) {
        let yakin = 0;
        for (const p of P) {
          const c = [
            Math.floor((p[0] + tx) / V),
            Math.floor((p[1] + ty) / V),
            Math.floor((p[2] + tz) / V),
          ];
          if (c.some((v, k) => v < 0 || v >= N[k])) continue;
          if (uz[ix(c[0], c[1], c[2])] <= 1) yakin++;
        }
        const s = yakin / P.length;
        if (!enIyi || s > enIyi.s) enIyi = { ad, s, t: [tx, ty, tz] };
      }
  console.log(ad, 'şu ana kadar en iyi:', JSON.stringify(enIyi));
}
console.log('SONUÇ', JSON.stringify({ ...enIyi, merkez }));
