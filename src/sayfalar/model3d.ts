import { duyur, h } from '../dom';
import { alanMetni, rozet } from '../ortak';
import type { MeshEslestirme, Terim } from '../lib/tipler';
import { terimler } from '../veri';
import eslestirmeJson from '../../data/mesh-eslestirme.json';
import type { Goruntuleyici } from '../uc-boyut/goruntuleyici';

const eslestirme = eslestirmeJson as MeshEslestirme;

type Tur = 'fare' | 'sican';
type Katman = 'organ' | 'iskelet';
const TURLER: Record<Tur, string> = { fare: 'Fare', sican: 'Sıçan' };
const KATMANLAR: Record<Katman, string> = { organ: 'Organlar', iskelet: 'İskelet' };

function modelDosyasi(tur: Tur, katman: Katman): string {
  if (tur === 'fare') return 'fare-organlar.glb';
  return katman === 'organ' ? 'sican-organlar.glb' : 'sican-iskelet.glb';
}

const BILGI: Record<string, string> = {
  'fare-organlar.glb':
    'Fare modeli, gerçek farelerin mikro-BT (röntgen tomografisi) taramalarında araştırmacıların işaretlediği organ sınırlarından üretildi. Tarama boyundan leğene kadardır: kafa, bacak uçları ve kuyruk yoktur. Bağırsaklar taramada tek parça işaretlendiği için ince ve kalın bağırsak ayrı değildir.',
  'sican-organlar.glb':
    'Sıçan organ modeli, tıbbi görüntüleme için tasarlanmış basitleştirilmiş bir 3D baskı modelidir; organ biçimleri gerçek anatomiyle birebir değildir. Mide ve bağırsaklar bu modelde yoktur.',
  'sican-iskelet.glb':
    'Sıçan iskeleti BT taramasından elde edilmiştir ve tek parçadır: kemikler tek tek seçilemez.',
};

/** Aç-kapa kutusuyla gösterilen yardımcı parçalar ve ilk durumları (model dosyasına göre). */
const YARDIMCI: Record<string, { ad: string; acik: Record<string, boolean> }> = {
  govde: {
    ad: 'Gövdeyi göster',
    acik: { 'fare-organlar.glb': true, 'sican-organlar.glb': false },
  },
  iskelet: { ad: 'İskeleti göster', acik: { 'fare-organlar.glb': false } },
};

