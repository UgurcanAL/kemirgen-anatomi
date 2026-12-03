// Voksel hacimleri: Analyze (.hdr/.img) okuma, bulanıklaştırma ve yüzey çıkarma (surface nets).
import { readFileSync } from 'node:fs';

/** Analyze 7.5 dosyası okur: { X, Y, Z, voksel, veri } */
export function analyzeOku(onek) {
  const h = readFileSync(`${onek}.hdr`);
  const [X, Y, Z] = [h.readInt16LE(42), h.readInt16LE(44), h.readInt16LE(46)];
  const tur = h.readInt16LE(70);
  const voksel = h.readFloatLE(80);
  const b = readFileSync(`${onek}.img`);
  let veri;
  if (tur === 2) veri = new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
  else if (tur === 4)
    veri = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  else throw new Error(`Desteklenmeyen veri türü ${tur}`);
  if (veri.length !== X * Y * Z) throw new Error('Boyut uyuşmuyor');
  return { X, Y, Z, voksel, veri };
}

/** .cls dosyasındaki sınıf adları (indis sırasıyla). */
export function sinifAdlari(onek) {
  return readFileSync(`${onek}.cls`, 'utf8')
    .match(/ClassNames=(.*)/)[1]
    .trim()
    .split('|');
}

/** Ayrılabilir Gauss bulanıklığı (yerinde değil, yeni dizi döner). */
export function bulaniklastir(alan, nx, ny, nz, sigma) {
  const r = Math.max(1, Math.ceil(sigma * 2.5));
  const cekirdek = Array.from({ length: 2 * r + 1 }, (_, i) =>
    Math.exp(-((i - r) ** 2) / (2 * sigma * sigma)),
  );
  const top = cekirdek.reduce((a, b) => a + b, 0);
  for (let i = 0; i < cekirdek.length; i++) cekirdek[i] /= top;
  let a = Float32Array.from(alan);
  let b = new Float32Array(a.length);
  const adimlar = [1, nx, nx * ny];
  const boylar = [nx, ny, nz];
  for (let eksen = 0; eksen < 3; eksen++) {
    const adim = adimlar[eksen];
    const n = boylar[eksen];
    for (let i = 0; i < a.length; i++) {
      const konum = Math.floor(i / adim) % n;
      let t = 0;
      for (let k = -r; k <= r; k++) {
        const q = konum + k;
        if (q >= 0 && q < n) t += a[i + k * adim] * cekirdek[k + r];
      }
      b[i] = t;
    }
    [a, b] = [b, a];
  }
  return a;
}

/**
 * Naive surface nets: alan > esik bölgesinin yüzeyi. Köşeler voksel koordinatında.
 * Üçgenler dışa bakacak biçimde döndürülür (işaretli hacim pozitif).
 */
