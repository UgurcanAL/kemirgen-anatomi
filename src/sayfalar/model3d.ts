import { h } from '../dom';

/** Aşama 2: model seçimi yapılana kadar yer tutucu. three.js bu sayfada tembel yüklenecek. */
export function model3d(): HTMLElement {
  return h(
    'section',
    { 'aria-labelledby': 'baslik', class: 'metin' },
    h('h1', { id: 'baslik' }, '3D görüntüleyici'),
    h(
      'p',
      {},
      '3D görüntüleyici hazırlanıyor. Yalnızca lisansı doğrulanmış açık lisanslı modeller kullanılacak.',
    ),
    h(
      'p',
      {},
      'Bu sayfanın metin karşılığı her zaman vardır: tüm yapıları ',
      h('a', { href: '#terimler' }, 'Terimler'),
      ' sayfasında listeleyebilirsiniz.',
    ),
  );
}
