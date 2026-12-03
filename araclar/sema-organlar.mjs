// Sıçan organ modelinde olmayan sindirim organları için ŞEMATİK şekiller (gerçek tarama değil).
// Kullanıcı kararı (2026-12-03): lisanslı kaynak bulunamadığı için mide ve bağırsaklar basit
// şekillerle çizilir; sayfada "şematik" diye belirtilir. Konum ve biçimler uzman doğrulaması bekler.
// Koordinatlar Zenodo sıçan modelinin ortak yönelimindedir (+X kafa, +Y sırt, -Z hayvanın solu):
// karaciğerin kaudal kenarı X≈-111, böbrekler X -130..-104, orta hat Z≈25, gövde X≈-200'e kadar.

/** Ekseni a yönünde, yarıçapları (rx, ry, rz) olan elipsoid; merkez m. */
export function elipsoid(m, r, dilim = 24, halka = 16) {
  const n = [];
  const nokta = (u, v) => {
    const t = (u / dilim) * Math.PI * 2;
    const f = (v / halka) * Math.PI;
    return [
      m[0] + r[0] * Math.sin(f) * Math.cos(t),
      m[1] + r[1] * Math.cos(f),
      m[2] + r[2] * Math.sin(f) * Math.sin(t),
    ];
  };
  for (let v = 0; v < halka; v++)
    for (let u = 0; u < dilim; u++) {
      const a = nokta(u, v),
        b = nokta(u + 1, v),
        c = nokta(u + 1, v + 1),
        d = nokta(u, v + 1);
      n.push(...a, ...c, ...b, ...a, ...d, ...c);
    }
  return Float32Array.from(n);
}

