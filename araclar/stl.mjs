// STL okuma ve bağlantılı parçalara ayırma yardımcıları (yalnızca model hazırlama betikleri kullanır).
import { readFileSync } from 'node:fs';

/** ASCII veya ikili STL dosyasını üçgen köşe dizisine (Float32Array, 9 sayı/üçgen) çevirir. */
export function stlOku(yol) {
  const tampon = readFileSync(yol);
  const bas = tampon.subarray(0, 512).toString('latin1');
  const ikiliBoyut = tampon.length >= 84 ? 84 + tampon.readUInt32LE(80) * 50 : -1;
  if (ikiliBoyut === tampon.length) return ikiliOku(tampon);
  if (!bas.trimStart().startsWith('solid')) return ikiliOku(tampon);
  return asciiOku(tampon.toString('latin1'));
}

function ikiliOku(tampon) {
  const n = tampon.readUInt32LE(80);
  const out = new Float32Array(n * 9);
  for (let i = 0; i < n; i++) {
    const o = 84 + i * 50 + 12;
    for (let k = 0; k < 9; k++) out[i * 9 + k] = tampon.readFloatLE(o + k * 4);
  }
  return out;
}

function asciiOku(metin) {
  const sayilar = [];
  const re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g;
  let m;
  while ((m = re.exec(metin))) sayilar.push(+m[1], +m[2], +m[3]);
  return Float32Array.from(sayilar);
}

/** Aynı konumdaki köşeleri birleştirir: { konum: Float32Array, indis: Uint32Array }. */
export function kaynastir(ucgenler, hassasiyet = 1e-4) {
  const harita = new Map();
  const konum = [];
  const indis = new Uint32Array(ucgenler.length / 3);
  for (let i = 0; i < ucgenler.length; i += 3) {
    const x = ucgenler[i],
      y = ucgenler[i + 1],
      z = ucgenler[i + 2];
    const anahtar = `${Math.round(x / hassasiyet)},${Math.round(y / hassasiyet)},${Math.round(z / hassasiyet)}`;
    let id = harita.get(anahtar);
    if (id === undefined) {
      id = konum.length / 3;
      harita.set(anahtar, id);
      konum.push(x, y, z);
    }
    indis[i / 3] = id;
  }
  return { konum: Float32Array.from(konum), indis };
}

/** Köşe paylaşan üçgenleri gruplar; her grup için üçgen indis listesi döner (büyükten küçüğe). */
export function parcalara(konum, indis) {
  const nV = konum.length / 3;
  const ebeveyn = new Int32Array(nV).map((_, i) => i);
  const bul = (a) => {
    while (ebeveyn[a] !== a) a = ebeveyn[a] = ebeveyn[ebeveyn[a]];
    return a;
  };
  for (let t = 0; t < indis.length; t += 3) {
    const a = bul(indis[t]);
    for (let k = 1; k < 3; k++) {
      const b = bul(indis[t + k]);
      if (a !== b) ebeveyn[b] = a;
    }
  }
  const gruplar = new Map();
  for (let t = 0; t < indis.length / 3; t++) {
    const kok = bul(indis[t * 3]);
    if (!gruplar.has(kok)) gruplar.set(kok, []);
    gruplar.get(kok).push(t);
  }
  return [...gruplar.values()].sort((a, b) => b.length - a.length);
}

/** Bir parçanın sınır kutusu, alanı ve imzalı hacmi (kapalı yüzeyde iç/dış ayrımı için). */
export function olc(konum, indis, ucgenListesi) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  let hacim = 0;
  let alan = 0;
  for (const t of ucgenListesi) {
    const p = [0, 1, 2].map((k) => {
      const v = indis[t * 3 + k] * 3;
      return [konum[v], konum[v + 1], konum[v + 2]];
    });
    for (const q of p)
      for (let d = 0; d < 3; d++) {
        if (q[d] < min[d]) min[d] = q[d];
        if (q[d] > max[d]) max[d] = q[d];
      }
    const [a, b, c] = p;
    hacim +=
      (a[0] * (b[1] * c[2] - b[2] * c[1]) -
        a[1] * (b[0] * c[2] - b[2] * c[0]) +
        a[2] * (b[0] * c[1] - b[1] * c[0])) /
      6;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    alan +=
      Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) /
      2;
  }
  return { min, max, hacim, alan };
}
