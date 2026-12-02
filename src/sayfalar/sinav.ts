import { h } from '../dom';
import { depo } from '../lib/depolama';
import { sorulariUret, YON_ADLARI, type Soru, type Yon } from '../lib/sinav-uret';
import { terimler } from '../veri';

export function sinav(): HTMLElement {
  const sayfa = h(
    'section',
    { 'aria-labelledby': 'baslik' },
    h('h1', { id: 'baslik' }, 'Mini sınav'),
  );
  const alan = h('div', {});
  sayfa.append(alan);
  baslangic(alan);
  return sayfa;
}

function baslangic(alan: HTMLElement): void {
  const yonSecimi = h(
    'fieldset',
    {},
    h('legend', {}, 'Soru yönü'),
    ...(Object.keys(YON_ADLARI) as Yon[]).map((y, i) =>
      h(
        'label',
        { class: 'secim blok' },
        h('input', { type: 'radio', name: 'yon', value: y, checked: i === 0 }),
        ' ',
        YON_ADLARI[y],
      ),
    ),
  );
  const adetSecimi = h(
    'div',
    { class: 'alan' },
    h('label', { for: 's-adet' }, 'Soru sayısı'),
    h('select', { id: 's-adet' }, ...[5, 10, 20].map((n) => h('option', { value: n }, String(n)))),
  );
  const hata = h('p', { class: 'hata', role: 'alert' });

  const form = h(
    'form',
    {
      class: 'sinav-ayar',
      onsubmit: (e: Event) => {
        e.preventDefault();
        const yon = (form.querySelector('input[name=yon]:checked') as HTMLInputElement)
          .value as Yon;
        const adet = Number((form.querySelector('#s-adet') as HTMLSelectElement).value);
        const sorular = sorulariUret(terimler, adet, yon);
        if (sorular.length === 0) {
          hata.textContent =
            'Sınav için bu yönde kaynağı tamamlanmış en az 4 terim gerekiyor. Terimler eklendikçe sınav açılacak.';
          return;
        }
        soruGoster(alan, sorular, 0, 0, yon);
      },
    },
    yonSecimi,
    adetSecimi,
    h('button', { type: 'submit', class: 'dugme ana' }, 'Sınavı başlat'),
    hata,
  );

  const gecmis = depo.sinavSonuclari();
  alan.replaceChildren(
    form,
    h(
      'section',
      { 'aria-labelledby': 'gecmis-baslik', class: 'gecmis' },
      h('h2', { id: 'gecmis-baslik' }, 'Önceki sonuçlarım (yalnızca bu cihazda)'),
      gecmis.length === 0
        ? h('p', {}, 'Henüz sonuç yok.')
        : h(
            'ul',
            {},
            ...gecmis.map((s) =>
              h(
                'li',
                {},
                `${new Date(s.tarih).toLocaleString('tr-TR')} — ${s.yon}: ${s.dogru}/${s.toplam}`,
              ),
            ),
          ),
      h(
        'button',
        {
          type: 'button',
          class: 'dugme',
          onclick: () => {
            depo.hepsiniSil();
            baslangic(alan);
          },
        },
        'Verilerimi sil',
      ),
    ),
  );
}

function soruGoster(alan: HTMLElement, sorular: Soru[], i: number, puan: number, yon: Yon): void {
  const s = sorular[i]!;
  const geri = h('p', { class: 'geri-bildirim', role: 'status', 'aria-live': 'polite' });
  const ileri = h('button', { type: 'button', class: 'dugme ana', hidden: true });
  const gonder = h('button', { type: 'submit', class: 'dugme ana' }, 'Cevapla');
  const soruDili = yon === 'tr-la' ? 'tr' : 'la';
  const cevapDili = yon === 'la-en' ? 'en' : yon === 'la-tr' ? 'tr' : 'la';

  const form = h(
    'form',
    {
      onsubmit: (e: Event) => {
        e.preventDefault();
        const secili = form.querySelector('input[name=cevap]:checked') as HTMLInputElement | null;
        if (!secili) {
          geri.textContent = 'Lütfen bir seçenek işaretleyin.';
          return;
        }
        const dogruMu = Number(secili.value) === s.dogru;
        if (dogruMu) puan++;
        geri.textContent = dogruMu
          ? 'Doğru!'
          : `Yanlış. Doğru cevap: ${s.secenekler[s.dogru] ?? ''}`;
        geri.className = `geri-bildirim ${dogruMu ? 'iyi' : 'kotu'}`;
        form.querySelectorAll('input').forEach((el) => (el.disabled = true));
        gonder.hidden = true;
        ileri.hidden = false;
        ileri.textContent = i + 1 < sorular.length ? 'Sonraki soru' : 'Sonucu gör';
        ileri.focus();
      },
    },
    h(
      'fieldset',
      {},
      h(
        'legend',
        {},
        h('span', { class: 'sayac' }, `Soru ${i + 1} / ${sorular.length}: `),
        h('span', { lang: soruDili, class: 'soru' }, s.soru),
      ),
      ...s.secenekler.map((sec, j) =>
        h(
          'label',
          { class: 'secim blok' },
          h('input', { type: 'radio', name: 'cevap', value: j }),
          ' ',
          h('span', { lang: cevapDili }, sec),
        ),
      ),
    ),
    gonder,
    geri,
  );

  ileri.addEventListener('click', () => {
    if (i + 1 < sorular.length) soruGoster(alan, sorular, i + 1, puan, yon);
    else bitir(alan, puan, sorular.length, yon);
  });

  alan.replaceChildren(form, ileri);
  (form.querySelector('legend') as HTMLElement).setAttribute('tabindex', '-1');
  (form.querySelector('legend') as HTMLElement).focus();
}

function bitir(alan: HTMLElement, puan: number, toplam: number, yon: Yon): void {
  depo.sinavSonucuEkle({
    tarih: new Date().toISOString(),
    yon: YON_ADLARI[yon],
    dogru: puan,
    toplam,
  });
  const baslik = h('h2', { tabindex: -1 }, `Sonuç: ${puan} / ${toplam}`);
  alan.replaceChildren(
    baslik,
    h('p', {}, 'Sonucunuz yalnızca bu cihazda kaydedildi.'),
    h(
      'button',
      { type: 'button', class: 'dugme ana', onclick: () => baslangic(alan) },
      'Yeni sınav',
    ),
  );
  baslik.focus();
}
