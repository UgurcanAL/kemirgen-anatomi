import { h } from '../dom';
import { trSirala } from '../lib/normalize';
import { SISTEM_ADLARI, SISTEMLER, TODO, TUR_ADLARI } from '../lib/tipler';
import { bosVeriMesaji } from '../ortak';
import { terimler } from '../veri';

export function yazdir(): HTMLElement {
  const sayfa = h(
    'section',
    { 'aria-labelledby': 'baslik', class: 'yazdir-sayfasi' },
    h('h1', { id: 'baslik' }, 'Yazdırılabilir terim listesi'),
    h(
      'p',
      { class: 'uyari-yazdir' },
      'Eğitim amaçlıdır; terimler uzman doğrulaması sürecindedir. "Doğrulanmadı" işaretli terimleri kesin bilgi olarak kullanmayın.',
    ),
  );
  if (terimler.length === 0) {
    sayfa.append(bosVeriMesaji());
    return sayfa;
  }

  sayfa.append(
    h(
      'button',
      { type: 'button', class: 'dugme ana yazdirma', onclick: () => window.print() },
      'Yazdır',
    ),
  );

  for (const s of SISTEMLER) {
    const grup = terimler.filter((t) => t.sistem === s).sort((a, b) => trSirala(a.latin, b.latin));
    if (grup.length === 0) continue;
    sayfa.append(
      h('h2', {}, SISTEM_ADLARI[s]),
      h(
        'table',
        { class: 'yazdir-tablo' },
        h(
          'thead',
          {},
          h(
            'tr',
            {},
            ...['Latince', 'Türkçe', 'İngilizce', 'Bölge', 'Tür', 'Durum'].map((b) =>
              h('th', { scope: 'col' }, b),
            ),
          ),
        ),
        h(
          'tbody',
          {},
          ...grup.map((t) =>
            h(
              'tr',
              {},
              h('td', { lang: 'la' }, t.latin),
              h('td', { lang: 'tr' }, t.tr === TODO ? '—' : t.tr),
              h('td', { lang: 'en' }, t.en === TODO ? '—' : t.en),
              h('td', {}, t.bolge),
              h('td', {}, TUR_ADLARI[t.tur]),
              h('td', {}, t.dogrulama === 'dogrulandi' ? 'Doğrulandı' : 'Doğrulanmadı'),
            ),
          ),
        ),
      ),
    );
  }
  return sayfa;
}
