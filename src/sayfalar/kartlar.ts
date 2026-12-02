import { duyur, h } from '../dom';
import { depo } from '../lib/depolama';
import { trSirala } from '../lib/normalize';
import { SISTEM_ADLARI, SISTEMLER, type Sistem } from '../lib/tipler';
import { alanMetni, bosVeriMesaji, rozet } from '../ortak';
import { terimler } from '../veri';

/** Ön yüz: Latince. Arka yüz: Türkçe + İngilizce. */
export function kartlar(): HTMLElement {
  const sayfa = h('section', { 'aria-labelledby': 'baslik' }, h('h1', { id: 'baslik' }, 'Kartlar'));
  if (terimler.length === 0) {
    sayfa.append(bosVeriMesaji());
    return sayfa;
  }

  let sistem: Sistem | '' = '';
  let sadeceBilinmeyen = false;
  let sira = 0;
  let cevrildi = false;
  const bilinen = new Set(depo.bilinenKartlar());

  const deste = () =>
    terimler
      .filter((t) => (sistem ? t.sistem === sistem : true))
      .filter((t) => (sadeceBilinmeyen ? !bilinen.has(t.id) : true))
      .sort((a, b) => trSirala(a.latin, b.latin));

  const kart = h('div', { class: 'kart', id: 'kart' });
  const konum = h('p', { class: 'sayac', 'aria-live': 'polite' });
  const cevirDugmesi = h('button', { type: 'button', class: 'dugme ana', 'aria-controls': 'kart' });
  const bildimDugmesi = h('button', { type: 'button', class: 'dugme' });

  const ciz = () => {
    const d = deste();
    if (d.length === 0) {
      kart.replaceChildren(h('p', {}, 'Bu seçimde kart kalmadı.'));
      konum.textContent = '';
      return;
    }
    sira = ((sira % d.length) + d.length) % d.length;
    const t = d[sira]!;
    kart.classList.toggle('arka', cevrildi);
    kart.replaceChildren(
      h('p', { class: 'kart-yuz' }, cevrildi ? 'Arka yüz' : 'Ön yüz'),
      h('p', { class: 'kart-latin', lang: 'la' }, t.latin),
      cevrildi
        ? h(
            'dl',
            { class: 'diller' },
            h('div', {}, h('dt', {}, 'TR'), h('dd', { lang: 'tr' }, alanMetni(t.tr))),
            h('div', {}, h('dt', {}, 'EN'), h('dd', { lang: 'en' }, alanMetni(t.en))),
          )
        : '',
      rozet(t),
    );
    cevirDugmesi.textContent = cevrildi ? 'Ön yüze dön' : 'Kartı çevir';
    cevirDugmesi.setAttribute('aria-pressed', String(cevrildi));
    bildimDugmesi.textContent = bilinen.has(t.id) ? 'Biliyorum işaretini kaldır' : 'Biliyorum';
    konum.textContent = `Kart ${sira + 1} / ${d.length}`;
  };

  const git = (adim: number) => {
    sira += adim;
    cevrildi = false;
    ciz();
  };

  cevirDugmesi.addEventListener('click', () => {
    cevrildi = !cevrildi;
    ciz();
  });
  bildimDugmesi.addEventListener('click', () => {
    const t = deste()[sira];
    if (!t) return;
    if (bilinen.has(t.id)) bilinen.delete(t.id);
    else bilinen.add(t.id);
    depo.bilinenKartlariKaydet([...bilinen]);
    duyur(bilinen.has(t.id) ? 'Biliyorum olarak işaretlendi.' : 'İşaret kaldırıldı.');
    ciz();
  });

  const sistemSecimi = h(
    'div',
    { class: 'alan' },
    h('label', { for: 'k-sistem' }, 'Sistem'),
    h(
      'select',
      {
        id: 'k-sistem',
        onchange: (e: Event) => {
          sistem = (e.target as HTMLSelectElement).value as Sistem | '';
          sira = 0;
          cevrildi = false;
          ciz();
        },
      },
      h('option', { value: '' }, 'Hepsi'),
      ...SISTEMLER.map((s) => h('option', { value: s }, SISTEM_ADLARI[s])),
    ),
  );
  const bilinmeyenSecimi = h(
    'label',
    { class: 'secim' },
    h('input', {
      type: 'checkbox',
      onchange: (e: Event) => {
        sadeceBilinmeyen = (e.target as HTMLInputElement).checked;
        sira = 0;
        ciz();
      },
    }),
    ' Yalnızca bilmediklerim',
  );

  // Ok tuşları: önceki/sonraki kart (kart alanı odaktayken).
  const alan = h(
    'div',
    {
      class: 'kart-alani',
      role: 'group',
      'aria-label': 'Kart. Sol ve sağ ok tuşlarıyla kartlar arasında gezin.',
      tabindex: 0,
      onkeydown: (e: Event) => {
        const k = (e as KeyboardEvent).key;
        if (k === 'ArrowRight') git(1);
        else if (k === 'ArrowLeft') git(-1);
        else return;
        e.preventDefault();
      },
    },
    kart,
  );

  sayfa.append(
    h('div', { class: 'filtreler' }, sistemSecimi, bilinmeyenSecimi),
    konum,
    alan,
    h(
      'div',
      { class: 'dugmeler' },
      h('button', { type: 'button', class: 'dugme', onclick: () => git(-1) }, '← Önceki'),
      cevirDugmesi,
      h('button', { type: 'button', class: 'dugme', onclick: () => git(1) }, 'Sonraki →'),
      bildimDugmesi,
    ),
  );
  ciz();
  return sayfa;
}
