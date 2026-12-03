// Uzak (HTTP) zip dosyasından yalnızca istenen girdileri indirir (Range istekleriyle).
// node araclar/zip-uzak.mjs liste <url>
// node araclar/zip-uzak.mjs al <url> <girdi-adı-düzenli-ifade> <hedef-klasör>
import { writeFileSync, mkdirSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { join, basename } from 'node:path';

const [kip, url, desen, hedef] = process.argv.slice(2);

async function aralik(bas, son) {
  for (let deneme = 0; deneme < 4; deneme++) {
    const y = await fetch(url, { headers: { Range: `bytes=${bas}-${son}` } });
    if (y.status === 206) return Buffer.from(await y.arrayBuffer());
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error('Range isteği başarısız');
}

const boyY = await fetch(url, { headers: { Range: 'bytes=0-0' } });
const toplam = Number(boyY.headers.get('content-range').split('/')[1]);
const kuyruk = await aralik(toplam - 65557, toplam - 1);
const eocd = kuyruk.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
let cdBoy = kuyruk.readUInt32LE(eocd + 12);
let cdYer = kuyruk.readUInt32LE(eocd + 16);
if (cdYer === 0xffffffff || cdBoy === 0xffffffff) {
  const z = kuyruk.lastIndexOf(Buffer.from([0x50, 0x4b, 0x06, 0x06]));
  cdBoy = Number(kuyruk.readBigUInt64LE(z + 40));
  cdYer = Number(kuyruk.readBigUInt64LE(z + 48));
}
const cd = await aralik(cdYer, cdYer + cdBoy - 1);
const girdiler = [];
for (let p = 0; p < cd.length && cd.readUInt32LE(p) === 0x02014b50;) {
  const yontem = cd.readUInt16LE(p + 10);
  let sikisik = cd.readUInt32LE(p + 20),
    acik = cd.readUInt32LE(p + 24);
  const adBoy = cd.readUInt16LE(p + 28),
    ekBoy = cd.readUInt16LE(p + 30),
    yorumBoy = cd.readUInt16LE(p + 32);
  let yer = cd.readUInt32LE(p + 42);
  const ad = cd.toString('utf8', p + 46, p + 46 + adBoy);
  let e = p + 46 + adBoy;
  const eSon = e + ekBoy;
  while (e < eSon) {
    const id = cd.readUInt16LE(e),
      boy = cd.readUInt16LE(e + 2);
    if (id === 1) {
      let q = e + 4;
      if (acik === 0xffffffff) {
        acik = Number(cd.readBigUInt64LE(q));
        q += 8;
      }
      if (sikisik === 0xffffffff) {
        sikisik = Number(cd.readBigUInt64LE(q));
        q += 8;
      }
      if (yer === 0xffffffff) yer = Number(cd.readBigUInt64LE(q));
    }
    e += 4 + boy;
  }
  girdiler.push({ ad, yontem, sikisik, acik, yer });
  p = eSon + yorumBoy;
}

if (kip === 'liste') {
  for (const g of girdiler) console.log(g.ad, g.acik);
  console.error(`${girdiler.length} girdi`);
} else {
  const re = new RegExp(desen);
  mkdirSync(hedef, { recursive: true });
  for (const g of girdiler.filter((g) => re.test(g.ad) && !g.ad.endsWith('/'))) {
    const yb = await aralik(g.yer, g.yer + 29);
    const veriYer = g.yer + 30 + yb.readUInt16LE(26) + yb.readUInt16LE(28);
    const ham = await aralik(veriYer, veriYer + g.sikisik - 1);
    const veri = g.yontem === 8 ? inflateRawSync(ham) : ham;
    writeFileSync(join(hedef, basename(g.ad)), veri);
    console.log('alındı', g.ad, veri.length);
  }
}
