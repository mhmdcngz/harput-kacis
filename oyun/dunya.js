// Harita, çarpışma ve görüş hesabı. Oyuncunun yolu:
// hücre -> koridor (köşeden kuzeye döner) -> avlu (kuzeyinde gardiyan odası) -> surlar -> sarnıç
import * as THREE from 'three';
import { avluKur } from './avlu.js';
import { ortuluGecitKur, GECIT, SIFRELI_KAPI } from './ortulu-gecit.js';
import { nesne } from './varliklar.js';
import { RENK } from './doku.js';
import { disMekan, zindanKur, sarnicKur, zeminY, HAVUZ, KUCUK_HAVUZLAR, MESALELER } from './ic-mekan.js';

// Yalnız görüntü için zemin yüksekliği (basamaklar). Çarpışma ve görüş iki boyutludur.
export { zeminY };

export const engeller = []; // { x0, x1, z0, z1, h, saydam?, acik?, kameraH? } kameraH: kamera için boyu (yoksa h)
export const kameraEngelleri = []; // yalnız kameranın içinden geçemediği kutular; oyuncu ve nöbetçi için yoktur
// Kameranın altında kalması gereken yerler: { x0, x1, z0, z1, y } y: tavanın altı. oda: içinde aşağı bakış da sınırlanır
export const tavanlar = [];
const KALINLIK = 0.3;
// 1,2 m'lik kapı ve hücre geçişleri: x, z, duvar z boyunca mı
const GECITLER = [
  [0, 0], [7, 0], [14, 0], [11, -3], [19, -12, true], [19, -6.5, true], [22, -18.5, true], [36, -30], [117, -11, true],
].map(([x, z, dikey = false]) => ({ x, z, dikey }));
for (const { x, z, dikey } of GECITLER) { // kapı üstleri
  const [en, boy] = dikey ? [0.15, 0.6] : [0.6, 0.15];
  tavanlar.push({ x0: x - en, x1: x + en, z0: z - boy, z1: z + boy, y: zeminY(x, z) + 2.2 });
}
tavanlar.push({ x0: 33, x1: 39, z0: -35, z1: -30, y: 2.76, oda: true }, { x0: 101.7, x1: 102.15, z0: -9.5, z1: -7.5, y: 2.6 }); // gardiyan odası, sarnıç girişi
const GEDIK = [99.2, 101.4]; // güney korkuluğundaki boşluk; içini gedik.js doldurur

