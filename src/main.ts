import './stil/ana.css';
import { liste } from './sayfalar/liste';
import { kartlar } from './sayfalar/kartlar';
import { sinav } from './sayfalar/sinav';
import { yazdir } from './sayfalar/yazdir';
import { kaynaklarSayfasi } from './sayfalar/kaynaklar';
import { hakkinda } from './sayfalar/hakkinda';
import { model3d } from './sayfalar/model3d';

type Sayfa = { baslik: string; ciz: () => HTMLElement };

const yollar: Record<string, Sayfa> = {
  terimler: { baslik: 'Terimler', ciz: liste },
  kartlar: { baslik: 'Kartlar', ciz: kartlar },
  sinav: { baslik: 'Mini sınav', ciz: sinav },
  '3d': { baslik: '3D görüntüleyici', ciz: model3d },
  yazdir: { baslik: 'Yazdırılabilir liste', ciz: yazdir },
  kaynaklar: { baslik: 'Kaynaklar ve Atıflar', ciz: kaynaklarSayfasi },
  hakkinda: { baslik: 'Hakkında', ciz: hakkinda },
};

const icerik = document.getElementById('icerik')!;
let ilkYukleme = true;

function yonlendir(): void {
  // Hem "#kartlar" hem eski "#/kartlar" biçimi kabul edilir.
  const yol = location.hash.replace(/^#\/?/, '') || 'terimler';
  const sayfa = yollar[yol] ?? yollar['terimler']!;
  icerik.replaceChildren(sayfa.ciz());
  document.title = `${sayfa.baslik} – Kemirgen Anatomisi`;

  document.querySelectorAll<HTMLAnchorElement>('.menu a').forEach((a) => {
    if (a.getAttribute('href') === `#${yol}`) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  // Sayfa değişince odağı içeriğe taşı (ekran okuyucu ve klavye kullanıcıları için).
  if (!ilkYukleme) icerik.focus();
  ilkYukleme = false;
}

// "İçeriğe atla" bağlantısı hash yönlendirmesini bozmasın.
document.querySelector('.atla')?.addEventListener('click', (e) => {
  e.preventDefault();
  icerik.focus();
});

window.addEventListener('hashchange', yonlendir);
yonlendir();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .catch(() => {
        /* çevrimdışı destek isteğe bağlı; hata siteyi etkilemez */
      });
  });
}
