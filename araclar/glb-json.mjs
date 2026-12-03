// .glb dosyası sunamayan ortamlar (Claude sayfası) için GLB'yi JSON içine base64 olarak koyar:
// node araclar/glb-json.mjs <girdi.glb> <cikti.json>   →   {"glb": "<base64>"}
// Görüntüleyici bu dosyayı fetch ile alıp çözer; data: adresi kullanılmaz (CSP engelleyebilir).
// Meshopt sıkıştırması açılır: çözücü WebAssembly ister ve sayfanın CSP kuralı bunu engelleyebilir.
import { writeFileSync } from 'node:fs';
import { glbIO } from './glb-yaz.mjs';

const [girdi, cikti] = process.argv.slice(2);
const io = await glbIO();
const doc = await io.read(girdi);
for (const e of doc.getRoot().listExtensionsUsed())
  if (e.extensionName === 'EXT_meshopt_compression') e.dispose();
const ikili = await io.writeBinary(doc);
writeFileSync(cikti, JSON.stringify({ glb: Buffer.from(ikili).toString('base64') }));