export function dunyaKur(sahne) {
  const dis = disMekan();
  const YIKIK = { renk: RENK.surKoyu };

  // Çarpışma kutusu; görünüşü ciz çizer (yoksa ic-mekan.js toptan çizer).
  function engel(x0, z0, x1, z1, h, ciz) {
    if (x1 - x0 < 0.01 || z1 - z0 < 0.01) return;
    ciz?.(x0, z0, x1, z1, h);
    const e = { x0, x1, z0, z1, h };
    engeller.push(e);
    return e;
  }
  function duvar(eksen, sabit, bas, son, bosluklar = [], h = 3, ciz = undefined, kapiUstu = undefined) {
    const k = KALINLIK / 2;
    const parca = (a, b, yap) => (eksen === 'x' ? yap(a, sabit - k, b, sabit + k) : yap(sabit - k, a, sabit + k, b));
    let su = bas - k;
    for (const [a, b] of bosluklar) {
      parca(su, a, (...o) => engel(...o, h, ciz));
      if (b - a < 1.5) parca(a, b, (...o) => kapiUstu?.(...o));
      su = b;
    }
    parca(su, son + k, (...o) => engel(...o, h, ciz));
  }
  // Üç duvarlı yan hücre; koridora bakan duvarı koridor çizer. acikYon: koridorun olduğu yön
  function hucre(x0, z0, x1, z1, acikYon) {
    if (acikYon !== 'bati') duvar('z', x0, z0, z1);
    if (acikYon !== 'dogu') duvar('z', x1, z0, z1);
    if (acikYon !== 'kuzey') duvar('x', z0, x0, x1);
    if (acikYon !== 'guney') duvar('x', z1, x0, x1);
  }
  const sur = (...o) => dis.duvar(...o);
  const yikik = (...o) => dis.duvar(...o, YIKIK);
  const korkuluk = (...o) => dis.duvar(...o, { yikik: false });
  const lento = (x0, z0, x1, z1) => dis.kutu(x0, 2.2, z0, x1, 3, z1);

  // ---------- Bölüm 1-2: Zindan ----------
  duvar('z', -2, 0, 5); duvar('z', 2, 0, 5); duvar('x', 5, -2, 2);
  // Koridorun ilk kolu (doğuya) ve ikinci kolu (kuzeye)
  duvar('x', 0, -8, 22, [[-0.6, 0.6], [0.6, 1.95], [6.4, 7.6], [13.4, 14.6]]);
  duvar('x', -3, -8, 19, [[10.4, 11.6]]);
  duvar('z', 19, -20, -3, [[-12.6, -11.4], [-7.1, -5.9]]);
  duvar('x', -20, 19, 22);
  // Zindan kapısı; avlunun da batı duvarı. Zindan yüzü kaya, avlu yüzü kesme taş.
  duvar('z', 22, -30, 0, [[-19.1, -17.9]], 3, (x0, z0, x1, z1, h) => sur(22.02, z0, x1, z1, h),
    (x0, z0, x1, z1) => dis.kutu(x0, 2.2, z0, x1, 2.6, z1)); // alçak lento: avluya çıkarken kameranın önünü kapatmasın
  // Koridorun batı ucundaki üç havuzlu oyuk
  duvar('z', -14, -4.5, 1.5); duvar('x', -4.5, -14, -8); duvar('x', 1.5, -14, -8);
  duvar('z', -8, -4.5, 1.5, [[-2.85, -0.15]]);
  for (const [x, z, r] of KUCUK_HAVUZLAR) yuvarlak(x, z, r, 0.28);
  // Oyuncunun hücresindeki demirlik
  engeller.push({ x0: 0.6, x1: 2, z0: -0.05, z1: 0.05, h: 3, saydam: true, kameraH: 3 });
  // Yan hücreler: ikisi güneyde, biri kuzeyde, ikisi ikinci kolda (dipteki 2. anahtarı saklar)
  hucre(5, 0, 9, 4, 'kuzey'); engel(8, 3, 8.6, 3.6, 0.8);
  hucre(12, 0, 16, 4, 'kuzey'); engel(12.4, 2.6, 13.4, 3.6, 0.5);
  hucre(9, -7, 13, -3, 'guney'); engel(9.4, -6.6, 11.4, -6, 0.5);
  hucre(15, -8.5, 19, -4.5, 'dogu'); engel(15.4, -5.6, 16.2, -4.9, 0.6);
  hucre(15, -14, 19, -10, 'dogu'); engel(15.3, -13.7, 15.9, -13.1, 0.8);
  engeller.push({ x0: 19.5, x1: 20.9, z0: -19.7, z1: -19, h: 0.8 }); // nöbetçi masası
  zindanKur(sahne);
  for (const { x, z } of MESALELER) kameraEngelleri.push({ x0: x - 0.1, x1: x + 0.1, z0: z - 0.1, z1: z + 0.1, h: 3 });

  // ---------- Bölüm 2: Avlu ve gardiyan odası ----------
  engel(21.85, -6.15, 50.15, -5.85, 3); // 36-40 arası yıkık, onu avlu.js çizer
  sur(21.85, -6.15, 36, -5.85, 3); sur(40.3, -6.15, 50.15, -5.85, 3);
  duvar('x', -30, 22, 50, [[35.4, 36.6]], 3, sur, lento);
  duvar('z', 50, -30, -6, [[-11.5, -9.5]], 3, sur);
  duvar('z', 33, -35, -30, [], 3, sur); duvar('z', 39, -35, -30, [], 3, sur); duvar('x', -35, 33, 39, [], 3, korkuluk);
  duvar('z', 26, -21, -16, [], 2.4, yikik); // girişte siper
  engel(33, -18.4, 42, -17.6, 2.4, yikik); // ortadaki yıkık yapı; kuzey kolu arkasındaki meşaleyi gizler
  engel(37, -22, 37.8, -18.4, 2.4, yikik); engel(37, -17.6, 37.8, -14, 1.6, yikik).kameraH = 1.85;
  engel(33.3, -29.2, 34.3, -27.9, 1.5, dis.ficilar); // odanın önündeki fıçılar
  engel(39, -29.2, 41.6, -27.9, 1.5, dis.araba);
  engel(46.9, -16.2, 48.6, -14.6, 1.5, dis.araba); // surlara yakın araba
  engel(26.2, -8.2, 27.6, -6.8, 1.4, dis.ficilar);
  engel(40.6, -14.4, 41.8, -13.2, 1.5, dis.sandiklar);

  ortuluGecitKur(sahne, engel); // gardiyan odasının önü
  if (SIFRELI_KAPI) tavanlar.push({ x0: GECIT.x - GECIT.yari - 0.4, x1: GECIT.x + GECIT.yari + 0.4, z0: GECIT.z0, z1: GECIT.z1, y: GECIT.tavan + 0.25, oda: true });

  const avlu = avluKur(sahne, engel, dis.yiginlar);

  // ---------- Bölüm 3: Surlar ----------
  const ilk = engeller.length;
  duvar('x', -14.5, 50, 102, [], 1.1, korkuluk); duvar('x', -7.5, 50, 102, [GEDIK], 1.1, korkuluk);
  engeller.slice(ilk).forEach((e) => { e.kameraH = 1.75; }); // kamera mazgal dişlerinin içine girmesin
  for (let x = 51; x < 102; x += 2) { // mazgal dişleri (yalnız görüntü)
    dis.kutu(x, 1.1, -14.65, x + 0.9, 1.6, -14.35);
    if (x + 0.9 < GEDIK[0] || x > GEDIK[1]) dis.kutu(x, 1.1, -7.65, x + 0.9, 1.6, -7.35);
  }
  duvar('z', 53, -12.5, -7.5, [], 2.4, sur);
  engel(57, -12.1, 63, -9.9, 2.4, sur); engel(65, -12.1, 71, -9.9, 2.4, sur);
  // İki nöbetçinin arasındaki güvenli cep
  duvar('z', 74.3, -9.5, -7.5, [], 2.4, sur);
  duvar('z', 76, -14.5, -9, [], 2.4, sur); // cebin ortası iki nöbetçinin de görüşü dışında kalacak kadar uzun
  engel(82, -12.1, 88, -9.9, 2.4, sur); engel(90, -12.1, 96, -9.9, 2.4, sur);
  dis.bitir(sahne);

  // ---------- Sarnıç ----------
  duvar('z', 102, -18, -5, [[-9.5, -7.5]]);
  duvar('x', -18, 102, 120); duvar('x', -5, 102, 120);
  duvar('z', 117, -18, -5, [[-11.6, -10.4]]);
  duvar('z', 120, -18, -5);
  yuvarlak(HAVUZ.x, HAVUZ.z, HAVUZ.r, 0.35);
  for (const x of [105, 109.2, 113.4]) for (const z of [-9.3, -16.7]) engel(x - 0.3, z - 0.3, x + 0.3, z + 0.3, 3);
  sarnicKur(sahne);
  return { avlu };

  // Yuvarlak havuz: üç kutuluk çarpışma
  function yuvarlak(x, z, r, h) {
    for (const [a, b] of [[1, 0.42], [0.75, 0.75], [0.42, 1]]) engel(x - r * a, z - r * b, x + r * a, z + r * b, h);
  }
}

