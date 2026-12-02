import { describe, expect, it } from 'vitest';
import terimlerJson from '../data/terimler.json';
import kaynaklarJson from '../data/kaynaklar.json';
import eslestirmeJson from '../data/mesh-eslestirme.json';
import { eslestirmeyiDogrula, kaynaklariDogrula, terimleriDogrula } from '../src/lib/sema';
import type { Kaynak, Terim } from '../src/lib/tipler';
import { testKaynak, testTerim } from './ornek-veri';

describe('gerçek veri dosyaları (CI bu testle hatalı veriyi yayına çıkarmaz)', () => {
  const kaynaklar = kaynaklarJson as Kaynak[];
  const terimler = terimlerJson as unknown as Terim[];

  it('kaynaklar.json geçerli', () => {
    expect(kaynaklariDogrula(kaynaklarJson)).toEqual([]);
  });

  it('terimler.json geçerli', () => {
    expect(terimleriDogrula(terimlerJson, kaynaklar)).toEqual([]);
  });

  it('mesh-eslestirme.json yalnızca var olan terimlere bağlı', () => {
    expect(eslestirmeyiDogrula(eslestirmeJson, terimler)).toEqual([]);
  });
});

describe('terimleriDogrula', () => {
  const k = [testKaynak];

  it('geçerli terimi kabul eder', () => {
    expect(terimleriDogrula([testTerim(1)], k)).toEqual([]);
  });

  it('tekrarlı id yakalar', () => {
    const h = terimleriDogrula([testTerim(1), testTerim(1)], k);
    expect(h.some((x) => x.includes('tekrarlı id'))).toBe(true);
  });

  it('eksik zorunlu alanı yakalar', () => {
    const eksik: Partial<Terim> = testTerim(1);
    delete eksik.latin;
    const h = terimleriDogrula([eksik], k);
    expect(h.some((x) => x.includes('"latin"'))).toBe(true);
  });

  it('boş Latince adı yakalar', () => {
    const h = terimleriDogrula([testTerim(1, { latin: ' ' })], k);
    expect(h.some((x) => x.includes('boş olamaz'))).toBe(true);
  });

  it('geçersiz sistem / tür / doğrulama değerini yakalar', () => {
    const kotu = { ...testTerim(1), sistem: 'sinir', tur: 'sicanf', dogrulama: 'evet' };
    const h = terimleriDogrula([kotu], k);
    expect(h.filter((x) => x.includes('şunlardan biri'))).toHaveLength(3);
  });

  it('bilinmeyen kaynak kimliğini yakalar', () => {
    const h = terimleriDogrula([testTerim(1, { kaynak: ['uydurma'] })], k);
    expect(h.some((x) => x.includes('bilinmeyen kaynak'))).toBe(true);
  });

  it('kaynaksız terimi reddeder', () => {
    const h = terimleriDogrula([testTerim(1, { kaynak: [] })], k);
    expect(h.some((x) => x.includes('en az bir'))).toBe(true);
  });

  it('"dogrulandi" için doğrulayan bilgisini ister', () => {
    expect(terimleriDogrula([testTerim(1, { dogrulama: 'dogrulandi' })], k)).not.toEqual([]);
    expect(
      terimleriDogrula(
        [testTerim(1, { dogrulama: 'dogrulandi', notlar: 'dogrulayan: uzman, 2026-12-01' })],
        k,
      ),
    ).toEqual([]);
  });

  it('geçersiz id biçimini yakalar', () => {
    const h = terimleriDogrula([testTerim(1, { id: 'Büyük Harf' })], k);
    expect(h.some((x) => x.includes('id yalnızca'))).toBe(true);
  });
});

describe('kaynaklariDogrula', () => {
  it('ND lisanslı modeli reddeder', () => {
    const model = { ...testKaynak, id: 'model-x', tur: 'model', lisans: 'CC-BY-ND-4.0' };
    expect(kaynaklariDogrula([model]).some((x) => x.includes('izinli değil'))).toBe(true);
  });

  it('CC BY modeli kabul eder', () => {
    const model = { ...testKaynak, id: 'model-x', tur: 'model', lisans: 'CC-BY-4.0' };
    expect(kaynaklariDogrula([model])).toEqual([]);
  });
});

describe('eslestirmeyiDogrula', () => {
  it('eşleştirmede olmayan terim id’sini yakalar', () => {
    const e = { modeller: [{ dosya: 'a.glb', eslesmeler: { Mesh_1: 'yok-boyle-terim' } }] };
    const h = eslestirmeyiDogrula(e, [testTerim(1)]);
    expect(h).toHaveLength(1);
  });

  it('geçerli eşleştirmeyi kabul eder', () => {
    const e = { modeller: [{ dosya: 'a.glb', eslesmeler: { Mesh_1: 'test-1' } }] };
    expect(eslestirmeyiDogrula(e, [testTerim(1)])).toEqual([]);
  });
});
