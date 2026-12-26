// Harita, çarpışma ve görüş hesabı. Batıdan doğuya:
// hücre -> koridor -> avlu (kuzeyinde gardiyan odası) -> surlar -> sarnıç
import * as THREE from 'three';
import { nesne } from './varliklar.js';

export const engeller = []; // { x0, x1, z0, z1, h, saydam?, acik? }
const KALINLIK = 0.3;

export function dunyaKur(sahne) {
  const malzeme = (renk) => new THREE.MeshLambertMaterial({ color: renk });
  const tas = malzeme(0x8a7c68);
  const surTasi = malzeme(0xa8946f);
  const demir = malzeme(0x30343a);

  function kutu(x0, z0, x1, z1, h, mat, y = 0) {
    const parca = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h, z1 - z0), mat);
    parca.position.set((x0 + x1) / 2, y + h / 2, (z0 + z1) / 2);
    sahne.add(parca);
    return parca;
  }
  function engel(x0, z0, x1, z1, h, mat = tas) {
    kutu(x0, z0, x1, z1, h, mat);
    engeller.push({ x0, x1, z0, z1, h });
  }
  function duvar(eksen, sabit, bas, son, bosluklar = [], h = 3, mat = tas) {
    const k = KALINLIK / 2;
    const parca = (a, b, yap) => (eksen === 'x' ? yap(a, sabit - k, b, sabit + k) : yap(sabit - k, a, sabit + k, b));
    let su = bas - k;
    for (const [a, b] of bosluklar) {
      parca(su, a, (...o) => engel(...o, h, mat));
      if (b - a < 1.5) parca(a, b, (...o) => kutu(...o, h - 2.2, mat, 2.2)); // kapı üstü
      su = b;
    }
    parca(su, son + k, (...o) => engel(...o, h, mat));
  }
  function zemin(x0, z0, x1, z1, renk) {
    kutu(x0, z0, x1, z1, 0.1, malzeme(renk), -0.1);
  }

  // Hücre
  zemin(-2, 0, 2, 5, 0x5a5148);
  duvar('z', -2, 0, 5); duvar('z', 2, 0, 5); duvar('x', 5, -2, 2);
  // Koridor: güney duvarında hücre kapısı, demirlik ve saklanma oyuğu
  zemin(-8, -3, 24, 0, 0x4d463f);
  duvar('x', 0, -8, 24, [[-0.6, 0.6], [0.6, 1.95], [7, 9]]);
  engeller.push({ x0: 0.6, x1: 2, z0: -0.05, z1: 0.05, h: 3, saydam: true });
  for (let x = 0.7; x < 1.9; x += 0.2) kutu(x - 0.03, -0.03, x + 0.03, 0.03, 2.2, demir);
  duvar('x', -3, -8, 24); duvar('z', -8, -3, 0);
  zemin(7, 0, 9, 2, 0x3a352f);
  duvar('z', 7, 0, 2); duvar('z', 9, 0, 2); duvar('x', 2, 7, 9);
  engel(16.7, -0.75, 17.3, -0.15, 0.8, malzeme(0x6b4423)); // 2. anahtarın fıçısı
  engeller.push({ x0: 20.8, x1: 22.2, z0: -2.85, z1: -2.15, h: 0.8 }); // nöbetçi masası
  // Avlu
  zemin(24, -7, 34, 1, 0x6d6353);
  duvar('z', 24, -7, 1, [[-2.1, -0.9]]); duvar('x', 1, 24, 34);
  duvar('x', -7, 24, 34, [[28.4, 29.6]]); duvar('z', 34, -7, 1, [[-3, -1]]);
  // Gardiyan odası
  zemin(26, -12, 32, -7, 0x5d4a3a);
  duvar('z', 26, -12, -7); duvar('z', 32, -12, -7); duvar('x', -12, 26, 32);
  // Surlar
  zemin(34, -6, 60, 1, 0x8d8064);
  duvar('x', -6, 34, 60, [], 1.1, surTasi); duvar('x', 1, 34, 60, [], 1.1, surTasi);
  duvar('z', 37, -4, 1, [], 2.4, surTasi);
  engel(41, -3.6, 47, -1.4, 2.4, surTasi); engel(49, -3.6, 55, -1.4, 2.4, surTasi);
  // Sarnıç
  zemin(60, -10, 75, 0, 0x4a5257);
  duvar('z', 60, -10, 1, [[-6, -4]]); duvar('x', -10, 60, 75); duvar('x', 0, 60, 75);
  duvar('z', 72, -10, 0, [[-5.6, -4.4]]);
  duvar('z', 75, -10, 0);
  engel(63, -7.5, 68, -2.5, 0.35, malzeme(0x59666b));
  kutu(63.2, -7.3, 67.8, -2.7, 0.04, malzeme(0x2f7fa8), 0.35);

  // Manzara (yalnız görüntü)
  kutu(-150, -200, 250, 150, 0.1, malzeme(0x3d4a2f), -0.3);
  const manzara = (ad, boyut, renk, x, z, y = 0) => {
    const n = nesne(ad, boyut, renk);
    n.position.set(x, y, z);
    sahne.add(n);
    return n;
  };
  manzara('egri-minare', [3, 22, 3], 0xc9a86a, 52, -34).rotation.z = -0.1;
  manzara('mancinik', [3, 4, 5], 0x6b4423, 42, 26).rotation.y = Math.PI;
  manzara('mancinik', [3, 4, 5], 0x6b4423, 54, 30).rotation.y = Math.PI;

  // Yol levhaları
  levha(sahne, '↑ Gardiyan odası', 29, 2.7, -6.7);
  levha(sahne, 'Surlar ve sarnıç →', 33.6, 2.7, -2);
}