// Kapı: kapalıyken engel, açılınca menteşesinden döner.
// yon: -1 ise öbür yana açılır
export function kapiKur(sahne, ad, x, z, dikey, renk, yon = 1) {
  const grup = new THREE.Group();
  const kanat = nesne(ad, [1.2, 2.2, 0.15], renk);
  kanat.position.x = 0.6;
  grup.add(kanat);
  grup.position.set(dikey ? x : x - 0.6, zeminY(x, z), dikey ? z + 0.6 : z);
  const kapaliAci = dikey ? Math.PI / 2 : 0;
  sahne.add(grup);
  const e = dikey
    ? { x0: x - 0.1, x1: x + 0.1, z0: z - 0.6, z1: z + 0.6, h: 2.2 }
    : { x0: x - 0.6, x1: x + 0.6, z0: z - 0.1, z1: z + 0.1, h: 2.2 };
  engeller.push(e);
  // Açık kanat duvara dik durur; kamera içinden geçmesin
  const kanatYeri = dikey ? { x0: Math.min(x, x - yon * 1.2), x1: Math.max(x, x - yon * 1.2), z0: z + 0.5, z1: z + 0.7 }
    : { x0: x - 0.7, x1: x - 0.5, z0: Math.min(z, z - yon * 1.2), z1: Math.max(z, z - yon * 1.2) };
  kameraEngelleri.push({ ...kanatYeri, h: 2.2, get acik() { return !e.acik; } });
  const aci = (acik) => kapaliAci + (acik ? yon * Math.PI / 2.1 : 0);
  let kilitsiz = false; // bir kez açıldı, artık oyuncu açıp kapatabilir
  let bekle = 0; // art arda basılan E kapıyı hemen geri çevirmesin (sn)
  let hedef = null; // dönen kanadın varacağı açı
  return {
    grup, x, z, dikey,
    acikMi: () => !!e.acik,
    kilitsizMi: () => kilitsiz,
    hazirMi: () => kilitsiz && bekle <= 0,
    ayarla(acik, yalnizGoruntu = false) {
      if (!yalnizGoruntu) { e.acik = kilitsiz = acik; bekle = 1; }
      hedef = null;
      grup.rotation.y = aci(acik);
    },
    // Kilidi açılmış kapıyı açar ya da kapatır
    cevir() {
      e.acik = !e.acik;
      hedef = aci(e.acik);
      bekle = 0.5;
    },
    ilerle(dt) {
      bekle -= dt;
      if (hedef === null) return;
      const fark = hedef - grup.rotation.y, adim = 4.5 * dt;
      if (Math.abs(fark) <= adim) { grup.rotation.y = hedef; hedef = null; } else grup.rotation.y += Math.sign(fark) * adim;
    },
  };
}

