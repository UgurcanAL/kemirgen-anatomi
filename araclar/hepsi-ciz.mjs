// Ham STL dosyalarını birlikte çizer (yerleşimi kontrol etmek için).
import { stlOku } from './stl.mjs';
import { ciz, pngYaz, PALET } from './png.mjs';
const [cikti, ...dosyalar] = process.argv.slice(2);
const katman = dosyalar.map((d, i) => ({ ucgen: stlOku(d), renk: PALET[i][1] }));
dosyalar.forEach((d, i) => console.log(PALET[i][0], d.split('/').pop()));
for (const [ad, ex] of [
  ['ust', [2, 0, 1]],
  ['yan', [2, 1, 0]],
]) {
  const r = ciz(katman, ex, 4);
  pngYaz(`${cikti}-${ad}.png`, r.gen, r.yuk, r.rgb);
}
