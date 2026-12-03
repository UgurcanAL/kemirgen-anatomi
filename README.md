# Kemirgen Anatomisi – Terim Çalışma Sitesi

Lise öğrencileri için sıçan ve fare anatomisi çalışma sitesi. Kemik, kas ve organ adları **Latince, Türkçe ve İngilizce** gösterilir. TÜBİTAK 4004 projesi kapsamında hazırlanmıştır; 3R (Yerine koyma, Azaltma, İyileştirme) ilkelerine uygun olarak yalnızca anatomi öğretir.

> **Eğitim amaçlıdır; terimler uzman doğrulaması sürecindedir.**

- Arka uç, veritabanı, giriş sistemi, çerez, analitik ve form **yoktur**.
- Sınav sonuçları yalnızca öğrencinin kendi tarayıcısında (localStorage) kalır.

## Kurulum

Gerekenler: [Node.js LTS](https://nodejs.org/) ve [Git](https://git-scm.com/).

```bash
npm install
npm run dev        # http://localhost:5173/kemirgen-anatomi/
```

| Komut             | Ne yapar                                |
| ----------------- | --------------------------------------- |
| `npm test`        | Birim testleri ve veri şeması denetimi  |
| `npm run lint`    | ESLint                                  |
| `npm run format`  | Prettier ile biçimlendirme              |
| `npm run build`   | Tip denetimi ve `dist/` derlemesi       |
| `npm run kontrol` | Hepsi birden (commit öncesi çalıştırın) |

`main` dalına yapılan her push, GitHub Actions ile denetlenir ve GitHub Pages'e yayınlanır. Testlerden biri bile başarısız olursa yayın yapılmaz.

## Veri ekleme

Terimler `data/terimler.json` dosyasındadır. Örnek kayıt:

```json
{
  "id": "isk-ornek",
  "latin": "…",
  "tr": "…",
  "en": "…",
  "sistem": "iskelet",
  "bolge": "…",
  "tur": "ikisi",
  "aciklama": "",
  "kaynak": ["nav-6"],
  "dogrulama": "dogrulanmadi",
  "notlar": ""
}
```

| Alan        | Kural                                                                            |
| ----------- | -------------------------------------------------------------------------------- |
| `id`        | Küçük harf, rakam ve tire. Tekil olmalı.                                         |
| `sistem`    | `iskelet`, `kas`, `organ` veya `diger`                                           |
| `tur`       | `sican` (yalnız sıçan), `fare` (yalnız fare) veya `ikisi` (iki türde ortak yapı) |
| `kaynak`    | `data/kaynaklar.json` içindeki kimliklerden en az biri                           |
| `dogrulama` | Yeni terim her zaman `dogrulanmadi` olarak girer                                 |
| `tr` / `en` | Kaynağı yoksa tam olarak `TODO: kaynak gerekli` yazılır                          |

**Kurallar:**

1. Terim **uydurulmaz**. Kaynağı gösterilemeyen terim eklenmez.
2. Latince adlar için resmî referans _Nomina Anatomica Veterinaria_'dır (`nav-6`).
3. Yeni bir kaynak kullanacaksanız önce `data/kaynaklar.json` dosyasına künyesini ekleyin. Künyeyi eserin kendisinden kopyalayın; tahmin etmeyin.
4. Eklemeden sonra `npm test` çalıştırın. Şema hatası varsa test hangi terimde ne eksik olduğunu yazar.

## Doğrulama süreci

1. Terim, kaynağıyla birlikte `"dogrulama": "dogrulanmadi"` olarak eklenir. Sitede **"Doğrulanmadı"** rozetiyle görünür.
2. Veteriner anatomi uzmanı terimi kontrol eder.
3. Onaylanan terimde `dogrulama` alanı `dogrulandi` yapılır ve `notlar` alanına `dogrulayan: <uzman>, <YYYY-AA-GG>` yazılır. Test, bu bilgi olmadan onayı kabul etmez.

## 3D modeller

- Yalnızca **CC0, CC BY 4.0 veya CC BY-NC 4.0** lisanslı modeller kullanılır.
- Lisansı doğrulanamayan model depoya konmaz.
- Her model için `ATIF.md` dosyası ve `data/kaynaklar.json` güncellenir.
- Aday modeller: `docs/model-arastirma.md`.
- Sitede iki model var: `public/modeller/sican-organlar.glb` (Zenodo, CC BY-NC 4.0, değiştirildi) ve `public/modeller/sican-iskelet.glb` (NIH 3D, CC BY 4.0, sadeleştirildi).
- Parça adları ile terimler `data/mesh-eslestirme.json` dosyasında eşlenir; `tests/modeller.test.ts` her adın modelde bulunduğunu denetler.

### 3D modelleri yeniden üretme

Ham dosyalar depoya konmaz (`modeller-ham/` klasörü `.gitignore` içinde).

1. Zenodo kaydındaki zip dosyasını (https://doi.org/10.5281/zenodo.3598649) `modeller-ham/zenodo/` içine açın. NIH 3D kaydındaki (https://3d.nih.gov/entries/3DPX-000361) GLB dosyasını `modeller-ham/nih/rat_skeleton.glb` olarak kaydedin.
2. Organ boşluklarını ayırın. Organlar, 3D yazıcı bloğunun içindeki boşluklardır; betik ince dolum kanallarını keserek her boşluğu ayrı parça yapar:

   ```sh
   D=modeller-ham/zenodo/mgraeser-3DAnatomicalRatModel-face987
   mkdir -p modeller-ham/ara
   node araclar/bosluk-ayir.mjs "$D/1Brain.STL" modeller-ham/ara/1
   node araclar/bosluk-ayir.mjs "$D/2a_Heart_RightLung_LeftLung_Liver_RightKidney_Aorta_VenaCava.STL" modeller-ham/ara/2a
   node araclar/bosluk-ayir.mjs "$D/2a_Heart_RightLung_LeftLung_Liver_RightKidney_Aorta_VenaCava.STL" modeller-ham/ara/2aK 0.25 1.5
   node araclar/bosluk-ayir.mjs "$D/3LeftKidney_Spleen.STL" modeller-ham/ara/3
   ```

   Her komut parçaların özetini ve önizleme resimlerini (`*-ust.png`, `*-yan.png`) üretir. Parça numaraları değişirse `araclar/model-hazirla.mjs` içindeki listeyi güncelleyin.

3. GLB dosyalarını üretin: `node araclar/model-hazirla.mjs`. Sonucu kontrol etmek için: `node araclar/glb-ciz.mjs public/modeller/sican-organlar.glb modeller-ham/ara/son`.

4. Fare modeli (Digimouse, CC BY-SA 4.0): http://neuroimage.usc.edu/mouse_atlas/atlas.zip dosyasını `modeller-ham/digimouse/` içine açın, sonra:

   ```sh
   node araclar/digimouse-hazirla.mjs   # isteğe bağlı önizleme: node araclar/digimouse-hazirla.mjs <önek>
   ```

## Katkı

- Küçük ve anlamlı commit'ler atın (ör. `veri: iskelet terimleri eklendi`).
- Commit öncesi `npm run kontrol` çalıştırın.
- Canlı hayvan fotoğrafı veya videosu, rahatsız edici görsel, reklam ve üçüncü taraf betik eklemeyin.

## Lisans

- Kod: MIT (`LICENSE`).
- İçerik ve modeller: `ICERIK-LISANSI.md`.
  modeller-ham/rosenhain/M01
  node araclar/fare-hazirla.mjs # isteğe bağlı önizleme: node araclar/fare-hazirla.mjs <önek>
  ```

  ```

5. Sıçan beyni (Waxholm v4, CC BY 4.0): Zenodo 8092060 kaydındaki `WHS_SD_rat_atlas_v4p1.h5` ve `WHS_SD_rat_atlas_v4_labels.ilf` dosyalarını `modeller-ham/waxholm/` içine indirin (ilf dosyasını `labels.ilf` adıyla). `model-hazirla.mjs` bunları kullanır.

Tüm modeller ortak yönelimdedir: +X kafa, +Y sırt. Görüntüleyici karın tarafından, kafa yukarıda bakar (diseksiyondaki gibi).

Beyin dosyası kendi koordinatlarında gelir. Gövde modelinin kafasındaki çanağa yerleştirildi: konum, deri modelinin yükseklik haritasından ölçüldü. Beyincik kaudale bakacak şekilde döndürüldü; bu yön ve parça adları uzman doğrulaması bekliyor.

## Katkı

- Küçük ve anlamlı commit'ler atın (ör. `veri: iskelet terimleri eklendi`).
- Commit öncesi `npm run kontrol` çalıştırın.
- Canlı hayvan fotoğrafı veya videosu, rahatsız edici görsel, reklam ve üçüncü taraf betik eklemeyin.

## Lisans

- Kod: MIT (`LICENSE`).
- İçerik ve modeller: `ICERIK-LISANSI.md`.