// En yakın kapı geçişine uzaklık (m)
export function gecitUzakligi({ x, z }) {
  let en = Infinity;
  for (const g of GECITLER) en = Math.min(en, Math.hypot(x - g.x, z - g.z));
  return en;
}

// Kapıdan geçerken karakteri yumuşakça ortaya çeker, pervaza takılmasın. adim: bu karede gidilen yol
export function gecideHizala(konum, dx, dz) {
  for (const g of GECITLER) {
    const boyuna = g.dikey ? konum.x - g.x : konum.z - g.z, enine = g.dikey ? konum.z - g.z : konum.x - g.x;
    const ileri = g.dikey ? dx : dz, yana = g.dikey ? dz : dx;
    if (Math.abs(boyuna) > 0.9 || Math.abs(enine) > 0.95 || Math.abs(ileri) < Math.abs(yana) * 0.6) continue;
    if (boyuna * ileri > 0 && Math.abs(boyuna) > 0.4) continue; // çıkmış, uzaklaşıyor
    const cek = Math.sign(enine) * Math.min(Math.abs(enine), Math.abs(ileri) * 0.9);
    if (g.dikey) konum.z -= cek; else konum.x -= cek;
  }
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
// goruntu: kamera için. Alçak engeller görünen (alçaktaki) zemine göre ölçülür, yüksek duvarların üstünden aşılmaz.
const d = [0, 0, 0], o = [0, 0, 0], alt = [0, -10, 0], ust = [0, 0, 0]; // karede yüzlerce kez çağrılır, yeniden kurulmasın
export function isin(a, b, goruntu = false, kutular = engeller) {
  let enYakin = 1;
  d[0] = b.x - a.x; d[1] = b.y - a.y; d[2] = b.z - a.z;
  o[0] = a.x; o[1] = a.y; o[2] = a.z;
  for (const e of kutular) {
    if (e.acik || (e.saydam && !(goruntu && e.kameraH))) continue;
    alt[0] = e.x0; alt[2] = e.z0;
    ust[0] = e.x1; ust[1] = goruntu ? kameraBoyu(e) : e.h; ust[2] = e.z1;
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

function kameraBoyu(e) {
  const h = e.kameraH ?? e.h;
  return h < 2 ? h + (e.taban ??= zeminY((e.x0 + e.x1) / 2, (e.z0 + e.z1) / 2)) : 50;
}

// Taş düşebilecek boş zemin mi?
export function bosMu(x, z, pay = 0.4) {
  return !engeller.some((e) => !e.acik && x > e.x0 - pay && x < e.x1 + pay && z > e.z0 - pay && z < e.z1 + pay);
}
