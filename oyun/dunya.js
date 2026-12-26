// Harita, çarpışma ve görüş hesabı. Oyuncunun yolu:
// hücre -> koridor (köşeden kuzeye döner) -> avlu (kuzeyinde gardiyan odası) -> surlar -> sarnıç
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { nesne } from './varliklar.js';

export const engeller = []; // { x0, x1, z0, z1, h, saydam?, acik? }
const KALINLIK = 0.3;

export function dunyaKur(sahne) {
  // Aynı renkteki sabit kutular sonda tek parçada birleşir (az çizim çağrısı).
  const parcalar = new Map();
  const TAS = 0x8a7c68, SUR = 0xa8946f, DEMIR = 0x30343a, AHSAP = 0x6b4423, YIKIK = 0x75695a;

  function kutu(x0, z0, x1, z1, h, renk, y = 0) {
    const geo = new THREE.BoxGeometry(x1 - x0, h, z1 - z0);
    geo.translate((x0 + x1) / 2, y + h / 2, (z0 + z1) / 2);
    if (!parcalar.has(renk)) parcalar.set(renk, []);
    parcalar.get(renk).push(geo);
  }
  function engel(x0, z0, x1, z1, h, renk = TAS) {
    if (x1 - x0 < 0.01 || z1 - z0 < 0.01) return;
    kutu(x0, z0, x1, z1, h, renk);
    engeller.push({ x0, x1, z0, z1, h });
  }
  function duvar(eksen, sabit, bas, son, bosluklar = [], h = 3, renk = TAS) {
    const k = KALINLIK / 2;
    const parca = (a, b, yap) => (eksen === 'x' ? yap(a, sabit - k, b, sabit + k) : yap(sabit - k, a, sabit + k, b));
    let su = bas - k;
    for (const [a, b] of bosluklar) {
      parca(su, a, (...o) => engel(...o, h, renk));
      if (b - a < 1.5) parca(a, b, (...o) => kutu(...o, h - 2.2, renk, 2.2)); // kapı üstü
      su = b;
    }
    parca(su, son + k, (...o) => engel(...o, h, renk));
  }
  const zemin = (x0, z0, x1, z1, renk) => kutu(x0, z0, x1, z1, 0.1, renk, -0.1);
  // Üç duvarlı yan hücre; koridora bakan duvarı koridor çizer. acikYon: koridorun olduğu yön
  function hucre(x0, z0, x1, z1, acikYon) {
    zemin(x0, z0, x1, z1, 0x3a352f);
    if (acikYon !== 'bati') duvar('z', x0, z0, z1);
    if (acikYon !== 'dogu') duvar('z', x1, z0, z1);
    if (acikYon !== 'kuzey') duvar('x', z0, x0, x1);
    if (acikYon !== 'guney') duvar('x', z1, x0, x1);
  }

  // ---------- Bölüm 1-2: Zindan ----------
  zemin(-2, 0, 2, 5, 0x5a5148);
  duvar('z', -2, 0, 5); duvar('z', 2, 0, 5); duvar('x', 5, -2, 2);
  // Koridorun ilk kolu (doğuya) ve ikinci kolu (kuzeye)
  zemin(-8, -3, 22, 0, 0x4d463f);
  zemin(19, -20, 22, -3, 0x4d463f);
  duvar('x', 0, -8, 22, [[-0.6, 0.6], [0.6, 1.95], [6.4, 7.6], [13.4, 14.6]]);
  duvar('x', -3, -8, 19, [[10.4, 11.6]]);
  duvar('z', -8, -3, 0);
  duvar('z', 19, -20, -3, [[-12.6, -11.4], [-7.1, -5.9]]);
  duvar('x', -20, 19, 22);
  duvar('z', 22, -30, 0, [[-19.1, -17.9]]); // zindan kapısı; avlunun da batı duvarı
  // Oyuncunun hücresindeki demirlik
  engeller.push({ x0: 0.6, x1: 2, z0: -0.05, z1: 0.05, h: 3, saydam: true });
  for (let x = 0.7; x < 1.9; x += 0.2) kutu(x - 0.03, -0.03, x + 0.03, 0.03, 2.2, DEMIR);
  // Yan hücreler: ikisi güneyde, biri kuzeyde, ikisi ikinci kolda (dipteki 2. anahtarı saklar)
  hucre(5, 0, 9, 4, 'kuzey'); engel(8, 3, 8.6, 3.6, 0.8, AHSAP);
  hucre(12, 0, 16, 4, 'kuzey'); engel(12.4, 2.6, 13.4, 3.6, 0.5, YIKIK);
  hucre(9, -7, 13, -3, 'guney'); engel(9.4, -6.6, 11.4, -6, 0.5, AHSAP);
  hucre(15, -8.5, 19, -4.5, 'dogu'); engel(15.4, -5.6, 16.2, -4.9, 0.6, YIKIK);
  hucre(15, -14, 19, -10, 'dogu'); engel(15.3, -13.7, 15.9, -13.1, 0.8, AHSAP);
  engeller.push({ x0: 19.5, x1: 20.9, z0: -19.7, z1: -19, h: 0.8 }); // nöbetçi masası

  // ---------- Bölüm 2: Avlu ve gardiyan odası ----------
  zemin(22, -30, 50, -6, 0x6d6353);
  duvar('x', -6, 22, 50);
  duvar('x', -30, 22, 50, [[35.4, 36.6]]);
  duvar('z', 50, -30, -6, [[-11.5, -9.5]]);
  zemin(33, -35, 39, -30, 0x5d4a3a);
  duvar('z', 33, -35, -30); duvar('z', 39, -35, -30); duvar('x', -35, 33, 39);
  duvar('z', 26, -21, -16, [], 2.4, YIKIK); // girişte siper
  engel(33, -18.4, 42, -17.6, 2.4, YIKIK); // ortadaki yıkık yapı
  engel(37, -22, 37.8, -18.4, 1.9, YIKIK); engel(37, -17.6, 37.8, -14, 1.6, YIKIK);
  engel(33.3, -29.2, 34.3, -27.9, 1.5, AHSAP); // odanın önündeki fıçılar
  engel(39, -29.2, 41.6, -27.9, 1.5, AHSAP); // araba
  engel(46.9, -16.2, 48.6, -14.6, 1.5, AHSAP); // surlara yakın araba
  engel(24, -28, 25.2, -26.8, 1.4, AHSAP); engel(26.4, -9, 27.8, -7.6, 1.4, AHSAP);
  engel(40.6, -14.4, 41.8, -13.2, 1.5, AHSAP);

  // ---------- Bölüm 3: Surlar ----------
  zemin(50, -14.5, 102, -7.5, 0x8d8064);
  duvar('x', -14.5, 50, 102, [], 1.1, SUR); duvar('x', -7.5, 50, 102, [], 1.1, SUR);
  for (let x = 51; x < 102; x += 2) { // mazgal dişleri (yalnız görüntü)
    kutu(x, -14.65, x + 0.9, -14.35, 0.5, SUR, 1.1);
    kutu(x, -7.65, x + 0.9, -7.35, 0.5, SUR, 1.1);
  }
  duvar('z', 53, -12.5, -7.5, [], 2.4, SUR);
  engel(57, -12.1, 63, -9.9, 2.4, SUR); engel(65, -12.1, 71, -9.9, 2.4, SUR);
  // İki nöbetçinin arasındaki güvenli cep
  duvar('z', 74.3, -9.5, -7.5, [], 2.4, SUR);
  duvar('z', 76, -14.5, -9.5, [], 2.4, SUR);
  engel(82, -12.1, 88, -9.9, 2.4, SUR); engel(90, -12.1, 96, -9.9, 2.4, SUR);

  // ---------- Sarnıç ----------
  zemin(102, -18, 120, -5, 0x4a5257);
  duvar('z', 102, -18, -5, [[-9.5, -7.5]]);
  duvar('x', -18, 102, 120); duvar('x', -5, 102, 120);
  duvar('z', 117, -18, -5, [[-11.6, -10.4]]);
  duvar('z', 120, -18, -5);
  engel(106, -15.5, 112.5, -10.5, 0.35, 0x59666b);
  kutu(106.2, -15.3, 112.3, -10.7, 0.04, 0x2f7fa8, 0.35);
  for (const x of [105, 109.2, 113.4]) for (const z of [-9.3, -16.7]) engel(x - 0.3, z - 0.3, x + 0.3, z + 0.3, 3, 0x6c777c);

  for (const [renk, geolar] of parcalar) {
    sahne.add(new THREE.Mesh(mergeGeometries(geolar), new THREE.MeshLambertMaterial({ color: renk })));
  }

  // Yol levhaları
  levha(sahne, '← Gardiyan odası', 26, 2.9, -20);
  levha(sahne, 'Surlar ve sarnıç →', 26, 2.9, -17);
  levha(sahne, 'Gardiyan odası', 36, 2.7, -29.7);
  levha(sahne, 'Surlar ve sarnıç', 49.7, 2.9, -10.5);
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
    grup,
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
    const alt = [e.x0, -10, e.z0], ust = [e.x1, e.h, e.z1];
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

// Taş düşebilecek boş zemin mi?
export function bosMu(x, z, pay = 0.4) {
  return !engeller.some((e) => !e.acik && x > e.x0 - pay && x < e.x1 + pay && z > e.z0 - pay && z < e.z1 + pay);
}

// Yalnız görüntü için zemin yüksekliği (basamaklar). Çarpışma ve görüş iki boyutludur.
export function zeminY(x, z) {
  return 0;
}
