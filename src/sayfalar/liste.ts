import { duyur, h } from '../dom';
import { BOS_FILTRE, bolgeler, filtrele, type Filtre } from '../lib/filtre';
import { depo } from '../lib/depolama';
import { SISTEM_ADLARI, SISTEMLER, TUR_ADLARI, type Terim } from '../lib/tipler';
import { alanMetni, bosVeriMesaji, dilAnahtari, dilSiniflariniUygula, rozet } from '../ortak';
import { kaynakBul, terimler } from '../veri';

function terimKarti(t: Terim): HTMLElement {
  const kaynakMetni = t.kaynak.map((id) => kaynakBul(id)?.kunye ?? id).join(' · ');
  return h(
    'li',
    { class: 'terim' },
    h(
      'article',
      { 'aria-labelledby': `t-${t.id}` },
      h(
        'div',
        { class: 'terim-ust' },
        h('h3', { id: `t-${t.id}`, class: 'dil-la', lang: 'la' }, t.latin),
        rozet(t),
      ),
      h(
        'dl',
        { class: 'diller' },
        h('div', { class: 'dil-tr' }, h('dt', {}, 'TR'), h('dd', { lang: 'tr' }, alanMetni(t.tr))),
        h('div', { class: 'dil-en' }, h('dt', {}, 'EN'), h('dd', { lang: 'en' }, alanMetni(t.en))),
      ),
      h(
        'p',
        { class: 'etiketler' },
        `${SISTEM_ADLARI[t.sistem]} · ${t.bolge} · ${TUR_ADLARI[t.tur]}`,
      ),
      t.aciklama ? h('p', {}, alanMetni(t.aciklama)) : null,
      h('p', { class: 'kaynak' }, 'Kaynak: ', kaynakMetni),
    ),
  );
}

function secim(
  etiket: string,
  ad: string,
  secenekler: [string, string][],
  degisince: (v: string) => void,
): HTMLElement {
  const id = `f-${ad}`;
  return h(
    'div',
    { class: 'alan' },
    h('label', { for: id }, etiket),
    h(
      'select',
      { id, onchange: (e: Event) => degisince((e.target as HTMLSelectElement).value) },
      h('option', { value: '' }, 'Hepsi'),
      ...secenekler.map(([v, ad]) => h('option', { value: v }, ad)),
    ),
  );
}

export function liste(): HTMLElement {
  const sayfa = h(
    'section',
    { 'aria-labelledby': 'baslik' },
    h('h1', { id: 'baslik' }, 'Terimler'),
  );
  if (terimler.length === 0) {
    sayfa.append(bosVeriMesaji());
    return sayfa;
  }

  const filtre: Filtre = { ...BOS_FILTRE };
  const sonucListesi = h('ul', { class: 'terim-listesi' });
  const sayac = h('p', { class: 'sayac', 'aria-live': 'polite' });

  const ciz = () => {
    const sonuc = filtrele(terimler, filtre);
    sonucListesi.replaceChildren(...sonuc.map(terimKarti));
    sayac.textContent = `${sonuc.length} terim gösteriliyor (toplam ${terimler.length}).`;
  };

  let zamanlayici: number | undefined;
  const arama = h(
    'div',
    { class: 'alan alan-genis' },
    h('label', { for: 'f-ara' }, 'Ara (Latince, Türkçe veya İngilizce)'),
    h('input', {
      id: 'f-ara',
      type: 'search',
      autocomplete: 'off',
      spellcheck: 'false',
      oninput: (e: Event) => {
        filtre.sorgu = (e.target as HTMLInputElement).value;
        window.clearTimeout(zamanlayici);
        zamanlayici = window.setTimeout(ciz, 150);
      },
    }),
  );

  const filtreler = h(
    'form',
    { class: 'filtreler', role: 'search', onsubmit: (e: Event) => e.preventDefault() },
    arama,
    secim(
      'Sistem',
      'sistem',
      SISTEMLER.map((s) => [s, SISTEM_ADLARI[s]]),
      (v) => {
        filtre.sistem = v as Filtre['sistem'];
        ciz();
      },
    ),
    secim(
      'Bölge',
      'bolge',
      bolgeler(terimler).map((b) => [b, b]),
      (v) => {
        filtre.bolge = v;
        ciz();
      },
    ),
    secim(
      'Tür',
      'tur',
      [
        ['sican', 'Sıçan'],
        ['fare', 'Fare'],
      ],
      (v) => {
        filtre.tur = v as Filtre['tur'];
        ciz();
        duyur(v ? `${TUR_ADLARI[v as 'sican']} ve ortak terimler gösteriliyor.` : 'Tüm türler.');
      },
    ),
  );

  const kap = h('div', {}, sonucListesi);
  dilSiniflariniUygula(kap, depo.tercihler());
  sayfa.append(
    filtreler,
    dilAnahtari((t) => dilSiniflariniUygula(kap, t)),
    sayac,
    kap,
  );
  ciz();
  return sayfa;
}
