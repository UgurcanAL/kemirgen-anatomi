// Basit PNG yazıcı ve dik izdüşüm görüntüleyici (önizleme resimleri için).
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const crcTablo = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc(buf) {
  let c = -1;
  for (const b of buf) c = crcTablo[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function parca(tur, veri) {
  const uz = Buffer.alloc(4);
  uz.writeUInt32BE(veri.length);
  const tv = Buffer.concat([Buffer.from(tur, 'latin1'), veri]);
  const c = Buffer.alloc(4);
  c.writeUInt32BE(crc(tv));
  return Buffer.concat([uz, tv, c]);
}
export function pngYaz(yol, gen, yuk, rgb) {
  const ham = Buffer.alloc((gen * 3 + 1) * yuk);
  for (let y = 0; y < yuk; y++) {
    ham[y * (gen * 3 + 1)] = 0;
    rgb.copy(ham, y * (gen * 3 + 1) + 1, y * gen * 3, (y + 1) * gen * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(gen, 0);
  ihdr.writeUInt32BE(yuk, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  writeFileSync(
    yol,
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      parca('IHDR', ihdr),
      parca('IDAT', deflateSync(ham)),
      parca('IEND', Buffer.alloc(0)),
    ]),
  );
}

/**
 * Katmanları (üçgen dizisi + renk) iki eksene izdüşürüp z-tamponla çizer.
 * eksenler: [yatay, dikey, derinlik] örn. [2, 0, 1]; derinlik büyük olan öne çıkar.
 */
export function ciz(katmanlar, eksenler, olcek, cerceve = 10) {
  const [a, b, d] = eksenler;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const { ucgen } of katmanlar)
    for (let i = 0; i < ucgen.length; i += 3)
      for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], ucgen[i + k]);
        max[k] = Math.max(max[k], ucgen[i + k]);
      }
  const gen = Math.ceil((max[a] - min[a]) * olcek) + cerceve * 2;
  const yuk = Math.ceil((max[b] - min[b]) * olcek) + cerceve * 2;
  const rgb = Buffer.alloc(gen * yuk * 3, 255);
  const z = new Float32Array(gen * yuk).fill(-Infinity);
  const px = (p) => [
    (p[a] - min[a]) * olcek + cerceve,
    yuk - ((p[b] - min[b]) * olcek + cerceve),
    p[d],
  ];
  for (const { ucgen, renk } of katmanlar) {
    for (let i = 0; i < ucgen.length; i += 9) {
      const P = [0, 1, 2].map((k) => [
        ucgen[i + k * 3],
        ucgen[i + k * 3 + 1],
        ucgen[i + k * 3 + 2],
      ]);
      const u = P[1].map((v, k) => v - P[0][k]);
      const w = P[2].map((v, k) => v - P[0][k]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const nl = Math.hypot(...n) || 1;
      const isik = 0.35 + 0.65 * Math.abs(n[d] / nl);
      const [p0, p1, p2] = P.map(px);
      const x0 = Math.max(0, Math.floor(Math.min(p0[0], p1[0], p2[0])));
      const x1 = Math.min(gen - 1, Math.ceil(Math.max(p0[0], p1[0], p2[0])));
      const y0 = Math.max(0, Math.floor(Math.min(p0[1], p1[1], p2[1])));
      const y1 = Math.min(yuk - 1, Math.ceil(Math.max(p0[1], p1[1], p2[1])));
      const alan = (p1[0] - p0[0]) * (p2[1] - p0[1]) - (p2[0] - p0[0]) * (p1[1] - p0[1]);
      if (Math.abs(alan) < 1e-9) continue;
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const cx = x + 0.5,
            cy = y + 0.5;
          const w0 = ((p1[0] - cx) * (p2[1] - cy) - (p2[0] - cx) * (p1[1] - cy)) / alan;
          const w1 = ((p2[0] - cx) * (p0[1] - cy) - (p0[0] - cx) * (p2[1] - cy)) / alan;
          const w2 = 1 - w0 - w1;
          if (w0 < 0 || w1 < 0 || w2 < 0) continue;
          const dz = w0 * p0[2] + w1 * p1[2] + w2 * p2[2];
          const j = y * gen + x;
          if (dz <= z[j]) continue;
          z[j] = dz;
          for (let k = 0; k < 3; k++) rgb[j * 3 + k] = Math.round(renk[k] * isik);
        }
    }
  }
  return { gen, yuk, rgb };
}

export const PALET = [
  ['kırmızı', [220, 40, 40]],
  ['mavi', [40, 90, 220]],
  ['yeşil', [40, 170, 60]],
  ['turuncu', [240, 140, 20]],
  ['mor', [150, 60, 200]],
  ['camgöbeği', [20, 180, 190]],
  ['pembe', [240, 100, 180]],
  ['kahverengi', [140, 90, 40]],
  ['sarı', [210, 200, 20]],
  ['gri', [120, 120, 120]],
  ['lacivert', [20, 30, 110]],
  ['zeytin', [110, 120, 30]],
];