/** Aynı terime bağlı birden çok parçayı ayırt etmek için ek (dosyadaki mesh adından). */
const EKLER: Record<string, string> = {
  'akciger-sag': ' (sağ)',
  'akciger-sol': ' (sol)',
  'bobrek-sag': ' (sağ)',
  'bobrek-sol': ' (sol)',
  'beyin-yarikure-1': ' (yarıküre 1)',
  'beyin-yarikure-2': ' (yarıküre 2)',
  bobrekler: ' (iki böbrek)',
  akciger: ' (iki akciğer)',
};
/** Terime bağlanmamış, yalnızca görünen parçalar. */
const ESLESMESIZ: Record<string, string> = {
  damarlar: 'Büyük damarlar (terim eşlemesi yok)',
  bagirsaklar: 'Bağırsaklar (ince + kalın, ayrılmamış; terim eşlemesi yok)',
  govde: 'Gövde (saydam)',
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
  let tur: Tur = 'fare';
  let katman: Katman = 'organ';
  let secili: string | null = null;
  let parcalar: string[] = [];

  const sahneKabi = h('div', {
    class: 'sahne',
    role: 'img',
    'aria-label': 'Döndürülebilir 3D model. Parçalar aşağıdaki listeden de seçilebilir.',
  });
  const durum = h('p', { class: 'kaynak', role: 'status' }, 'Model yükleniyor…');
  const bilgi = h('p', { class: 'bilgi' });
  const kart = h('div', { class: 'secili-parca', 'aria-live': 'polite' }, terimKarti('', null));
  const liste = h('ul', { class: 'parca-listesi' });
  const yardimcilar = h('div', { class: 'dugmeler' });

  const dosya = () => modelDosyasi(tur, katman);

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
        .filter((p) => !(p in YARDIMCI) || parcalar.length === 1)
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

  function yardimcilariKur() {
    const d = dosya();
    yardimcilar.replaceChildren(
      ...Object.entries(YARDIMCI)
        .filter(([ad]) => parcalar.includes(ad) && parcalar.length > 1)
        .map(([ad, y]) => {
          const acik = y.acik[d] ?? true;
          etkin?.gorunur(ad, acik);
          return h(
            'label',
            { class: 'secim' },
            h('input', {
              type: 'checkbox',
              checked: acik,
              onchange: (e: Event) => {
                const deger = (e.target as HTMLInputElement).checked;
                etkin?.gorunur(ad, deger);
                if (!deger && secili === ad) sec(null);
              },
            }),
            ' ',
            y.ad,
          );
        }),
    );
  }

  async function yukle() {
    durum.textContent = 'Model yükleniyor…';
    secili = null;
    parcalar = [];
    listeyiCiz();
    yardimcilar.replaceChildren();
    katmanSecimi.hidden = tur !== 'sican';
    bilgi.textContent = BILGI[dosya()] ?? '';
    kart.replaceChildren(terimKarti(dosya(), null));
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
      yardimcilariKur();
      etkin.sifirla();
      listeyiCiz();
      durum.textContent =
        parcalar.length > 1
          ? 'Döndürmek için sürükleyin, yakınlaştırmak için iki parmakla ya da tekerlekle oynatın. Bir organa dokunarak adını görün.'
          : 'Döndürmek için sürükleyin, yakınlaştırmak için iki parmakla ya da tekerlekle oynatın.';
    } catch (hata) {
      const ayrinti = hata instanceof Error ? hata.message : String(hata);
      durum.textContent = `3D model yüklenemedi (${ayrinti}). Tüm yapılar Terimler sayfasında listelenir.`;
    }
  }

  function radyoGrubu<K extends string>(
    baslik: string,
    ad: string,
    secenekler: Record<K, string>,
    ilk: K,
    degisti: (k: K) => void,
  ) {
    return h(
      'fieldset',
      {},
      h('legend', {}, baslik),
      ...(Object.keys(secenekler) as K[]).map((k) =>
        h(
          'label',
          { class: 'secim' },
          h('input', {
            type: 'radio',
            name: ad,
            value: k,
            checked: k === ilk,
            onchange: () => degisti(k),
          }),
          ' ',
          secenekler[k],
        ),
      ),
    );
  }

  const turSecimi = radyoGrubu('Tür', 'tur', TURLER, tur, (k) => {
    tur = k;
    void yukle();
  });
  const katmanSecimi = radyoGrubu('Katman', 'katman', KATMANLAR, katman, (k) => {
    katman = k;
    void yukle();
  });

  queueMicrotask(() => void yukle());

  return h(
    'section',
    { 'aria-labelledby': 'baslik', class: 'uc-boyut' },
    h('h1', { id: 'baslik' }, '3D görüntüleyici'),
    h('div', { class: 'dugmeler' }, turSecimi, katmanSecimi),
    bilgi,
    yardimcilar,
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
      'Modeller: Rosenhain ve ark. (2018), mikro-BT organ segmentasyon veritabanı, figshare, CC0 (yüzeye dönüştürüldü); Exner ve ark. (2020), 3DAnatomicalRatModel, Zenodo, CC BY-NC 4.0 (değiştirildi); rednasnai / University of Notre Dame, Rat Skeleton, NIH 3D 3DPX-000361, CC BY 4.0 (sadeleştirildi). Ayrıntılar: ',
      h('a', { href: '#kaynaklar' }, 'Kaynaklar ve Atıflar'),
      '. Metin karşılığı: ',
      h('a', { href: '#terimler' }, 'Terimler'),
      '.',
    ),
  );
}
