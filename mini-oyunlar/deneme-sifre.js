// Yalnız deneme sayfası (deneme-sifre.html) için; oyuna girmez.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import baslat, { kilitTak } from './sifre.js';
import { KONUSMA } from '../oyun/metinler.js';
import { ortuluGecitKur } from '../oyun/ortulu-gecit.js';
import { boya, dunyaUV, tasMalzemesi, RENK } from '../oyun/doku.js';
import kapiYolu from '../modeller/oda-kapisi.glb?url';
import ses0 from '../sesler/konusma/sifre-0.mp3?url';
import ses1 from '../sesler/konusma/sifre-1.mp3?url';
import ses2 from '../sesler/konusma/sifre-2.mp3?url';

const SESLER = [ses0, ses1, ses2].map((yol) => new Audio(yol));
const bekle = (ms) => new Promise((coz) => setTimeout(coz, ms));

const cizici = new THREE.WebGLRenderer({ canvas: document.getElementById('sahne'), antialias: true });
const sahne = new THREE.Scene();
sahne.background = new THREE.Color(0x2a3350);
const kamera = new THREE.PerspectiveCamera(65, 1, 0.1, 300);
const gunes = new THREE.DirectionalLight(0xffd9a0, 1.6);
gunes.position.set(18, 34, 28);
sahne.add(new THREE.HemisphereLight(0xdfe6ff, 0x554433, 1.8), gunes);
const tas = (en, boy, der, x, y, z, renk = RENK.sur) => sahne.add(new THREE.Mesh(dunyaUV(boya(new THREE.BoxGeometry(en, boy, der).translate(x, y, z).toNonIndexed(), renk)), tasMalzemesi));
tas(24, 0.1, 24, 36, -0.05, -22, RENK.surKoyu);
tas(9.4, 3, 0.3, 30.7, 1.5, -30); tas(9.4, 3, 0.3, 41.3, 1.5, -30); tas(1.2, 0.8, 0.3, 36, 2.6, -30);
tas(6, 3, 0.3, 36, 1.5, -35);
ortuluGecitKur(sahne, () => {});
const kapi = new THREE.Group();
kapi.position.set(35.4, 0, -30);
sahne.add(kapi);
new GLTFLoader().load(kapiYolu, ({ scene }) => {
  const sinir = new THREE.Box3().setFromObject(scene), orta = sinir.getCenter(new THREE.Vector3());
  const olcek = 2.2 / (sinir.max.y - sinir.min.y);
  scene.scale.multiplyScalar(olcek);
  scene.position.set(0.6 - orta.x * olcek, -sinir.min.y * olcek, -orta.z * olcek);
  kapi.add(scene);
});
kilitTak(THREE, kapi);
const oyuncu = new THREE.Group();

function boyutla() {
  cizici.setPixelRatio(Math.min(devicePixelRatio, 2));
  cizici.setSize(innerWidth, innerHeight, false);
  kamera.aspect = innerWidth / innerHeight;
  kamera.updateProjectionMatrix();
}
addEventListener('resize', boyutla);
boyutla();
const kareler = new Set();
let onceki = performance.now();
cizici.setAnimationLoop((simdi) => {
  const dt = Math.min((simdi - onceki) / 1000, 0.1);
  onceki = simdi;
  for (const fn of kareler) fn(dt);
  cizici.render(sahne, kamera);
});
function uzaktanBak() {
  kamera.position.set(36.2, 1.75, -26.6);
  kamera.lookAt(36, 1.35, -30);
}
uzaktanBak();

const kap = document.getElementById('mini'), ekran = document.getElementById('ekran'), ileti = document.getElementById('ileti');
const dugme = ekran.querySelector('button'), yazi = document.getElementById('sonuc');
let sira = Math.floor(Math.random() * 3), yakalandi = false;
dugme.addEventListener('click', async () => {
  dugme.blur();
  ekran.classList.remove('acik');
  if (!yakalandi) sira = (sira + 1) % 3; // yakalanınca şifre değişmez, açılınca sıradaki gelir
  const { kim, soz } = KONUSMA.sifre[sira];
  ileti.textContent = `${kim}: “${soz}”`;
  SESLER[sira].currentTime = 0;
  SESLER[sira].play().catch(() => {});
  await bekle(5700);
  ileti.textContent = '';
  const iptal = new AbortController();
  kap.hidden = false;
  const sonuc = await baslat({ kap, durum: { sifre: sira }, iptal: iptal.signal, THREE, kamera, hedef: kapi, oyuncu, herKare: (fn) => kareler.add(fn) });
  iptal.abort();
  kareler.clear();
  kapi.rotation.y = 0;
  const { surgu, kadran } = kapi.getObjectByName('sifreli-kilit').userData;
  surgu.position.x = surgu.userData.x;
  kadran.rotation.z = 0;
  kap.hidden = true;
  kap.replaceChildren();
  uzaktanBak();
  yakalandi = sonuc !== 'basarili';
  yazi.textContent = yakalandi ? 'Yakalandın. Şifre aynı kaldı, bir daha dene.' : 'Kapı açıldı! Tekrar oynarsan başka bir sıra gelir.';
  dugme.textContent = 'Tekrar oyna';
  ekran.classList.add('acik');
});
