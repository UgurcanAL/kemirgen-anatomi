// Üçgen listelerinden (Float32Array, 9 sayı = 1 üçgen) sadeleştirilmiş GLB yazar.
import { statSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { weld, simplifyPrimitive, dedup, prune, meshopt } from '@gltf-transform/functions';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

/** Meshopt sıkıştırmasını yazıp okuyabilen NodeIO. */
export async function glbIO() {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.encoder': MeshoptEncoder,
    'meshopt.decoder': MeshoptDecoder,
  });
}

/** Kayıpsız sayılabilecek nicemleme + meshopt sıkıştırması (EXT_meshopt_compression). */
export async function sikistir(doc) {
  await MeshoptEncoder.ready;
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
}

export const ucgenSay = (m) => {
  const p = m.listPrimitives()[0];
  return (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3;
};

/**
 * parcalar: { ad, ucgen, renk:[r,g,b], oran, saydam?, alfa? }[]
 * ad: GLB'deki mesh adı (mesh-eslestirme.json bunu kullanır). oran: bırakılacak üçgen oranı.
 */
export async function glbYaz(dosya, parcalar) {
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
      .setBaseColorFactor([...p.renk, p.saydam ? (p.alfa ?? 0.25) : 1])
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
  await doc.transform(dedup(), prune());
  await sikistir(doc);
  await (await glbIO()).write(dosya, doc);
  const ucgen = doc
    .getRoot()
    .listMeshes()
    .map((m) => `${m.getName()}=${ucgenSay(m)}`);
  console.log(dosya, (statSync(dosya).size / 1024).toFixed(0), 'KB', ucgen.join(' '));
}
