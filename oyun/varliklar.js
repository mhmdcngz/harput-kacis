import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as iskeletliKopya } from 'three/addons/utils/SkeletonUtils.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { indir } from './indir.js';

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
export const sesAl = (ad) => sesler[ad]; // konuşma sürerken müzik kısılsın diye
export function sesleriDurdur() {
  Object.values(sesler).forEach((ses) => ses.pause());
}

const yukleyici = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

// ---------- Model indirme ----------
// Web sürümünde modeller ayrı dosyadır (npm run build:web). Önce ilk bölümün modelleri iner;
// onlar hazır olunca yükleme ekranı (oyun/yukleyici.js) kalkar, kalanlar arkada iner.
const ILK_MODELLER = ['oyuncu', 'gardiyan', 'mahkum', 'hucre-kapisi'];
// Kalanlar oyuncunun karşısına çıkış sırasıyla, birer birer iner.
const SONRAKI_MODELLER = ['nobetci', 'zindan-kapisi', 'masa', 'kandil', 'cilingir-seti', 'kiz-kardes', 'oda-kapisi', 'mancinik', 'gecit-kapisi'];
const ekran = window.harputYukleme; // yalnız web sürümünde var
const okunanlar = {}; // aynı dosya bir kez iner

const oku = (ad) => (okunanlar[ad] ??= indir(varlikYolu(`modeller/${ad}.glb`)).then((veri) => yukleyici.parseAsync(veri, '')));
const ilkler = ILK_MODELLER.filter((ad) => varlikYolu(`modeller/${ad}.glb`));
// İlk bölüm hazır olunca çözülür; giriş videosu da ancak o zaman inmeye başlar (giris.js)
export const ilkHazir = !ekran ? Promise.resolve() : new Promise((coz) => {
  const basla = () => Promise.all(ilkler.map((ad) => oku(ad).then(() => ekran.modelIndi(ad, ilkler.length))))
    .then(() => { ekran.bitti(); coz(); })
    .catch((hata) => {
      ilkler.forEach((ad) => okunanlar[ad]?.catch(() => { delete okunanlar[ad]; }));
      ekran.hata(hata, basla);
    });
  setTimeout(basla); // oyunun kalanı kurulsun
});
let sira = ilkHazir;
const siradakiler = {};
const sirayaKoy = (ad) => (siradakiler[ad] ??= sira = sira.catch(() => {}).then(() => oku(ad)));
if (ekran) SONRAKI_MODELLER.filter((ad) => varlikYolu(`modeller/${ad}.glb`)).forEach((ad) => sirayaKoy(ad).catch(() => {}));
function modelOku(ad) {
  if (!ekran) return oku(ad);
  return ilkler.includes(ad) ? ilkHazir.then(() => oku(ad)) : sirayaKoy(ad);
}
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
    (yuklenenler[ad] ??= modelOku(ad)).then((gltf) => {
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
      if (gltf.animations.length) canlandirici(grup, model, gltf.animations);
    }).catch((hata) => console.warn(`${ad}.glb yüklenemedi, kutu gösteriliyor`, hata));
  }
  return grup;
}

// Klipteki ayakların gidip geldiği yoldan, klibin hangi hıza göre yapıldığını bulur (m/sn).
function klipHizi(model, mikser, klip, yerde, varsayilan) {
  const ayak = model.getObjectByName('ayakSol') ?? model.getObjectByName('footl');
  if (!ayak) return varsayilan;
  const eylem = mikser.clipAction(klip).play();
  const p = new THREE.Vector3(), ters = new THREE.Matrix4();
  let az = Infinity, cok = -Infinity;
  for (let i = 0; i < 24; i++) {
    mikser.setTime((klip.duration * i) / 24);
    model.parent.updateWorldMatrix(true, true);
    p.setFromMatrixPosition(ayak.matrixWorld).applyMatrix4(ters.copy(model.parent.matrixWorld).invert());
    az = Math.min(az, p.z);
    cok = Math.max(cok, p.z);
  }
  eylem.stop();
  return (cok - az) / (klip.duration * yerde) || varsayilan;
}

function canlandirici(grup, model, klipler) {
  const mikser = new THREE.AnimationMixer(model);
  const bul = (desen) => klipler.find((a) => desen.test(a.name));
  const dur = bul(/idle/i) ?? klipler[0], yuru = bul(/walk/i) ?? dur, kos = bul(/run/i) ?? yuru;
  const c = {
    grup, mikser, hiz: 0, son: grup.position.clone(),
    yuruHizi: yuru === dur ? 1.6 : klipHizi(model, mikser, yuru, 0.55, 1.6),
    kosHizi: kos === dur ? 4.5 : klipHizi(model, mikser, kos, 0.38, 4.5),
  };
  // Üçü hep çalar, ağırlıkları hıza göre değişir; böylece geçişte sıçrama olmaz.
  c.eylem = [dur, yuru, kos].map((k) => mikser.clipAction(k));
  c.eylem.forEach((e, i) => { e.enabled = true; e.setEffectiveWeight(i ? 0 : 1).play(); });
  c.eylem[0].time = Math.random() * dur.duration;
  canlandiricilar.add(c);
}

// Durma, yürüme ve koşma kliplerini gerçek hıza göre karıştırır; adım temposu hıza uyar, ayak kaymaz.
export function canlandir(dt) {
  if (dt <= 0) return;
  for (const c of canlandiricilar) {
    let kok = c.grup;
    while (kok.parent) kok = kok.parent;
    if (!kok.isScene) { canlandiricilar.delete(c); continue; } // mini oyunla birlikte kaldırıldı
    const p = c.grup.position;
    let v = Math.hypot(p.x - c.son.x, p.z - c.son.z) / dt;
    c.son.copy(p);
    if (v > 9) v = 0; // ışınlandı (kayıt noktasına dönüş)
    c.hiz += (v - c.hiz) * (1 - Math.exp(-12 * dt));
    const [dur, yuru, kos] = c.eylem;
    const hareket = THREE.MathUtils.smoothstep(c.hiz, 0.08, 0.7);
    const kosma = kos === yuru ? 0 : THREE.MathUtils.smoothstep(c.hiz, c.yuruHizi * 1.65, c.yuruHizi * 2.15);
    dur.setEffectiveWeight(1 - hareket);
    if (yuru !== dur) {
      yuru.setEffectiveWeight(hareket * (1 - kosma));
      yuru.timeScale = THREE.MathUtils.clamp(c.hiz / c.yuruHizi, 0.6, 1.8);
    }
    if (kos !== yuru) {
      kos.setEffectiveWeight(hareket * kosma);
      kos.timeScale = THREE.MathUtils.clamp(c.hiz / c.kosHizi, 0.7, 1.5);
      // İki klibin adımları aynı ayakla atılsın
      const [onde, izleyen] = kosma > 0.5 ? [kos, yuru] : [yuru, kos];
      izleyen.time = (onde.time / onde.getClip().duration) * izleyen.getClip().duration;
    }
    c.mikser.update(dt);
  }
}

// Çoğaltılacak modeller için (ev, cadir): sahneyi verir; dosya yoksa ya da bozuksa null.
export async function modelAl(ad) {
  const yol = varlikYolu(`modeller/${ad}.glb`);
  if (!yol) return null;
  try {
    return (await modelOku(ad)).scene.clone();
  } catch (hata) {
    console.warn(`${ad}.glb yüklenemedi, kutu gösteriliyor`, hata);
    return null;
  }
}
