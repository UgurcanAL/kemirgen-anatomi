# Aşama 2a – 3D model araştırması

İnceleme tarihi: 2026-12-03. Lisanslar, kaynak sitelerin kendi kayıtlarından okunmuştur.

| #   | Model                                     | Kaynak                                                                        | Lisans (doğrulanan yer)             | İçerik                                                                                               | Parça adları ayrı mı?                                                                                                                          | Boyut                       |
| --- | ----------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| 1   | 3DAnatomicalRatModel v1.0 (Exner ve ark.) | https://zenodo.org/records/3598649 · DOI 10.5281/zenodo.3598649               | **CC BY-NC 4.0** (Zenodo API kaydı) | Sıçan organları: beyin, akciğerler, kalp, karaciğer, böbrekler, dalak, aorta, vena cava, deri/destek | **Kısmen.** 5 STL dosyası var; adlar dosya adında. Ancak 2a dosyasında kalp, 2 akciğer, karaciğer, sağ böbrek, aorta ve vena cava tek dosyada. | 83,6 MB zip (STL)           |
| 2   | Rat Skeleton (rednasnai)                  | https://3d.nih.gov/entries/3DPX-000361                                        | **CC BY 4.0** (NIH 3D kaydı)        | BT'den elde edilmiş sıçan iskeleti                                                                   | **Hayır.** GLB indirilip incelendi: 1 düğüm, 1 mesh (`rat_skeleton_100k`). Kemikler ayrı değil.                                                | GLB 8,4 MB, ~100 bin üçgen  |
| 3   | Wistar Rat (tgbogdanov)                   | https://sketchfab.com/3d-models/wistar-rat-983667a3c8b64f5787069e79dde466bd   | **CC BY 4.0** (Sketchfab API)       | DICOM'dan elde edilmiş sıçan modeli (iskelet ağırlıklı)                                              | **Doğrulanmadı.** İndirmek için Sketchfab hesabı gerekiyor. 1 materyal var; büyük olasılıkla tek parça.                                        | GLB 10,8 MB, ~428 bin yüzey |
| 4   | Rat Skull (RISD Nature Lab)               | https://sketchfab.com/3d-models/rat-skull-b7e100f06a284730a95bcd7248c3b85e    | **CC BY 4.0** (Sketchfab API)       | Kafatası taraması (Muridae; tür belirtilmemiş)                                                       | Hayır (tek tarama)                                                                                                                             | GLB 6,7 MB                  |
| 5   | Rat-skeleton (marta.rodriguez92)          | https://sketchfab.com/3d-models/rat-skeleton-5689bedba96b4529a8f51831d1ea1670 | **CC BY 4.0** (Sketchfab API)       | Düşük çözünürlüklü iskelet, açıklama yok                                                             | Doğrulanmadı                                                                                                                                   | GLB 0,24 MB, ~6 bin yüzey   |

**Fare** için NIH 3D ve Sketchfab aramalarında anatomik olarak kullanılabilir, açık lisanslı bir model bulunamadı.

## Sonuç

- **Parça adları hazır ayrılmış uygun model yok.** Hiçbir aday "parçaya tıkla, terim kartı açılsın" özelliği için doğrudan kullanılamıyor.
- **Ticari satış modelleri elendi.** Örneğin "Rat Anatomy – SA Anatomy" ve "Rat Skeleton – 3DHorse" ücretli/telifli olduğu için listeye alınmadı.

## Öneri (karar sizde)

- **Organlar için:** 1 numaralı Zenodo modeli. Blender'da "ayrık parçalara böl" işlemiyle organlar ayrılır, her parçaya ad verilir, sonra GLB'ye çevrilip küçültülür.
  - CC BY-NC bu değişikliğe izin verir.
  - Değişiklikler `ATIF.md` dosyasına yazılır.
  - Şartı: site ticari amaçla kullanılmaz.
- **İskelet için:** 2 numaralı NIH modeli (CC BY). Tek parça olduğu için yalnızca "iskelet" katmanı olarak gösterilir. Kemik kemik tıklama yapılamaz; elle bölmek uzmanlık ve zaman ister.
- **Fare:** Şimdilik 3D yok. Fare terimleri yalnızca liste, kart ve sınav bölümlerinde yer alır.

## Karar (2026-12-03)

Kullanıcı **ikisini birden** seçti: organlar (1 numara) ve iskelet (2 numara).

- **Zenodo modeli:** Organlar 3D yazıcı bloğunun içindeki boşluklar olarak tasarlanmış. Bu yüzden ayırma, Blender yerine `araclar/bosluk-ayir.mjs` ile vokseller üzerinden yapıldı.
  - 11 parça çıktı: beyin (3 parça), karaciğer, iki akciğer, kalp, damarlar, iki böbrek ve dalak.
  - Damarlarda aorta ile vena cava birbirinden ayrılamadı, bu yüzden bir terime bağlanmadı.
  - 2b dosyası vücut dışındaki dolum hortumlarıydı ve atıldı.
- **NIH lisansı:** Lisans sürümü NIH 3D veri kaydındaki lisans bağlantısından doğrulandı: https://creativecommons.org/licenses/by/4.0/

## Yenileme (2026-12-03, ikinci tur)

Kullanıcı 3D görüntüyü "yamuk ve eksik" buldu ve hazır model aramasının yinelenmesini, sıçan ile farenin ayrı ayrı gösterilmesini istedi.

- **Yamuk görüntünün nedeni:** Kamera çapraz açıdan bakıyordu ve sıçan organ modeli kendi baskı koordinatlarındaydı. Tüm modeller ortak yönelime döndürüldü (+X kafa, +Y sırt); varsayılan görünüm karın tarafından, kafa yukarıda.
- **Fare (yeni):** Rosenhain ve ark. (2018) mikro-BT veritabanı, figshare, **CC0** (figshare API kaydından doğrulandı). 225 tarama; kemik, akciğer, soluk borusu, kalp, karaciğer, mide, dalak, böbrekler, bağırsak, idrar kesesi elle/yarı otomatik işaretlenmiş. M01 (0.25h) taraması kullanıldı.
- **Sıçan için yeni kaynak bulunamadı:**
  - Sketchfab "Mouse (C57BL/6)" (mattgaidica): Sketchfab'da CC BY yazıyor ama açıklamada CC BY-NC-SA 4.0 deniyor; lisans çelişkili ve yalnızca dış yüzey taraması → kullanılmadı.
  - Neurofauna Rat (Pennsieve, doi:10.26275/kw6v-vftb): kayıtta model dosyası yok (yalnızca 39 KB üst veri) → kullanılamadı.
  - MorphoSource sıçan taramaları: yalnızca kafatası/kemik; ticari olmayan kullanım + hesap sözleşmesi → elendi.
  - NIH 3D'de tek organ modelleri (Rat Heart, Rat Lung, Left Liver Lobe) CC BY-SA → izin verilen lisanslar dışında.
- Sıçanda mide ve bağırsaklar hâlâ yok; bu, sayfada açıkça yazıyor.
