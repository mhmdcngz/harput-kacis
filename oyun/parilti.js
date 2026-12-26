// Süt Kalesi efsanesi: gardiyan odasından gizli geçide kadar duvarların harcı süt beyazı parlar.
// Duvarların kendisine dokunmaz; önlerine yalnız derzleri çizilmiş saydam yüzeyler koyar.
import * as THREE from 'three';
import { dunyaUV } from './doku.js';
import { GECIT, SIFRELI_KAPI } from './ortulu-gecit.js';

const PAY = 0.08;
const UST = 2.6;
// [eksen, duvar yüzü, baş, son, yüzün baktığı yön, üst sınır?] yol sırasıyla
const YUZLER = [
  ['z', 33.15, -34.8, -30.2, 1], ['z', 38.85, -34.8, -30.2, -1],
  ['x', -30.15, 33.2, 35.4, -1], ['x', -30.15, 36.6, 38.8, -1],
  // odanın önündeki örtülü geçit: önce içi, çıkınca dış yüzü
  ...(SIFRELI_KAPI ? [['z', GECIT.x + GECIT.yari, GECIT.z0, GECIT.z1 - 0.1, -1, 2.3]] : []),
  ['x', -29.85, SIFRELI_KAPI ? 37.35 : 36.7, 49.8, 1],
  ['z', 49.85, -29.8, -11.6, -1],
  ['x', -7.65, 50.2, 74.1, -1, 1.05],
  ['x', -9.9, 57, 63, 1, 2.35], ['x', -9.9, 65, 71, 1, 2.35],
  ['x', -7.65, 76, 99.1, -1, 1.05],
  ['x', -9.9, 82, 88, 1, 2.35], ['x', -9.9, 90, 96, 1, 2.35],
  ['x', -5.15, 102.2, 116.8, -1],
  ['z', 116.85, -10.4, -5.2, -1], ['z', 116.85, -15, -11.6, -1],
];

// doku.js'teki kesme taşla aynı derz düzeni: 8 sıra, sırayla 4 ve 5 taş
function harcDokusu() {
  const tuval = document.createElement('canvas');
  tuval.width = tuval.height = 256;
  const c = tuval.getContext('2d');
  for (const [kalinlik, renk] of [[11, 'rgba(190,205,255,.16)'], [6, 'rgba(225,232,255,.35)'], [2.4, 'rgba(255,253,244,1)']]) {
    c.fillStyle = renk;
    for (let s = 0; s <= 8; s++) c.fillRect(0, s * 32 - kalinlik / 2, 256, kalinlik);
    for (let s = 0; s < 8; s++) {
      const adet = s % 2 ? 5 : 4, en = 256 / adet, kay = s % 2 ? 0 : en / 2;
      for (let i = 0; i <= adet; i++) c.fillRect(i * en + kay - kalinlik / 2, s * 32, kalinlik, 32);
    }
  }
  const doku = new THREE.CanvasTexture(tuval);
  doku.wrapS = doku.wrapT = THREE.RepeatWrapping;
  doku.anisotropy = 4;
  return doku;
}

export class Parilti {
  constructor(sahne) {
    const map = harcDokusu();
    this.grup = new THREE.Group();
    this.parcalar = YUZLER.map(([eksen, yuz, bas, son, yon, ust = UST]) => {
      const ALT = (bas + (eksen === 'z' ? yuz : 0)) > 100 ? -1.6 : 0; // sarnıcın zemini aşağıda
      const geo = new THREE.PlaneGeometry(son - bas, ust - ALT);
      if (eksen === 'x') geo.rotateY(yon > 0 ? 0 : Math.PI).translate((bas + son) / 2, (ust + ALT) / 2, yuz + yon * PAY);
      else geo.rotateY(yon * Math.PI / 2).translate(yuz + yon * PAY, (ust + ALT) / 2, (bas + son) / 2);
      const mal = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      const ag = new THREE.Mesh(dunyaUV(geo), mal);
      this.grup.add(ag);
      return ag;
    });
    sahne.add(this.grup);
    this.ayarla(false);
  }

  // yavas: ilk kez yanarken odadan geçide doğru sırayla açılır
  ayarla(acik, yavas = false) {
    this.grup.visible = acik;
    this.zaman = yavas ? 0 : 100;
  }

  guncelle(dt) {
    if (!this.grup.visible) return;
    this.zaman += dt;
    this.parcalar.forEach((p, i) => {
      const acilma = Math.max(0, Math.min(1, this.zaman * 1.6 - i * 0.7));
      // Parıltı yol yönünde dalga dalga akar
      p.material.opacity = acilma * (0.62 + 0.3 * Math.sin(this.zaman * 2.4 - i * 0.9));
    });
  }
}