/** Catmull-Rom eğrisi boyunca boru; yaricap sayı ya da t→sayı fonksiyonu. Uçlar kapatılır. */
export function boru(noktalar, yaricap, adim = 12, cevre = 12) {
  const P = [];
  const cr = (p0, p1, p2, p3, t) =>
    p1.map(
      (_, k) =>
        0.5 *
        (2 * p1[k] +
          (-p0[k] + p2[k]) * t +
          (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t +
          (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t),
    );
  const q = [noktalar[0], ...noktalar, noktalar[noktalar.length - 1]];
  for (let i = 1; i < q.length - 2; i++)
    for (let s = 0; s < adim; s++) P.push(cr(q[i - 1], q[i], q[i + 1], q[i + 2], s / adim));
  P.push(noktalar[noktalar.length - 1]);
  const R = typeof yaricap === 'function' ? yaricap : () => yaricap;
  const sub = (a, b) => a.map((v, k) => v - b[k]);
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const norm = (a) => {
    const l = Math.hypot(...a) || 1;
    return a.map((v) => v / l);
  };
  // Paralel taşıma ile dönmeyen çerçeve.
  let T = norm(sub(P[1], P[0]));
  let N = norm(cross(T, Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const halkalar = [];
  for (let i = 0; i < P.length; i++) {
    const T2 = norm(sub(P[Math.min(i + 1, P.length - 1)], P[Math.max(i - 1, 0)]));
    const B0 = cross(T, N);
    N = norm(cross(B0, T2));
    T = T2;
    const B = cross(T, N);
    const r = R(i / (P.length - 1));
    halkalar.push(
      Array.from({ length: cevre }, (_, j) => {
        const a = (j / cevre) * Math.PI * 2;
        return P[i].map((v, k) => v + r * (Math.cos(a) * N[k] + Math.sin(a) * B[k]));
      }),
    );
  }
  const o = [];
  for (let i = 0; i < halkalar.length - 1; i++)
    for (let j = 0; j < cevre; j++) {
      const a = halkalar[i][j],
        b = halkalar[i][(j + 1) % cevre],
        c = halkalar[i + 1][(j + 1) % cevre],
        d = halkalar[i + 1][j];
      o.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  for (const [i, ters] of [
    [0, true],
    [halkalar.length - 1, false],
  ]) {
    const m = P[i];
    for (let j = 0; j < cevre; j++) {
      const a = halkalar[i][j],
        b = halkalar[i][(j + 1) % cevre];
      if (ters) o.push(...m, ...b, ...a);
      else o.push(...m, ...a, ...b);
    }
  }
  return Float32Array.from(o);
}

const birlestir = (...parcalar) => {
  const o = new Float32Array(parcalar.reduce((t, p) => t + p.length, 0));
  let i = 0;
  for (const p of parcalar) {
    o.set(p, i);
    i += p.length;
  }
  return o;
};

/**
 * Şablon koordinatları sıçan modelindedir. Başka bir model için ayar.donustur(p) şablon noktasını
 * hedef modele taşır (eksen başına doğrusal); ayar.yaricap boru/elipsoid yarıçap çarpanıdır;
 * ayar.haric atlanacak parça adları (ör. modelde gerçek mide varsa 'mide-sema').
 */
export function semaOrganlar(ayar = {}) {
  const T = ayar.donustur ?? ((p) => p);
  const k = ayar.yaricap ?? 1;
  const yol = (noktalar) => noktalar.map(T);
  const R = (r) => (typeof r === 'function' ? (t) => r(t) * k : r * k);
  const elip = (m, r) => {
    // Eksen başına ölçek, merkezin iki yanındaki noktaların dönüşümünden bulunur.
    const c = T(m);
    const o = [0, 1, 2].map((i) => {
      const p = [...m];
      p[i] += 1;
      return Math.abs(T(p)[i] - c[i]);
    });
    return elipsoid(
      c,
      r.map((v, i) => v * o[i]),
    );
  };

  /** İnce bağırsak: karın ortasında kıvrımlı tek boru (yılan biçimli iki kat). */
  const inceBagirsak = () => {
    const n = [];
    let yon = 1;
    for (const y of [7, 12])
      for (let x = -122; x >= -160; x -= 6.5) {
        const zs = yon > 0 ? [14, 26, 38] : [38, 26, 14];
        for (const z of zs) n.push([x + (z === 26 ? -1.5 : 0), y, z]);
        yon = -yon;
      }
    return boru(yol(n), R(2.2), 6, 10);
  };

  const parcalar = [
    {
      ad: 'mide-sema',
      // Sol kraniyal karın, karaciğerin kaudali; uzun ekseni enine.
      ucgen: () =>
        birlestir(
          elip([-114, 13, 16], [8, 7, 11]),
          boru(
            yol([
              [-110, 15, 26],
              [-111, 14, 22],
              [-113, 13, 19],
            ]),
            R(2.2),
          ),
        ),
      renk: [0.9, 0.72, 0.6],
    },
    { ad: 'ince-bagirsak-sema', ucgen: inceBagirsak, renk: [0.95, 0.75, 0.62] },
    {
      ad: 'sekum-sema',
      // Sol kaudal karında virgül biçimli büyük kese.
      ucgen: () =>
        boru(
          yol([
            [-150, 10, 20],
            [-160, 9, 13],
            [-170, 10, 12],
            [-174, 12, 18],
          ]),
          R((t) => 6.5 - 3.5 * t),
          10,
          16,
        ),
      renk: [0.8, 0.62, 0.45],
    },
    {
      ad: 'kolon-sema',
      ucgen: () =>
        boru(
          yol([
            [-150, 12, 22],
            [-140, 15, 30],
            [-135, 18, 38],
            [-150, 20, 40],
            [-168, 20, 32],
            [-178, 20, 26],
          ]),
          R(2.4),
        ),
      renk: [0.72, 0.55, 0.42],
    },
    {
      ad: 'rektum-sema',
      ucgen: () =>
        boru(
          yol([
            [-178, 20, 26],
            [-188, 18, 25],
            [-197, 14, 25],
          ]),
          R(2.2),
        ),
      renk: [0.68, 0.48, 0.38],
    },
  ];
  return parcalar
    .filter((p) => !(ayar.haric ?? []).includes(p.ad))
    .map((p) => ({ ...p, ucgen: p.ucgen() }));
}

/** Sıçan modelindeki göz yuvası için şematik göz (siyah küre). */
export function gozler(merkezler, yaricap) {
  return birlestir(...merkezler.map((m) => elipsoid(m, [yaricap, yaricap, yaricap], 20, 14)));
}

/** Yılan biçimli kıvrımlar: X aralığında, verilen Y katmanlarında, Z aralığında gidip gelen boru. */
function serpantin(x0, x1, zMin, zMax, katmanlar, r) {
  const n = [];
  const satir = Math.max(2, Math.floor(Math.abs(x1 - x0) / (2.4 * r)) + 1);
  let yon = 1;
  for (const y of katmanlar)
    for (let i = 0; i < satir; i++) {
      const x = x0 + ((x1 - x0) * i) / (satir - 1);
      const zs = yon > 0 ? [zMin, (zMin + zMax) / 2, zMax] : [zMax, (zMin + zMax) / 2, zMin];
      for (const z of zs) n.push([x, y, z]);
      yon = -yon;
    }
  return boru(n, r, 6, 10);
}

/**
 * Fare (Digimouse) modeli için şematik bağırsaklar. Digimouse ortak yönelimde ölçüldü:
 * karaciğer X -62..-44, böbrekler X -66..-54 / Y 11.5..18.4, idrar kesesi X -74..-66 / Y 2.8..9.6,
 * testisler X -84..-72, orta hat Z≈-18, hayvanın solu -Z. Mide gerçek atlastan gelir, eklenmez.
 */
export function fareBagirsaklari() {
  return [
    {
      ad: 'ince-bagirsak-sema',
      ucgen: serpantin(-59.5, -66, -25, -11, [4.2, 6.6], 0.95),
      renk: [0.95, 0.75, 0.62],
    },
    {
      ad: 'sekum-sema',
      ucgen: boru(
        [
          [-64, 7, -21],
          [-68, 6.5, -26],
          [-72, 7.5, -27],
          [-74, 9, -23.5],
        ],
        (t) => 2.6 - 1.4 * t,
        10,
        16,
      ),
      renk: [0.8, 0.62, 0.45],
    },
    {
      ad: 'kolon-sema',
      ucgen: boru(
        [
          [-64.5, 8.5, -20],
          [-61, 9.5, -12],
          [-60, 10, -9.5],
          [-64, 10.5, -10.5],
          [-69, 10.8, -15],
          [-74, 11, -18],
        ],
        1.0,
      ),
      renk: [0.72, 0.55, 0.42],
    },
    {
      ad: 'rektum-sema',
      ucgen: boru(
        [
          [-74, 11, -18],
          [-79, 10.8, -18],
          [-84, 9.5, -18],
        ],
        0.95,
      ),
      renk: [0.68, 0.48, 0.38],
    },
  ];
}
