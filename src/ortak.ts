import { h } from './dom';
import { depo, type Tercihler } from './lib/depolama';
import { TODO, type Terim } from './lib/tipler';

export function rozet(t: Terim): HTMLElement {
  return t.dogrulama === 'dogrulandi'
    ? h('span', { class: 'rozet rozet-onay' }, 'Uzman doğruladı')
    : h('span', { class: 'rozet rozet-bekliyor' }, 'Doğrulanmadı');
}

/** TODO yer tutucusunu öğrenciye anlaşılır biçimde gösterir. */
export function alanMetni(deger: string): HTMLElement | string {
  return deger === TODO ? h('span', { class: 'eksik' }, 'kaynak bekleniyor') : deger;
}

/** TR / LA / EN göster-gizle anahtarı. Tercih yalnızca bu cihazda saklanır. */
export function dilAnahtari(degisince: (t: Tercihler) => void): HTMLElement {
  const tercih = depo.tercihler();
  const kutu = (kod: 'la' | 'tr' | 'en', etiket: string) =>
    h(
      'label',
      { class: 'secim' },
      h('input', {
        type: 'checkbox',
        checked: tercih.diller[kod],
        onchange: (e: Event) => {
          tercih.diller[kod] = (e.target as HTMLInputElement).checked;
          depo.tercihleriKaydet(tercih);
          degisince(tercih);
        },
      }),
      ' ',
      etiket,
    );
  return h(
    'fieldset',
    { class: 'dil-anahtari' },
    h('legend', {}, 'Gösterilen diller'),
    kutu('la', 'LA – Latince'),
    kutu('tr', 'TR – Türkçe'),
    kutu('en', 'EN – İngilizce'),
  );
}

export function dilSiniflariniUygula(kap: HTMLElement, t: Tercihler): void {
  kap.classList.toggle('gizle-la', !t.diller.la);
  kap.classList.toggle('gizle-tr', !t.diller.tr);
  kap.classList.toggle('gizle-en', !t.diller.en);
}

export function bosVeriMesaji(): HTMLElement {
  return h(
    'div',
    { class: 'bilgi' },
    h('p', {}, 'Henüz terim eklenmedi.'),
    h(
      'p',
      {},
      'Terimler, kaynakları doğrulandıkça eklenecek. Kaynağı bilinmeyen hiçbir terim bu sitede yer almaz.',
    ),
  );
}