export function yuzeyCikar(alan, nx, ny, nz, esik = 0.5) {
  const hucre = new Int32Array(nx * ny * nz).fill(-1);
  const konum = [];
  const ic = (i) => alan[i] > esik;
  const id = (x, y, z) => x + nx * (y + ny * z);
  const kenarlar = [
    [0, 1],
    [2, 3],
    [4, 5],
    [6, 7],
    [0, 2],
    [1, 3],
    [4, 6],
    [5, 7],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ];
  const kose = [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [1, 1, 0],
    [0, 0, 1],
    [1, 0, 1],
    [0, 1, 1],
    [1, 1, 1],
  ];
  for (let z = 0; z < nz - 1; z++)
    for (let y = 0; y < ny - 1; y++)
      for (let x = 0; x < nx - 1; x++) {
        const d = kose.map(([a, b, c]) => alan[id(x + a, y + b, z + c)]);
        let maske = 0;
        for (let k = 0; k < 8; k++) if (d[k] > esik) maske |= 1 << k;
        if (maske === 0 || maske === 255) continue;
        let sx = 0,
          sy = 0,
          sz = 0,
          n = 0;
        for (const [p, q] of kenarlar) {
          if (d[p] > esik === d[q] > esik) continue;
          const t = (esik - d[p]) / (d[q] - d[p]);
          sx += kose[p][0] + t * (kose[q][0] - kose[p][0]);
          sy += kose[p][1] + t * (kose[q][1] - kose[p][1]);
          sz += kose[p][2] + t * (kose[q][2] - kose[p][2]);
          n++;
        }
        hucre[id(x, y, z)] = konum.length / 3;
        konum.push(x + sx / n, y + sy / n, z + sz / n);
      }
  const indis = [];
  const dortgen = (a, b, c, d, ters) => {
    if (ters) indis.push(a, c, b, a, d, c);
    else indis.push(a, b, c, a, c, d);
  };
  for (let z = 1; z < nz - 1; z++)
    for (let y = 1; y < ny - 1; y++)
      for (let x = 1; x < nx - 1; x++) {
        const i0 = ic(id(x, y, z));
        const c = hucre[id(x, y, z)];
        // Eksen i için u=(i+1)%3, v=(i+2)%3: dörtgen c, c-u, c-u-v, c-v.
        if (i0 !== ic(id(x + 1, y, z)))
          dortgen(
            c,
            hucre[id(x, y - 1, z)],
            hucre[id(x, y - 1, z - 1)],
            hucre[id(x, y, z - 1)],
            i0,
          );
        if (i0 !== ic(id(x, y + 1, z)))
          dortgen(
            c,
            hucre[id(x, y, z - 1)],
            hucre[id(x - 1, y, z - 1)],
            hucre[id(x - 1, y, z)],
            i0,
          );
        if (i0 !== ic(id(x, y, z + 1)))
          dortgen(
            c,
            hucre[id(x - 1, y, z)],
            hucre[id(x - 1, y - 1, z)],
            hucre[id(x, y - 1, z)],
            i0,
          );
      }
  const k = Float32Array.from(konum);
  const ind = Uint32Array.from(indis);
  // Yön denetimi: işaretli hacim negatifse tüm üçgenleri çevir.
  let hacim = 0;
  for (let i = 0; i < ind.length; i += 3) {
    const [a, b, c] = [ind[i] * 3, ind[i + 1] * 3, ind[i + 2] * 3];
    hacim +=
      k[a] * (k[b + 1] * k[c + 2] - k[b + 2] * k[c + 1]) -
      k[a + 1] * (k[b] * k[c + 2] - k[b + 2] * k[c]) +
      k[a + 2] * (k[b] * k[c + 1] - k[b + 1] * k[c]);
  }
  if (hacim < 0)
    for (let i = 0; i < ind.length; i += 3) [ind[i + 1], ind[i + 2]] = [ind[i + 2], ind[i + 1]];
  return { konum: k, indis: ind };
}

/** Taubin yumuşatma (hacmi korur). */
export function yumusat(konum, indis, tekrar = 10, lambda = 0.5, mu = -0.53) {
  const n = konum.length / 3;
  const komsu = Array.from({ length: n }, () => new Set());
  for (let i = 0; i < indis.length; i += 3) {
    const [a, b, c] = [indis[i], indis[i + 1], indis[i + 2]];
    komsu[a].add(b).add(c);
    komsu[b].add(a).add(c);
    komsu[c].add(a).add(b);
  }
  const liste = komsu.map((s) => [...s]);
  const adim = (f) => {
    const yeni = Float32Array.from(konum);
    for (let v = 0; v < n; v++) {
      const ks = liste[v];
      if (!ks.length) continue;
      let x = 0,
        y = 0,
        z = 0;
      for (const k of ks) {
        x += konum[k * 3];
        y += konum[k * 3 + 1];
        z += konum[k * 3 + 2];
      }
      yeni[v * 3] += f * (x / ks.length - konum[v * 3]);
      yeni[v * 3 + 1] += f * (y / ks.length - konum[v * 3 + 1]);
      yeni[v * 3 + 2] += f * (z / ks.length - konum[v * 3 + 2]);
    }
    konum.set(yeni);
  };
  for (let t = 0; t < tekrar; t++) {
    adim(lambda);
    adim(mu);
  }
  return konum;
}

/** İndisli ağı düz üçgen listesine çevirir. */
export function ucgenListesi(konum, indis) {
  const o = new Float32Array(indis.length * 3);
  for (let i = 0; i < indis.length; i++)
    o.set(konum.subarray(indis[i] * 3, indis[i] * 3 + 3), i * 3);
  return o;
}
