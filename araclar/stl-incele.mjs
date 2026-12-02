// Kullanım: node araclar/stl-incele.mjs <dosya.stl> ...
// Her dosyadaki bağlantılı parçaları, üçgen sayısını, sınır kutusunu ve hacmini yazdırır.
import { basename } from 'node:path';
import { stlOku, kaynastir, parcalara, olc } from './stl.mjs';

const f = (n) => n.toFixed(1);
for (const yol of process.argv.slice(2)) {
  const { konum, indis } = kaynastir(stlOku(yol));
  const gruplar = parcalara(konum, indis);
  console.log(`\n${basename(yol)}: ${indis.length / 3} üçgen, ${gruplar.length} parça`);
  gruplar.slice(0, 40).forEach((g, i) => {
    const { min, max, hacim } = olc(konum, indis, g);
    console.log(
      `  #${i} üçgen=${g.length} hacim=${f(hacim)} min=(${min.map(f)}) max=(${max.map(f)})`,
    );
  });
}