function levha(sahne, yazi, x, y, z) {
  const tuval = document.createElement('canvas');
  tuval.width = 512; tuval.height = 96;
  const c = tuval.getContext('2d');
  c.fillStyle = '#2b1d10'; c.fillRect(0, 0, 512, 96);
  c.fillStyle = '#f2d9a0'; c.font = 'bold 46px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(yazi, 256, 50);
  const im = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(tuval) }));
  im.scale.set(2.4, 0.45, 1);
  im.position.set(x, y, z);
  sahne.add(im);
}

// Kapı: kapalıyken engel, açılınca menteşesinden döner.
export function kapiKur(sahne, ad, x, z, dikey, renk) {
  const grup = new THREE.Group();
  const kanat = nesne(ad, [1.2, 2.2, 0.15], renk);
  kanat.position.x = 0.6;
  grup.add(kanat);
  grup.position.set(dikey ? x : x - 0.6, 0, dikey ? z + 0.6 : z);
  const kapaliAci = dikey ? Math.PI / 2 : 0;
  sahne.add(grup);
  const e = dikey
    ? { x0: x - 0.1, x1: x + 0.1, z0: z - 0.6, z1: z + 0.6, h: 2.2 }
    : { x0: x - 0.6, x1: x + 0.6, z0: z - 0.1, z1: z + 0.1, h: 2.2 };
  engeller.push(e);
  return {
    acikMi: () => !!e.acik,
    ayarla(acik, yalnizGoruntu = false) {
      if (!yalnizGoruntu) e.acik = acik;
      grup.rotation.y = kapaliAci + (acik ? Math.PI / 2.1 : 0);
    },
  };
}

// Daireyi (karakter) engellerin dışına iter.
export function carpistir(konum, yaricap = 0.35) {
  for (let tur = 0; tur < 2; tur++) {
    for (const e of engeller) {
      if (e.acik) continue;
      const yx = Math.max(e.x0, Math.min(konum.x, e.x1));
      const yz = Math.max(e.z0, Math.min(konum.z, e.z1));
      const dx = konum.x - yx, dz = konum.z - yz;
      const uzaklik = Math.hypot(dx, dz);
      if (uzaklik >= yaricap) continue;
      if (uzaklik > 1e-6) {
        konum.x = yx + (dx / uzaklik) * yaricap;
        konum.z = yz + (dz / uzaklik) * yaricap;
      } else {
        // Merkez kutunun içinde: en yakın kenardan çıkar
        const s = [konum.x - e.x0, e.x1 - konum.x, konum.z - e.z0, e.z1 - konum.z];
        const i = s.indexOf(Math.min(...s));
        if (i === 0) konum.x = e.x0 - yaricap;
        if (i === 1) konum.x = e.x1 + yaricap;
        if (i === 2) konum.z = e.z0 - yaricap;
        if (i === 3) konum.z = e.z1 + yaricap;
      }
    }
  }
}

// a'dan b'ye giden çizginin ilk engele çarptığı oran (0..1); engel yoksa 1.
export function isin(a, b) {
  let enYakin = 1;
  const d = [b.x - a.x, b.y - a.y, b.z - a.z];
  const o = [a.x, a.y, a.z];
  for (const e of engeller) {
    if (e.acik || e.saydam) continue;
    const alt = [e.x0, 0, e.z0], ust = [e.x1, e.h, e.z1];
    let t0 = 0, t1 = enYakin;
    for (let i = 0; i < 3 && t0 <= t1; i++) {
      if (Math.abs(d[i]) < 1e-9) {
        if (o[i] < alt[i] || o[i] > ust[i]) t1 = -1;
        continue;
      }
      const p = (alt[i] - o[i]) / d[i], q = (ust[i] - o[i]) / d[i];
      t0 = Math.max(t0, Math.min(p, q));
      t1 = Math.min(t1, Math.max(p, q));
    }
    if (t0 <= t1 && t0 < enYakin) enYakin = t0;
  }
  return enYakin;
}
