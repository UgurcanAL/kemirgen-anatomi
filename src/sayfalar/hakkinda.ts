import { h } from '../dom';
import { depo } from '../lib/depolama';
import { duyur } from '../dom';

export function hakkinda(): HTMLElement {
  return h(
    'section',
    { 'aria-labelledby': 'baslik', class: 'metin' },
    h('h1', { id: 'baslik' }, 'Hakkında'),
    h(
      'p',
      {},
      'Bu site, lise öğrencilerinin sıçan ve fare anatomisindeki kemik, kas ve organ adlarını Latince, Türkçe ve İngilizce olarak öğrenmesi için hazırlanmıştır. Bir TÜBİTAK 4004 projesi kapsamında kullanılır.',
    ),
    h('h2', {}, '3R yaklaşımı'),
    h(
      'p',
      {},
      'Proje, hayvan kullanımında Yerine koyma, Azaltma ve İyileştirme (3R) ilkelerini temel alır. Site yalnızca anatomi öğretir; dijital modeller ve terim çalışması, canlı hayvan kullanmadan öğrenmeyi destekler.',
    ),
    h('h2', {}, 'Terimlerin doğrulanması'),
    h(
      'p',
      {},
      'Her terimin kaynağı belirtilir. Terimler bir veteriner anatomi uzmanı tarafından kontrol edilene kadar "Doğrulanmadı" rozetiyle gösterilir. Kaynağı bilinmeyen terim siteye eklenmez.',
    ),
    h('h2', {}, 'Gizlilik'),
    h(
      'ul',
      {},
      h('li', {}, 'Bu site çerez, reklam, analitik veya izleme aracı kullanmaz.'),
      h('li', {}, 'Ad, e-posta gibi hiçbir kişisel bilgi istenmez; form yoktur.'),
      h(
        'li',
        {},
        'Sınav sonuçları ve dil tercihleri yalnızca bu cihazdaki tarayıcıda (localStorage) saklanır, hiçbir sunucuya gönderilmez.',
      ),
      h(
        'li',
        {},
        'Site GitHub Pages üzerinde barındırılır. GitHub, her web sunucusu gibi teknik erişim kayıtları (ör. IP adresi) tutabilir; bu kayıtlara proje ekibinin erişimi yoktur.',
      ),
    ),
    h(
      'button',
      {
        type: 'button',
        class: 'dugme',
        onclick: () => {
          depo.hepsiniSil();
          duyur('Bu cihazdaki tüm site verileri silindi.');
        },
      },
      'Bu cihazdaki verilerimi sil',
    ),
  );
}
