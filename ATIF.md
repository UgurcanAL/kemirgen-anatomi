# Atıflar

Bu dosya, depoya eklenen her 3D model için zorunludur. Model eklenmeden önce bu tabloya satır yazılır.
Sitedeki "Kaynaklar ve Atıflar" sayfası `data/kaynaklar.json` dosyasından üretilir; iki dosya aynı bilgiyi taşımalıdır.

| Model dosyası                        | Başlık                             | Sahip                                                             | Kaynak URL                             | Lisans       | İndirme tarihi | Yapılan değişiklikler                                                                                                                                                |
| ------------------------------------ | ---------------------------------- | ----------------------------------------------------------------- | -------------------------------------- | ------------ | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `public/modeller/sican-organlar.glb` | 3DAnatomicalRatModel (sürüm 1.0)   | Exner, M., Szwargulski, P., Ludewig, P., Knopp, T., Graeser, M.   | https://doi.org/10.5281/zenodo.3598649 | CC BY-NC 4.0 | 2026-12-03     | Organ boşlukları ayrı parçalara ayrıldı; dolum kanalları, dış blok ve dış hortumlar (2b) atıldı; beyin deri yuvasına yerleştirildi; sadeleştirildi; GLB'ye çevrildi. |
| `public/modeller/sican-iskelet.glb`  | Rat Skeleton (NIH 3D, 3DPX-000361) | rednasnai (University of Notre Dame); yayın: Doney ve ark. (2013) | https://3d.nih.gov/entries/3DPX-000361 | CC BY 4.0    | 2026-12-03     | Üçgen sayısı ~100 binden ~35 bine indirildi; GLB olarak yeniden yazıldı.                                                                                             |

- **CC BY-NC 4.0** şartı: site ve organ modeli ticari amaçla kullanılamaz.
- Organ modeli, tıbbi görüntüleme için tasarlanmış basitleştirilmiş bir fantomdur; organ biçimleri gerçek anatomiyle birebir değildir (örneğin akciğerler kutu biçimlidir).
- Parça–terim eşleşmeleri (`data/mesh-eslestirme.json`) uzman doğrulaması bekliyor. Özellikle beyin parçalarının (iki yarıküre + arka bölüm) cerebrum/cerebellum olarak adlandırılması ve sağ/sol tarafların dosya adlarından çıkarılması doğrulanmadı.
- Üretim betikleri: `araclar/` klasörü; adımlar `README.md` dosyasında.

Aday modeller ve lisans incelemesi için: `docs/model-arastirma.md`.
