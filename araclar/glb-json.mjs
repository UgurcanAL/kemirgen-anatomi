// GLB'yi tek dosyalık glTF JSON'a (gömülü veri) çevirir: node araclar/glb-json.mjs <girdi.glb> <cikti.json>
import { writeFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const [girdi, cikti] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const { json, resources } = await io.writeJSON(await io.read(girdi));
for (const b of json.buffers ?? []) {
  const veri = resources[b.uri];
  b.uri = `data:application/octet-stream;base64,${Buffer.from(veri).toString('base64')}`;
}
writeFileSync(cikti, JSON.stringify(json));
