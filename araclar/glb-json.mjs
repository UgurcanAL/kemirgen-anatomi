// .glb dosyası sunamayan ortamlar (Claude sayfası) için GLB'yi JSON içine base64 olarak koyar:
// node araclar/glb-json.mjs <girdi.glb> <cikti.json>   →   {"glb": "<base64>"}
// Görüntüleyici bu dosyayı fetch ile alıp çözer; data: adresi kullanılmaz (CSP engelleyebilir).
import { readFileSync, writeFileSync } from 'node:fs';

const [girdi, cikti] = process.argv.slice(2);
writeFileSync(cikti, JSON.stringify({ glb: readFileSync(girdi).toString('base64') }));
