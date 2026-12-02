type Cocuk = Node | string | number | null | undefined | false;
type Ozellikler = Record<string, string | number | boolean | EventListener | undefined>;

/**
 * Güvenli DOM oluşturucu. Metinler her zaman textContent olarak eklenir (XSS yok).
 * "on" ile başlayan özellikler olay dinleyicisi olur: { onclick: fn }.
 */
export function h<K extends keyof HTMLElementTagNameMap>(
  etiket: K,
  ozellik: Ozellikler = {},
  ...cocuklar: Cocuk[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(etiket);
  for (const [ad, deger] of Object.entries(ozellik)) {
    if (deger === undefined || deger === false) continue;
    if (ad.startsWith('on') && typeof deger === 'function') {
      el.addEventListener(ad.slice(2), deger);
    } else if (deger === true) {
      el.setAttribute(ad, '');
    } else {
      el.setAttribute(ad, String(deger));
    }
  }
  for (const c of cocuklar) {
    if (c === null || c === undefined || c === false) continue;
    el.append(typeof c === 'object' ? c : document.createTextNode(String(c)));
  }
  return el;
}

/** Ekran okuyucuya kısa bildirim (aria-live bölgesi). */
export function duyur(mesaj: string): void {
  let bolge = document.getElementById('duyuru');
  if (!bolge) {
    bolge = h('div', { id: 'duyuru', class: 'gorunmez', 'aria-live': 'polite', role: 'status' });
    document.body.append(bolge);
  }
  bolge.textContent = '';
  // Aynı mesajın tekrar okunması için bir sonraki karede yaz.
  requestAnimationFrame(() => {
    bolge!.textContent = mesaj;
  });
}
