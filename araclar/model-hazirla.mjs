// Ham modellerden sitede kullanılan GLB dosyalarını üretir.
// Önce: araclar/bosluk-ayir.mjs ile modeller-ham/ara/ altındaki parça dosyaları üretilmiş olmalı
// (komutlar README'deki "3D modelleri yeniden üretme" bölümünde).
// Kullanım: node araclar/model-hazirla.mjs
import { readFileSync, mkdirSync, statSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import {
  weld,
  simplify,
  simplifyPrimitive,
  quantize,
  dedup,
  prune,
} from '@gltf-transform/functions';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';
import { stlOku } from './stl.mjs';

const HAM = 'modeller-ham';
const ARA = `${HAM}/ara`;
const ZEN = `${HAM}/zenodo/mgraeser-3DAnatomicalRatModel-face987`;
const CIKTI = 'public/modeller';
mkdirSync(CIKTI, { recursive: true });

const binOku = (yol) => {
  const b = readFileSync(yol);
  return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);
};

// Beyin yerleşimi: araclar/beyin-yerlestir.mjs ve deri yükseklik haritasından (README'de açıklandı).
// Beyin x ekseni gövde z eksenine, tek parçalı arka bölüm (beyincik) kaudale bakacak biçimde.
const BEYIN_MERKEZ = [13.5, 6.6, 10.5];
const BEYIN_YER = [28.5, 32, 37.5];
function beyinDonustur(f) {
  const o = new Float32Array(f.length);
  for (let i = 0; i < f.length; i += 3) {
    const x = f[i] - BEYIN_MERKEZ[0],
      y = f[i + 1] - BEYIN_MERKEZ[1],
      z = f[i + 2] - BEYIN_MERKEZ[2];
    o[i] = z + BEYIN_YER[0];
    o[i + 1] = y + BEYIN_YER[1];
    o[i + 2] = -x + BEYIN_YER[2];
  }
  return o;
}

// Kalp/damar ayrımı: ince kesmede (2a-2) kalp+damarlar birlikte, kalın kesmede (2aK-1) yalnız kalp.
function fark(a, b) {
  const anahtar = (f, i) => Array.from(f.subarray(i, i + 9), (v) => v.toFixed(3)).join(',');
  const kume = new Set();
  for (let i = 0; i < b.length; i += 9) kume.add(anahtar(b, i));
  const out = [];
  for (let i = 0; i < a.length; i += 9)
    if (!kume.has(anahtar(a, i))) out.push(...a.subarray(i, i + 9));
  return Float32Array.from(out);
}

const kalp = binOku(`${ARA}/2aK-1.bin`);
/** ad: GLB'deki mesh adı (mesh-eslestirme.json bunu kullanır). oran: bırakılacak üçgen oranı. */
const ORGANLAR = [
  {
    ad: 'beyin-arka',
    ucgen: beyinDonustur(binOku(`${ARA}/1-0.bin`)),
    renk: [0.93, 0.72, 0.68],
    oran: 0.5,
  },
  {
    ad: 'beyin-yarikure-1',
    ucgen: beyinDonustur(binOku(`${ARA}/1-1.bin`)),
    renk: [0.95, 0.78, 0.74],
    oran: 0.5,
  },
  {
    ad: 'beyin-yarikure-2',
    ucgen: beyinDonustur(binOku(`${ARA}/1-2.bin`)),
    renk: [0.95, 0.78, 0.74],
    oran: 0.5,
  },
  { ad: 'karaciger', ucgen: binOku(`${ARA}/2a-0.bin`), renk: [0.55, 0.18, 0.16], oran: 0.06 },
  { ad: 'akciger-sag', ucgen: binOku(`${ARA}/2a-1.bin`), renk: [0.93, 0.6, 0.62], oran: 0.1 },
  { ad: 'akciger-sol', ucgen: binOku(`${ARA}/2a-4.bin`), renk: [0.93, 0.6, 0.62], oran: 0.1 },
  { ad: 'kalp', ucgen: kalp, renk: [0.75, 0.15, 0.2], oran: 0.12 },
  {
    ad: 'damarlar',
    ucgen: fark(binOku(`${ARA}/2a-2.bin`), kalp),
    renk: [0.45, 0.25, 0.6],
    oran: 0.15,
  },
  { ad: 'bobrek-sag', ucgen: binOku(`${ARA}/2a-3.bin`), renk: [0.6, 0.3, 0.2], oran: 0.12 },
  { ad: 'bobrek-sol', ucgen: binOku(`${ARA}/3-0.bin`), renk: [0.6, 0.3, 0.2], oran: 0.12 },
  { ad: 'dalak', ucgen: binOku(`${ARA}/3-1.bin`), renk: [0.5, 0.15, 0.3], oran: 0.15 },
  {
    ad: 'govde',
    ucgen: stlOku(`${ZEN}/4SupportSkin.STL`),
    renk: [0.92, 0.88, 0.78],
    oran: 0.05,
    saydam: true,
  },
];

