import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import eslestirmeJson from '../data/mesh-eslestirme.json';
import type { MeshEslestirme } from '../src/lib/tipler';

const eslestirme = eslestirmeJson as MeshEslestirme;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

describe('3D modeller', () => {
  for (const m of eslestirme.modeller) {
    it(`${m.dosya}: dosya var ve eşleşen her mesh adı modelde bulunuyor`, async () => {
      const yol = `public/modeller/${m.dosya}`;
      expect(existsSync(yol)).toBe(true);
      await MeshoptDecoder.ready;
      const doc = await io.read(yol);
      const adlar = doc
        .getRoot()
        .listMeshes()
        .map((x) => x.getName());
      for (const mesh of Object.keys(m.eslesmeler)) expect(adlar).toContain(mesh);
    });
  }
});
