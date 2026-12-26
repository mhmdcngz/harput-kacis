import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as iskeletliKopya } from 'three/addons/utils/SkeletonUtils.js';

// modeller/, sesler/ ve gorseller/ içindeki her dosya derlemeye kendiliğinden girer.
const dosyalar = import.meta.glob(
  ['../modeller/**/*.glb', '../sesler/**/*.{mp3,ogg,wav,m4a}', '../gorseller/**/*.{png,jpg,jpeg,webp,svg,mp4,webm}'],
  { query: '?url', import: 'default', eager: true },
);

// varlikYolu('sesler/kapi.mp3') -> adres; dosya yoksa null (oyun bozulmaz).
export function varlikYolu(ad) {
  return dosyalar[`../${ad}`] ?? null;
}

// Uzantısız arama: gorselYolu('baslangic') -> gorseller/baslangic.png ya da .jpg ...
function uzantisiz(yol) {
  const bulunan = Object.keys(dosyalar).find((d) => d.replace(/\.\w+$/, '') === `../${yol}`);
  return bulunan ? dosyalar[bulunan] : null;
}
export const gorselYolu = (ad) => uzantisiz(`gorseller/${ad}`);

const sesler = {};
export function sesCal(ad, { dongu = false, siddet = 0.7 } = {}) {
  const yol = uzantisiz(`sesler/${ad}`);
  if (!yol) return;
  const ses = (sesler[ad] ??= new Audio(yol));
  ses.loop = dongu;
  ses.volume = siddet;
  ses.currentTime = 0;
  ses.play().catch(() => {});
}
export function sesleriDurdur() {
  Object.values(sesler).forEach((ses) => ses.pause());
}

const yukleyici = new GLTFLoader();
const canlandiricilar = new Set();
const yuklenenler = {}; // aynı model bir kez okunur, geometri ve doku paylaşılır

// Kutu koyar; modeller/<ad>.glb varsa yüklenince kutunun yerine geçer.
// Model kutunun boyuna göre ölçeklenir, tabanı yere oturtulur.
export function nesne(ad, [en, boy, derinlik], renk) {
  const grup = new THREE.Group();
  const kutu = new THREE.Mesh(
    new THREE.BoxGeometry(en, boy, derinlik),
    new THREE.MeshLambertMaterial({ color: renk }),
  );
  kutu.position.y = boy / 2;
  grup.add(kutu);

  const yol = varlikYolu(`modeller/${ad}.glb`);
  if (yol) {
    (yuklenenler[ad] ??= yukleyici.loadAsync(yol)).then((gltf) => {
      const model = iskeletliKopya(gltf.scene);
      model.traverse((n) => { n.userData.paylasilan = true; });
      const sinir = new THREE.Box3().setFromObject(model);
      const olcu = sinir.getSize(new THREE.Vector3());
      const orta = sinir.getCenter(new THREE.Vector3());
      const enBuyuk = Math.max(en, boy, derinlik);
      const olcek = boy === enBuyuk ? boy / olcu.y : enBuyuk / Math.max(olcu.x, olcu.y, olcu.z);
      if (!Number.isFinite(olcek)) throw new Error('model boş');
      model.scale.multiplyScalar(olcek);
      model.position.sub(new THREE.Vector3(orta.x, sinir.min.y, orta.z).multiplyScalar(olcek));
      grup.remove(kutu);
      kutu.geometry.dispose();
      kutu.material.dispose();
      grup.add(model);
      if (gltf.animations.length) {
        const mikser = new THREE.AnimationMixer(model);
        const bul = (desen) => gltf.animations.find((a) => desen.test(a.name));
        const dur = bul(/idle/i) ?? gltf.animations[0];
        const yuru = bul(/walk/i) ?? bul(/run/i) ?? dur;
        canlandiricilar.add({ grup, mikser, dur: mikser.clipAction(dur), yuru: mikser.clipAction(yuru), eski: null, son: grup.position.clone() });
      }
    }).catch((hata) => console.warn(`${ad}.glb yüklenemedi, kutu gösteriliyor`, hata));
  }
  return grup;
}

// Modelin içinde "idle" ve "walk" animasyonu varsa hareketine göre oynatır.
export function canlandir(dt) {
  for (const c of canlandiricilar) {
    let kok = c.grup;
    while (kok.parent) kok = kok.parent;
    if (!kok.isScene) { canlandiricilar.delete(c); continue; } // mini oyunla birlikte kaldırıldı
    const hizi = c.grup.position.distanceTo(c.son) / Math.max(dt, 0.001);
    c.son.copy(c.grup.position);
    const yeni = hizi > 0.3 ? c.yuru : c.dur;
    if (yeni !== c.eski) {
      c.eski?.fadeOut(0.15);
      yeni.reset().fadeIn(0.15).play();
      c.eski = yeni;
    }
    c.mikser.update(dt);
  }
}

// Çoğaltılacak modeller için (ev, cadir): sahneyi verir; dosya yoksa ya da bozuksa null.
export async function modelAl(ad) {
  const yol = varlikYolu(`modeller/${ad}.glb`);
  if (!yol) return null;
  try {
    return (await yukleyici.loadAsync(yol)).scene;
  } catch (hata) {
    console.warn(`${ad}.glb yüklenemedi, kutu gösteriliyor`, hata);
    return null;
  }
}