const ucgenSay = (m) => {
  const p = m.listPrimitives()[0];
  return (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3;
};

async function glbYaz(dosya, parcalar) {
  const doc = new Document();
  doc.createBuffer();
  const sahne = doc.createScene('sahne');
  for (const p of parcalar) {
    const konum = doc.createAccessor().setType('VEC3').setArray(p.ucgen);
    const indis = doc
      .createAccessor()
      .setType('SCALAR')
      .setArray(Uint32Array.from({ length: p.ucgen.length / 3 }, (_, i) => i));
    const mat = doc
      .createMaterial(p.ad)
      .setBaseColorFactor([...p.renk, p.saydam ? 0.25 : 1])
      .setRoughnessFactor(0.7)
      .setMetallicFactor(0)
      .setAlphaMode(p.saydam ? 'BLEND' : 'OPAQUE')
      .setDoubleSided(!!p.saydam);
    const prim = doc
      .createPrimitive()
      .setAttribute('POSITION', konum)
      .setIndices(indis)
      .setMaterial(mat);
    const mesh = doc.createMesh(p.ad).addPrimitive(prim).setExtras({ oran: p.oran });
    sahne.addChild(doc.createNode(p.ad).setMesh(mesh));
  }
  await MeshoptSimplifier.ready;
  await doc.transform(weld());
  // Her mesh kendi oranıyla sadeleştirilir.
  for (const mesh of doc.getRoot().listMeshes()) {
    const oran = mesh.getExtras().oran;
    for (const prim of mesh.listPrimitives()) {
      simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio: oran, error: 0.002 });
    }
    mesh.setExtras({});
  }
  // Normaller dosyaya yazılmaz (köşeleri ayırır, boyutu büyütür); görüntüleyici kendisi hesaplar.
  await doc.transform(dedup(), prune(), quantize());
  await new NodeIO().registerExtensions(ALL_EXTENSIONS).write(dosya, doc);
  const ucgen = doc
    .getRoot()
    .listMeshes()
    .map((m) => `${m.getName()}=${ucgenSay(m)}`);
  console.log(dosya, (statSync(dosya).size / 1024).toFixed(0), 'KB', ucgen.join(' '));
}

await glbYaz(`${CIKTI}/sican-organlar.glb`, ORGANLAR);

// İskelet: NIH modeli tek parça; yalnızca sadeleştirilir.
{
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.read(`${HAM}/nih/rat_skeleton.glb`);
  await MeshoptSimplifier.ready;
  for (const m of doc.getRoot().listMeshes())
    for (const prim of m.listPrimitives()) prim.setAttribute('NORMAL', null);
  await doc.transform(
    weld(),
    simplify({ simplifier: MeshoptSimplifier, ratio: 0.35, error: 0.002 }),
    dedup(),
    prune(),
    quantize(),
  );
  for (const m of doc.getRoot().listMeshes()) m.setName('iskelet');
  for (const n of doc.getRoot().listNodes()) if (n.getMesh()) n.setName('iskelet');
  const dosya = `${CIKTI}/sican-iskelet.glb`;
  await io.write(dosya, doc);
  const u = ucgenSay(doc.getRoot().listMeshes()[0]);
  console.log(dosya, (statSync(dosya).size / 1024).toFixed(0), 'KB', `iskelet=${u}`);
}
