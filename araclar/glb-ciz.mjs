// GLB önizlemesi: node araclar/glb-ciz.mjs <dosya.glb> <cikti-oneki>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { ciz, pngYaz, PALET } from './png.mjs';
const [dosya, onek] = process.argv.slice(2);
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(dosya);
const katman = [];
doc
  .getRoot()
  .listNodes()
  .filter((n) => n.getMesh())
  .forEach((n, i) => {
    const M = n.getWorldMatrix();
    for (const p of n.getMesh().listPrimitives()) {
      const pos = p.getAttribute('POSITION'),
        ind = p.getIndices();
      const say = ind ? ind.getCount() : pos.getCount();
      const u = new Float32Array(say * 3),
        e = [0, 0, 0];
      for (let k = 0; k < say; k++) {
        pos.getElement(ind ? ind.getScalar(k) : k, e);
        for (let r = 0; r < 3; r++)
          u[k * 3 + r] = M[r] * e[0] + M[4 + r] * e[1] + M[8 + r] * e[2] + M[12 + r];
      }
      if (n.getName() !== 'govde') katman.push({ ucgen: u, renk: PALET[i % PALET.length][1] });
      console.log(PALET[i % PALET.length][0], n.getName());
    }
  });
for (const [ad, ex] of [
  ['ust', [2, 0, 1]],
  ['yan', [2, 1, 0]],
  ['on', [0, 1, 2]],
]) {
  const r = ciz(katman, ex, 5);
  pngYaz(`${onek}-${ad}.png`, r.gen, r.yuk, r.rgb);
}
