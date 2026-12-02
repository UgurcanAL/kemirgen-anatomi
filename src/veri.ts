import terimlerJson from '../data/terimler.json';
import kaynaklarJson from '../data/kaynaklar.json';
import type { Kaynak, Terim } from './lib/tipler';

// Şema, derleme öncesi testlerde (tests/sema.test.ts) doğrulanır; burada yeniden denetlenmez.
export const terimler = terimlerJson as unknown as Terim[];
export const kaynaklar = kaynaklarJson as Kaynak[];

export function kaynakBul(id: string): Kaynak | undefined {
  return kaynaklar.find((k) => k.id === id);
}
