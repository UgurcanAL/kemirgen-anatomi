import { duyur, h } from '../dom';
import { alanMetni, rozet } from '../ortak';
import type { MeshEslestirme, Terim } from '../lib/tipler';
import { terimler } from '../veri';
import eslestirmeJson from '../../data/mesh-eslestirme.json';
import type { Goruntuleyici } from '../uc-boyut/goruntuleyici';

const eslestirme = eslestirmeJson as MeshEslestirme;

type Kip = 'organ' | 'iskelet';
const KIPLER: Record<Kip, { dosya: string; ad: string }> = {
  organ: { dosya: 'sican-organlar.glb', ad: 'Organlar' },
  iskelet: { dosya: 'sican-iskelet.glb', ad: 'İskelet' },
};

/** Aynı terime bağlı birden çok parçayı ayırt etmek için ek (dosyadaki mesh adından). */
const EKLER: Record<string, string> = {
  'akciger-sag': ' (sağ)',
  'akciger-sol': ' (sol)',
  'bobrek-sag': ' (sağ)',
  'bobrek-sol': ' (sol)',
  'beyin-yarikure-1': ' (yarıküre 1)',
  'beyin-yarikure-2': ' (yarıküre 2)',
};
/** Terime bağlanmamış, yalnızca görünen parçalar. */
const ESLESMESIZ: Record<string, string> = {
  damarlar: 'Büyük damarlar (terim eşlemesi yok)',
  govde: 'Gövde ve destek (saydam)',
  iskelet: 'İskelet (tek parça)',
};

function terimBul(dosya: string, mesh: string): Terim | undefined {
  const id = eslestirme.modeller.find((m) => m.dosya === dosya)?.eslesmeler[mesh];
  return id ? terimler.find((t) => t.id === id) : undefined;
}

function parcaAdi(dosya: string, mesh: string): string {
  const t = terimBul(dosya, mesh);
  if (!t) return ESLESMESIZ[mesh] ?? mesh;
  return `${t.latin}${EKLER[mesh] ?? ''}`;
}

function terimKarti(dosya: string, mesh: string | null): HTMLElement {
  if (!mesh) return h('p', {}, 'Bir parçaya dokunun ya da aşağıdaki listeden seçin.');
  const t = terimBul(dosya, mesh);
  if (!t)
    return h(
      'div',
      {},
      h('h2', {}, ESLESMESIZ[mesh] ?? mesh),
      h('p', {}, 'Bu parça henüz bir terime bağlanmadı.'),
    );
  return h(
    'div',
    {},
    h('h2', { lang: 'la' }, `${t.latin}${EKLER[mesh] ?? ''}`),
    rozet(t),
    h(
      'dl',
      { class: 'diller' },
      h('div', {}, h('dt', {}, 'LA'), h('dd', { lang: 'la' }, t.latin)),
      h('div', {}, h('dt', {}, 'TR'), h('dd', {}, alanMetni(t.tr))),
      h('div', {}, h('dt', {}, 'EN'), h('dd', { lang: 'en' }, alanMetni(t.en))),
    ),
    h('p', { class: 'kaynak' }, 'Parça–terim eşleşmesi uzman doğrulaması bekliyor.'),
  );
}

let etkin: Goruntuleyici | null = null;
window.addEventListener('hashchange', () => {
  etkin?.yokEt();
  etkin = null;
});

