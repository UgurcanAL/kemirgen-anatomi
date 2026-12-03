// three.js görüntüleyici. Bu modül yalnızca 3D sayfası açıldığında tembel yüklenir.
import {
  AmbientLight,
  Box3,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export interface Goruntuleyici {
  /** Modeli yükler, seçilebilir mesh adlarını döndürür. */
  yukle(url: string): Promise<string[]>;
  vurgula(ad: string | null): void;
  gorunur(ad: string, acik: boolean): void;
  /** Kamerayı görünen parçalara göre başlangıç görünümüne getirir. */
  sifirla(): void;
  yokEt(): void;
}

const VURGU = new Color(0xb45309);

export function goruntuleyiciKur(
  kap: HTMLElement,
  secildi: (ad: string | null) => void,
): Goruntuleyici {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  kap.append(renderer.domElement);

  const sahne = new Scene();
  const kamera = new PerspectiveCamera(40, 1, 0.1, 5000);
  // Modeller ortak düzende: +X kafa, +Y sırt. Ekranda kafa yukarıda olsun; döndürme hayvanın
  // uzun ekseni çevresinde yapılır (OrbitControls "yukarı" yönünü kurulurken okur).
  kamera.up.set(1, 0, 0);
  kamera.add(new DirectionalLight(0xffffff, 1.6));
  sahne.add(kamera);
  sahne.add(new HemisphereLight(0xffffff, 0x8899aa, 1.2));
  sahne.add(new AmbientLight(0xffffff, 0.3));

  const kontrol = new OrbitControls(kamera, renderer.domElement);
  kontrol.enableDamping = false;

  const kok = new Group();
  sahne.add(kok);
  const meshler = new Map<string, Mesh>();
  let secili: string | null = null;

  const ciz = () => renderer.render(sahne, kamera);
  kontrol.addEventListener('change', ciz);

  const boyutla = () => {
    const g = kap.clientWidth || 300;
    const y = kap.clientHeight || 300;
    renderer.setSize(g, y, false);
    kamera.aspect = g / y;
    kamera.updateProjectionMatrix();
    ciz();
  };
  const gozlem = new ResizeObserver(boyutla);
  gozlem.observe(kap);

  // Sürükleme ile tıklamayı ayırmak için basma noktası saklanır.
  const ray = new Raycaster();
  let basma: { x: number; y: number } | null = null;
  const bas = (e: PointerEvent) => (basma = { x: e.clientX, y: e.clientY });
  const birak = (e: PointerEvent) => {
    if (!basma || Math.hypot(e.clientX - basma.x, e.clientY - basma.y) > 6) return;
    const r = renderer.domElement.getBoundingClientRect();
    const p = new Vector2(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      -((e.clientY - r.top) / r.height) * 2 + 1,
    );
    ray.setFromCamera(p, kamera);
    const hedefler = [...meshler.values()].filter((m) => m.visible && !m.userData.saydam);
    const isabet = ray.intersectObjects(hedefler, false)[0];
    secildi(isabet ? isabet.object.name : null);
  };
  renderer.domElement.addEventListener('pointerdown', bas);
  renderer.domElement.addEventListener('pointerup', birak);

  /** Diseksiyondaki gibi karın tarafından (-Y), hafif yandan bakış; model alana sığdırılır. */
  function kameraYerlestir() {
    // Yalnızca görünen parçalar sığdırılır (gizli gövde/destek kamerayı uzaklaştırmasın).
    const kutu = new Box3();
    for (const m of meshler.values()) if (m.visible) kutu.expandByObject(m);
    if (kutu.isEmpty()) return;
    const merkez = kutu.getCenter(new Vector3());
    const olcu = kutu.getSize(new Vector3());
    const boy = olcu.length();
    const egim = Math.tan((kamera.fov * Math.PI) / 360);
    const oran = (kap.clientWidth || 300) / (kap.clientHeight || 300);
    // Dikeyde uzun eksen (X), yatayda genişlik (Z) sığmalı.
    const uzaklik = Math.max(olcu.x / 2 / egim, olcu.z / 2 / (egim * oran)) * 1.12 + olcu.y / 2;
    kamera.near = boy / 100;
    kamera.far = boy * 10;
    kamera.position.copy(merkez).add(new Vector3(0, -1, 0.3).normalize().multiplyScalar(uzaklik));
    kamera.aspect = oran;
    kamera.updateProjectionMatrix();
    kontrol.target.copy(merkez);
    kontrol.update();
  }

  return {
    async yukle(url) {
      // Model dosyaları meshopt ile sıkıştırılmıştır (EXT_meshopt_compression).
      const yukleyici = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      let gltf;
      if (url.endsWith('.json')) {
        // .glb sunulamayan ortam (Claude sayfası): JSON içinde base64 GLB. data: adresi
        // kullanılmaz, çünkü güvenlik kuralı (CSP) data: indirmelerini engelleyebilir.
        const yanit = await fetch(url);
        if (!yanit.ok) throw new Error(`Model indirilemedi (HTTP ${yanit.status})`);
        const { glb } = (await yanit.json()) as { glb: string };
        const ikili = atob(glb);
        const tampon = new Uint8Array(ikili.length);
        for (let i = 0; i < ikili.length; i++) tampon[i] = ikili.charCodeAt(i);
        gltf = await yukleyici.parseAsync(tampon.buffer, '');
      } else {
        gltf = await yukleyici.loadAsync(url);
      }
      kok.clear();
      meshler.clear();
      gltf.scene.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        o.geometry.computeVertexNormals();
        const eski = o.material as MeshStandardMaterial;
        const mat = eski.clone();
        const saydam = eski.transparent;
        if (saydam) mat.depthWrite = false;
        o.material = mat;
        o.userData.saydam = saydam;
        o.renderOrder = saydam ? 1 : 0;
        meshler.set(o.name, o);
      });
      kok.add(gltf.scene);
      kameraYerlestir();
      boyutla();
      return [...meshler.keys()];
    },
    vurgula(ad) {
      secili = ad;
      for (const [n, m] of meshler) {
        const mat = m.material as MeshStandardMaterial;
        mat.emissive.copy(n === secili ? VURGU : new Color(0x000000));
        mat.emissiveIntensity = n === secili ? 0.6 : 0;
      }
      ciz();
    },
    gorunur(ad, acik) {
      const m = meshler.get(ad);
      if (m) m.visible = acik;
      ciz();
    },
    sifirla() {
      kameraYerlestir();
      ciz();
    },
    yokEt() {
      gozlem.disconnect();
      kontrol.dispose();
      renderer.domElement.removeEventListener('pointerdown', bas);
      renderer.domElement.removeEventListener('pointerup', birak);
      for (const m of meshler.values()) {
        m.geometry.dispose();
        (m.material as MeshStandardMaterial).dispose();
      }
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
