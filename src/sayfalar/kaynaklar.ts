import { h } from '../dom';
import type { Kaynak } from '../lib/tipler';
import { kaynaklar } from '../veri';

function kaynakOgesi(k: Kaynak): HTMLElement {
  return h(
    'li',
    {},
    h('p', {}, k.kunye),
    k.url
      ? h(
          'p',
          {},
          h(
            'a',
            { href: k.url, rel: 'noopener noreferrer', target: '_blank' },
            k.url,
            h('span', { class: 'gorunmez' }, ' (yeni sekmede açılır)'),
          ),
        )
      : null,
    k.lisans ? h('p', {}, `Lisans: ${k.lisans}`) : null,
    h('p', { class: 'kaynak' }, `Erişim tarihi: ${k.erisim}`),
    k.not ? h('p', { class: 'kaynak' }, k.not) : null,
  );
}

export function kaynaklarSayfasi(): HTMLElement {
  const terim = kaynaklar.filter((k) => k.tur === 'terim');
  const model = kaynaklar.filter((k) => k.tur === 'model');
  return h(
    'section',
    { 'aria-labelledby': 'baslik' },
    h('h1', { id: 'baslik' }, 'Kaynaklar ve Atıflar'),
    h(
      'p',
      {},
      'Resmî Latince veteriner anatomi terminolojisi için referans: Nomina Anatomica Veterinaria (NAV). Türkçe karşılıklar aşağıdaki kaynaklardan alınır ve uzman doğrulamasından geçene kadar "Doğrulanmadı" olarak işaretlenir.',
    ),
    h('h2', {}, 'Terim kaynakları'),
    h('ul', { class: 'kaynak-listesi' }, ...terim.map(kaynakOgesi)),
    h('h2', {}, '3D modeller'),
    model.length
      ? h('ul', { class: 'kaynak-listesi' }, ...model.map(kaynakOgesi))
      : h(
          'p',
          {},
          'Henüz model eklenmedi. Yalnızca lisansı doğrulanmış açık lisanslı modeller kullanılır.',
        ),
    h('h2', {}, 'Yazılım'),
    h(
      'p',
      {},
      'Sitenin kodu MIT lisansıyla açıktır. 3D görüntüleme için three.js (MIT) kullanılır.',
    ),
  );
}