export function model3d(): HTMLElement {
  let kip: Kip = 'organ';
  let secili: string | null = null;
  let parcalar: string[] = [];

  const sahneKabi = h('div', {
    class: 'sahne',
    role: 'img',
    'aria-label': 'Döndürülebilir 3D sıçan modeli. Parçalar aşağıdaki listeden de seçilebilir.',
  });
  const durum = h('p', { class: 'kaynak', role: 'status' }, 'Model yükleniyor…');
  const kart = h('div', { class: 'secili-parca', 'aria-live': 'polite' }, terimKarti('', null));
  const liste = h('ul', { class: 'parca-listesi' });
  const govdeKutusu = h('input', {
    type: 'checkbox',
    checked: true,
    onchange: (e: Event) => etkin?.gorunur('govde', (e.target as HTMLInputElement).checked),
  });
  const govdeSecimi = h('label', { class: 'secim' }, govdeKutusu, ' Gövdeyi göster');

  const dosya = () => KIPLER[kip].dosya;

  function sec(ad: string | null) {
    secili = ad;
    etkin?.vurgula(ad);
    kart.replaceChildren(terimKarti(dosya(), ad));
    liste.querySelectorAll('button').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.ad === ad));
    });
    if (ad) duyur(`Seçildi: ${parcaAdi(dosya(), ad)}`);
  }

  function listeyiCiz() {
    liste.replaceChildren(
      ...parcalar
        .filter((p) => p !== 'govde')
        .map((p) =>
          h(
            'li',
            {},
            h(
              'button',
              {
                type: 'button',
                class: 'dugme',
                'data-ad': p,
                'aria-pressed': String(p === secili),
                onclick: () => sec(secili === p ? null : p),
              },
              parcaAdi(dosya(), p),
            ),
          ),
        ),
    );
  }

  async function yukle() {
    durum.textContent = 'Model yükleniyor…';
    secili = null;
    kart.replaceChildren(terimKarti(dosya(), null));
    govdeSecimi.hidden = kip !== 'organ';
    govdeKutusu.checked = true;
    try {
      if (!etkin) {
        const { goruntuleyiciKur } = await import('../uc-boyut/goruntuleyici');
        try {
          etkin = goruntuleyiciKur(sahneKabi, (ad) => sec(ad));
        } catch {
          durum.textContent =
            '3D gösterilemedi: tarayıcınızda WebGL kapalı ya da desteklenmiyor. Tüm yapılar Terimler sayfasında listelenir.';
          return;
        }
      }
      // VITE_MODEL_EKI: .glb sunulamayan ortamlar için (".json": base64 GLB taşıyan kopya).
      const ek = (import.meta.env.VITE_MODEL_EKI as string | undefined) ?? '';
      parcalar = await etkin.yukle(`${import.meta.env.BASE_URL}modeller/${dosya()}${ek}`);
      listeyiCiz();
      durum.textContent =
        kip === 'organ'
          ? 'Döndürmek için sürükleyin, yakınlaştırmak için iki parmakla ya da tekerlekle oynatın. Bir organa dokunarak adını görün.'
          : 'İskelet tek parçadır: döndürülebilir ama kemikler tek tek seçilemez.';
    } catch (hata) {
      const ayrinti = hata instanceof Error ? hata.message : String(hata);
      durum.textContent = `3D model yüklenemedi (${ayrinti}). Tüm yapılar Terimler sayfasında listelenir.`;
    }
  }

  const kipSecimi = h(
    'fieldset',
    {},
    h('legend', {}, 'Katman'),
    ...(Object.keys(KIPLER) as Kip[]).map((k) =>
      h(
        'label',
        { class: 'secim' },
        h('input', {
          type: 'radio',
          name: 'kip',
          value: k,
          checked: k === kip,
          onchange: () => {
            kip = k;
            void yukle();
          },
        }),
        ' ',
        KIPLER[k].ad,
      ),
    ),
  );

  queueMicrotask(() => void yukle());

  return h(
    'section',
    { 'aria-labelledby': 'baslik', class: 'uc-boyut' },
    h('h1', { id: 'baslik' }, '3D görüntüleyici'),
    h(
      'p',
      { class: 'bilgi' },
      'Organ modeli, tıbbi görüntüleme için tasarlanmış basitleştirilmiş bir 3D baskı modelidir; organ biçimleri gerçek anatomiyle birebir değildir. Fare için 3D model yoktur.',
    ),
    h('div', { class: 'dugmeler' }, kipSecimi, govdeSecimi),
    sahneKabi,
    h(
      'div',
      { class: 'dugmeler' },
      h(
        'button',
        { type: 'button', class: 'dugme', onclick: () => etkin?.sifirla() },
        'Görünümü sıfırla',
      ),
    ),
    durum,
    kart,
    h('h2', {}, 'Parçalar'),
    liste,
    h(
      'p',
      { class: 'kaynak' },
      'Modeller: Exner ve ark. (2020), 3DAnatomicalRatModel, Zenodo, CC BY-NC 4.0 (değiştirildi); rednasnai / University of Notre Dame, Rat Skeleton, NIH 3D 3DPX-000361, CC BY 4.0 (sadeleştirildi). Ayrıntılar: ',
      h('a', { href: '#kaynaklar' }, 'Kaynaklar ve Atıflar'),
      '. Metin karşılığı: ',
      h('a', { href: '#terimler' }, 'Terimler'),
      '.',
    ),
  );
}
