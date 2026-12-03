# Atıflar

Bu dosya, depoya eklenen her 3D model için zorunludur. Model eklenmeden önce bu tabloya satır yazılır.
Sitedeki "Kaynaklar ve Atıflar" sayfası `data/kaynaklar.json` dosyasından üretilir; iki dosya aynı bilgiyi taşımalıdır.

| Model dosyası                        | Başlık                                                              | Sahip                                                                                                                              | Kaynak URL                                     | Lisans       | İndirme tarihi | Yapılan değişiklikler                                                                                                                                                      |
| ------------------------------------ | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------ | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `public/modeller/sican-organlar.glb` | 3DAnatomicalRatModel (sürüm 1.0)                                    | Exner, M., Szwargulski, P., Ludewig, P., Knopp, T., Graeser, M.                                                                    | https://doi.org/10.5281/zenodo.3598649         | CC BY-NC 4.0 | 2026-12-03     | Organ boşlukları ayrı parçalara ayrıldı; dolum kanalları, dış blok ve dış hortumlar (2b) atıldı; beyin deri yuvasına yerleştirildi; sadeleştirildi; GLB'ye çevrildi.       |
| `public/modeller/sican-iskelet.glb`  | Rat Skeleton (NIH 3D, 3DPX-000361)                                  | rednasnai (University of Notre Dame); yayın: Doney ve ark. (2013)                                                                  | https://3d.nih.gov/entries/3DPX-000361         | CC BY 4.0    | 2026-12-03     | Üçgen sayısı ~100 binden ~35 bine indirildi; GLB olarak yeniden yazıldı.                                                                                                   |
| `public/modeller/fare-organlar.glb`  | Native CTscans with manual organ segmentation (mikro-BT veritabanı) | Rosenhain, S., Magnuska, Z. A., Yamoah, G. G., Al Rawashdeh, W., Kiessling, F., Gremse, F.; yayın: Scientific Data 5:180294 (2018) | https://doi.org/10.6084/m9.figshare.7058615.v1 | CC0 1.0      | 2026-12-03     | M01 (0.25h) taramasının organ etiketlerinden ve gövde maskesinden yüzey çıkarıldı (surface nets), yumuşatıldı, sadeleştirildi; ortak yönelime döndürüldü; GLB'ye çevrildi. |

- **CC BY-NC 4.0** şartı: site ve organ modeli ticari amaçla kullanılamaz.
- Organ modeli, tıbbi görüntüleme için tasarlanmış basitleştirilmiş bir fantomdur; organ biçimleri gerçek anatomiyle birebir değildir (örneğin akciğerler kutu biçimlidir).
- Fare modeli gerçek bir farenin mikro-BT taramasından gelir. Tarama boyundan leğene kadardır; kafa ve kuyruk yoktur. Bağırsaklar tek parça işaretlenmiştir. CC0 atıf zorunlu kılmaz; yine de kaynak belirtilir.
- Tüm modeller ortak yönelime döndürüldü (+X kafa, +Y sırt). Yön belirleme organ konumlarından yapıldı; uzman doğrulaması bekliyor.
- Parça–terim eşleşmeleri (`data/mesh-eslestirme.json`) uzman doğrulaması bekliyor. Özellikle beyin parçalarının (iki yarıküre + arka bölüm) cerebrum/cerebellum olarak adlandırılması ve sağ/sol tarafların dosya adlarından çıkarılması doğrulanmadı.
- Üretim betikleri: `araclar/` klasörü; adımlar `README.md` dosyasında.

Aday modeller ve lisans incelemesi için: `docs/model-arastirma.md`.
