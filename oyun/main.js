import * as THREE from 'three';
import { durum, durumuSifirla, TOPLAM_SURE } from './durum.js';
import { nesne, canlandir, sesCal, sesleriDurdur } from './varliklar.js';
import { dunyaKur, kapiKur, carpistir, isin } from './dunya.js';
import { Nobetci } from './nobetci.js';
import * as arayuz from './arayuz.js';
import gardiyanAnahtari from '../mini-oyunlar/gardiyan-anahtari.js';
import cilingir from '../mini-oyunlar/cilingir.js';
import kapiKirma from '../mini-oyunlar/kapi-kirma.js';
import final from '../mini-oyunlar/final.js';

const YURUME_HIZI = 4;
const KUZEY = Math.PI, DOGU = Math.PI / 2;

// Deneme için: geliştirme sunucusunda ?sure=20 geri sayımı kısaltır.
const baslangicSuresi = (import.meta.env.DEV && Number(new URLSearchParams(location.search).get('sure'))) || TOPLAM_SURE;

// ---------- Sahne ----------
const tuval = document.getElementById('sahne');
const cizici = new THREE.WebGLRenderer({ canvas: tuval, antialias: true });
const sahne = new THREE.Scene();
sahne.background = new THREE.Color(0x2a3350);
sahne.fog = new THREE.Fog(0x2a3350, 40, 140);
const kamera = new THREE.PerspectiveCamera(65, 1, 0.1, 300);
sahne.add(new THREE.HemisphereLight(0xdfe6ff, 0x554433, 1.8));
const gunes = new THREE.DirectionalLight(0xffd9a0, 1.6);
gunes.position.set(-20, 40, 25);
sahne.add(gunes);

function boyutla() {
  cizici.setPixelRatio(Math.min(devicePixelRatio, 2));
  cizici.setSize(innerWidth, innerHeight, false);
  kamera.aspect = innerWidth / innerHeight;
  kamera.updateProjectionMatrix();
}
addEventListener('resize', boyutla);
boyutla();

dunyaKur(sahne);
const kapilar = {
  hucre: kapiKur(sahne, 'hucre-kapisi', 0, 0, false, 0x4a4f57),
  zindan: kapiKur(sahne, 'zindan-kapisi', 24, -1.5, true, 0x7a4a22),
  oda: kapiKur(sahne, 'oda-kapisi', 29, -7, false, 0x7a4a22),
  gecit: kapiKur(sahne, 'gecit-kapisi', 72, -5, true, 0x55606a),
};

function koy(ad, boyut, renk, x, z, y = 0) {
  const n = nesne(ad, boyut, renk);
  n.position.set(x, y, z);
  sahne.add(n);
  return n;
}
const oyuncu = koy('oyuncu', [0.6, 1.8, 0.6], 0x3f7fd0, 0, 3);
const kardes = koy('kiz-kardes', [0.55, 1.6, 0.55], 0xe08bb5, 29, -10.5);
const gardiyan = koy('gardiyan', [0.6, 1.8, 0.6], 0x8e2f24, 1.3, -0.45);
const mahkum = koy('mahkum', [0.6, 1.8, 0.6], 0xb08d57, 1.3, -1.1);
koy('masa', [1.4, 0.8, 0.7], 0x6b4423, 21.5, -2.5);
koy('kandil', [0.2, 0.35, 0.2], 0x8a7a3a, 21.5, -2.3, 0.8);
const anahtarNesnesi = koy('anahtar', [0.4, 0.12, 0.15], 0xffd34d, 17, -0.45, 0.85);
const cilingirNesnesi = koy('cilingir-seti', [0.35, 0.1, 0.2], 0xc8d0d8, 21.5, -2.68, 0.8);

const sonNobetci = new Nobetci(sahne, { yol: [[-7.4, -1.5], [26, -1.5]], hiz: 5.5, dongu: false, menzil: 8 });
const surNobetcisi = new Nobetci(sahne, { yol: [[39, 0], [39, -4.8], [57, -4.8], [57, 0]], hiz: 1.8, dongu: true });
const finalGardiyanlari = [koy('nobetci', [0.6, 1.8, 0.6], 0xc0392b, 0, 0), koy('nobetci', [0.6, 1.8, 0.6], 0xc0392b, 0, 0)];

// ---------- Görev noktaları (sonGorev) ----------
const GOREVLER = {
  hucre: { x: 0, z: 3.5, yon: KUZEY, bolum: 'Bölüm 1: Zindan' },
  koridor: { x: -0.9, z: 2, yon: KUZEY, bolum: 'Bölüm 2: Kale içi' },
  'zindan-kapisi': { x: 22.5, z: -1, yon: DOGU },
  avlu: { x: 25, z: -1.5, yon: DOGU },
  oda: { x: 29, z: -8.5, yon: 0 },
  surlar: { x: 35, z: -1.5, yon: DOGU, bolum: 'Bölüm 3: Surlar' },
  sarnic: { x: 61.5, z: -5, yon: DOGU },
};
const SIRA = Object.keys(GOREVLER);
const gecildi = (gorev) => SIRA.indexOf(durum.sonGorev) >= SIRA.indexOf(gorev);

// ---------- Oyun hâli ----------
// kip: 'ekran' | 'oyna' | 'mini' | 'karanlik' | 'son'
let kip = 'ekran';
let oturum = 0; // yeniden başlayınca eski mini oyun ve bekleme sonuçlarını geçersiz kılar
let kameraYonu = KUZEY, kameraEgimi = 0.5;
let nobetciBekleme = null; // koridora ilk adımdan sonra nöbetçinin gelişine kalan süre
let anahtarDenendi = false;
let iz = []; // kız kardeşin izlediği ayak izleri
let miniIptal = null;
let sonSahne = null;

function dunyayiDurumaGoreKur() {
  const g = GOREVLER[durum.sonGorev];
  oyuncu.position.set(g.x, 0, g.z);
  oyuncu.rotation.y = kameraYonu = g.yon;
  kameraEgimi = 0.5;
  kapilar.hucre.ayarla(gecildi('koridor'));
  kapilar.zindan.ayarla(gecildi('avlu'));
  kapilar.oda.ayarla(durum.kardesYaninda);
  kapilar.gecit.ayarla(false);
  bogusmayiGoster();
  anahtarNesnesi.visible = !durum.anahtar2;
  cilingirNesnesi.visible = !durum.anahtar3;
  sonNobetci.sifirla(false);
  sonNobetci.bitti = gecildi('zindan-kapisi');
  surNobetcisi.sifirla(true);
  nobetciBekleme = null;
  anahtarDenendi = gecildi('zindan-kapisi');
  finalGardiyanlari.forEach((n) => { n.visible = false; });
  iz = [];
  if (durum.kardesYaninda) kardes.position.set(g.x - Math.sin(g.yon) * 0.8, 0, g.z - Math.cos(g.yon) * 0.8);
  else kardes.position.set(29, 0, -10.5);
  kardes.visible = true;
  sonSahne = null;
  tuslar.clear();
  kamerayiYerlestir();
}

function bogusmayiGoster() {
  const alindi = durum.anahtar1;
  mahkum.visible = !alindi;
  mahkum.rotation.y = 0;
  gardiyan.rotation.set(0, 0, alindi ? Math.PI / 2 : 0);
  gardiyan.position.set(alindi ? 2.6 : 1.3, alindi ? 0.3 : 0, alindi ? -0.4 : -0.45);
}

function gorevKaydet(ad) {
  if (durum.sonGorev === ad) return;
  durum.sonGorev = ad;
  if (GOREVLER[ad].bolum) arayuz.bolumYaz(GOREVLER[ad].bolum);
}

function yeniOyun() {
  oturum++;
  durumuSifirla(baslangicSuresi);
  dunyayiDurumaGoreKur();
  arayuz.karart(null);
  arayuz.ustuGoster(true);
  arayuz.bolumYaz(GOREVLER.hucre.bolum);
  arayuz.ileti('Kale kuşatıldı! Bir mahkûm, gardiyanı demirliklerine yasladı. Anahtarı kap!', 7);
  sesCal('muzik', { dongu: true, siddet: 0.35 });
  sesCal('mancinik');
  kip = 'oyna';
  fareyiKilitle();
}

// Siyah ekran, sonra verilen görevin (yoksa sonGorev'in) başı.
function kaybet(neden, gorev = durum.sonGorev) {
  if (kip !== 'oyna' && kip !== 'mini') return;
  kip = 'karanlik';
  const bu = ++oturum;
  arayuz.ipucu(null);
  arayuz.ileti('');
  arayuz.karart(neden);
  sesCal('yakalandi');
  setTimeout(() => {
    if (bu !== oturum) return;
    durum.sonGorev = gorev;
    if (gorev === 'hucre') durum.anahtar1 = false;
    if (gorev === 'hucre' || gorev === 'koridor') durum.anahtar2 = durum.anahtar3 = false;
    dunyayiDurumaGoreKur();
    arayuz.karart(null);
    kip = 'oyna';
    fareyiKilitle();
  }, 2200);
}

function bitisEkrani(ad, baslik, paragraflar) {
  oturum++;
  kip = 'ekran';
  miniIptal?.abort();
  arayuz.miniKap.hidden = true;
  arayuz.miniKap.replaceChildren();
  arayuz.ustuGoster(false);
  arayuz.ipucu(null);
  arayuz.ileti('');
  arayuz.karart(null);
  document.exitPointerLock?.();
  sesleriDurdur();
  arayuz.ekranAc(ad, baslik, paragraflar, 'Baştan oyna', yeniOyun);
}

// ---------- Mini oyunlar ----------
async function miniOyun(baslat) {
  const bu = oturum;
  kip = 'mini';
  tuslar.clear();
  arayuz.ipucu(null);
  arayuz.ileti('');
  document.exitPointerLock?.();
  const kap = arayuz.miniKap;
  kap.replaceChildren();
  kap.hidden = false;
  miniIptal = new AbortController();
  let sonuc;
  try {
    sonuc = await baslat({ kap, durum, iptal: miniIptal.signal });
  } catch (hata) {
    // Bozuk bir mini oyun oyunu kilitlemesin: geçilmiş say, hatayı konsola yaz.
    console.error('Mini oyun hatası, geçilmiş sayıldı:', hata);
    sonuc = 'basarili';
  }
  if (bu !== oturum) return null; // süre bitti
  miniIptal.abort();
  kap.hidden = true;
  kap.replaceChildren();
  tuslar.clear();
  kip = 'oyna';
  if (sonuc === 'basarili') fareyiKilitle();
  return sonuc;
}

// ---------- Etkileşimler ----------
// metin() null dönerse o an kullanılamaz.
const etkilesimler = [
  {
    x: 1.2, z: 0.5, r: 1.6,
    metin: () => (!durum.anahtar1 ? 'Gardiyanın anahtarını kap' : null),
    async yap() {
      const sonuc = await miniOyun(gardiyanAnahtari);
      if (sonuc === 'basarisiz') return kaybet('Gardiyan kurtuldu.');
      if (sonuc !== 'basarili') return;
      durum.anahtar1 = true;
      sesCal('anahtar');
      bogusmayiGoster();
      arayuz.ileti('1. anahtar sende. Mahkûm kaçıp gözden kayboldu. Hücrenin kapısını aç.');
    },
  },
  {
    x: 0, z: 0, r: 1.5,
    metin: () => (kapilar.hucre.acikMi() ? null : durum.anahtar1 ? 'Hücreyi 1. anahtarla aç' : 'Hücre kapısı (kilitli)'),
    yap() {
      if (!durum.anahtar1) return arayuz.ileti('Kilitli. Anahtar gardiyanda.');
      kapilar.hucre.ayarla(true);
      sesCal('kapi');
      gorevKaydet('koridor');
      arayuz.ileti('Son nöbetçi birazdan koridordan geçecek. Gelince ona görünme: hücrede ya da koridordaki oyukta saklan.', 7);
    },
  },
  {
    x: 17, z: -0.8, r: 1.5,
    metin: () => (durum.anahtar2 ? null : 'Anahtarı al'),
    yap() {
      if (!sonNobetci.bitti) return arayuz.ileti('Önce saklan! Son nöbetçi geçmeden olmaz.');
      durum.anahtar2 = true;
      anahtarNesnesi.visible = false;
      sesCal('anahtar');
      arayuz.ileti('2. anahtar sende. Koridorun sonundaki zindan kapısında dene.');
    },
  },
  {
    x: 21.5, z: -1.9, r: 1.3,
    metin: () => (durum.anahtar3 ? null : 'Sönük kandilin arkasına bak'),
    yap() {
      if (!sonNobetci.bitti) return arayuz.ileti('Önce saklan! Son nöbetçi geçmeden olmaz.');
      durum.anahtar3 = true;
      cilingirNesnesi.visible = false;
      sesCal('anahtar');
      arayuz.ileti('Kandilin arkasında bir çilingir seti! Zindan kapısını bununla açabilirsin.');
    },
  },
  {
    x: 23.6, z: -1.5, r: 1.5,
    metin: () => {
      if (kapilar.zindan.acikMi()) return null;
      if (durum.anahtar2 && !anahtarDenendi) return 'Zindan kapısında 2. anahtarı dene';
      return durum.anahtar3 ? 'Kilidi çilingir setiyle aç' : 'Zindan kapısı (kilitli)';
    },
    async yap() {
      if (!durum.anahtar2) return arayuz.ileti('Kilitli. Koridordaki fıçının üstünde bir anahtar parlıyordu.');
      if (!anahtarDenendi) {
        anahtarDenendi = true;
        return arayuz.ileti(durum.anahtar3
          ? '2. anahtar uymadı. Sakla, bir yere uyuyordur. Çilingir setini kullan.'
          : '2. anahtar uymadı. Sakla, bir yere uyuyordur. Yandaki masaya bir bak.', 7);
      }
      if (!durum.anahtar3) return arayuz.ileti('Bu anahtar uymuyor. Kapının yanındaki masaya bak.');
      gorevKaydet('zindan-kapisi');
      const sonuc = await miniOyun(cilingir);
      if (sonuc === 'basarisiz') return kaybet('Maymuncuk kırıldı.');
      if (sonuc !== 'basarili') return;
      kapilar.zindan.ayarla(true);
      sesCal('kapi');
      gorevKaydet('avlu');
      arayuz.ileti('Kapı açıldı! Kız kardeşin gardiyan odasında olmalı. Geçide giden yol ise surlardan geçiyor.', 7);
    },
  },
  {
    x: 29, z: -6.6, r: 1.5,
    metin: () => (kapilar.oda.acikMi() ? null : 'Gardiyan odasının kapısını kır'),
    async yap() {
      const sonuc = await miniOyun(kapiKirma);
      // Hikâye kararı: burada yakalanınca bölümün başına (koridora) dönülür.
      if (sonuc === 'basarisiz') return kaybet('Gürültüyü duyan gardiyanlar seni yakaladı.', 'koridor');
      if (sonuc !== 'basarili') return;
      kapilar.oda.ayarla(true);
      sesCal('kapi');
      arayuz.ileti('Kapı kırıldı! Kız kardeşin içeride.');
    },
  },
  {
    x: 29, z: -10.5, r: 1.8,
    metin: () => (!durum.kardesYaninda && kapilar.oda.acikMi() ? 'Kız kardeşini kurtar' : null),
    yap() {
      durum.kardesYaninda = true;
      iz = [];
      gorevKaydet('oda');
      arayuz.ileti('Kız kardeşin: "Sarnıçta gizli bir geçit var. Surlardan geçeceğiz, peşindeyim!"', 7);
    },
  },
  {
    x: 71.6, z: -5, r: 1.6,
    metin: () => (kapilar.gecit.acikMi() ? null : 'Gizli geçidi 2. anahtarla aç'),
    async yap() {
      const sonuc = await miniOyun(final);
      if (sonuc === 'basarisiz') return kaybet('Gardiyanlar geçide ulaşmadan seni yakaladı.');
      if (sonuc !== 'basarili') return;
      sonSahneyiBaslat();
    },
  },
];

function yakinEtkilesim() {
  let en = null, enUzaklik = Infinity;
  for (const e of etkilesimler) {
    const u = Math.hypot(oyuncu.position.x - e.x, oyuncu.position.z - e.z);
    if (u < e.r && u < enUzaklik && e.metin()) { en = e; enUzaklik = u; }
  }
  return en;
}

// ---------- Son sahne ----------
function sonSahneyiBaslat() {
  kip = 'son';
  sonSahne = { t: 0, kurtardi: durum.kardesYaninda, kapandi: false };
  kapilar.gecit.ayarla(true);
  sesCal('kapi');
  arayuz.ileti(sonSahne.kurtardi
    ? '2. anahtar uydu! Kız kardeşin geçitten kaçıyor. Kapıyı kapatıp gardiyanları oyala!'
    : '2. anahtar uydu! Geçitten kaçıyorsun.', 6);
  finalGardiyanlari.forEach((n, i) => { n.visible = true; n.position.set(60.5 - i, 0, -5.4 + i * 0.8); });
}

function sonSahneyiIlerlet(dt) {
  const s = sonSahne;
  s.t += dt;
  const kacan = s.kurtardi ? kardes : oyuncu;
  if (s.t < 2) yuruterekGotur(kacan, 74.2, -5, 3.5, dt);
  if (s.t >= 2 && !s.kapandi) { s.kapandi = true; kapilar.gecit.ayarla(false); sesCal('kapi'); }
  finalGardiyanlari.forEach((n, i) => {
    const ilkDurak = n.position.x < 68.8;
    if (ilkDurak) yuruterekGotur(n, 69, -1.6 + i * 0.6, 4.5, dt);
    else yuruterekGotur(n, 70.4, -4.6 + i * 1.2, 4.5, dt);
  });
  if (s.kurtardi && s.kapandi) oyuncu.rotation.y = -DOGU;
  if (s.t < 4.5) return;
  const sn = Math.ceil(durum.kalanSure);
  const kalan = `Kalan süre: ${Math.floor(sn / 60)}:${String(sn % 60).padStart(2, '0')}`;
  if (s.kurtardi) {
    bitisEkrani('son-feda', 'Kız kardeşin kurtuldu', [
      'Kapıyı arkasından kapattın ve gardiyanları tek başına oyaladın.',
      'O, sarnıcın altındaki geçitten özgürlüğe çıktı. Sen Harput Kalesi\'nde kaldın.', kalan]);
  } else {
    bitisEkrani('son-kacis', 'Kaçtın', [
      'Gizli geçitten çıktın, özgürsün.',
      'Ama kız kardeşin hâlâ Harput Kalesi\'nde.', kalan]);
  }
}

function yuruterekGotur(n, x, z, hiz, dt) {
  const dx = x - n.position.x, dz = z - n.position.z;
  const u = Math.hypot(dx, dz);
  if (u < 0.05) return;
  const adim = Math.min(u, hiz * dt);
  n.position.x += (dx / u) * adim;
  n.position.z += (dz / u) * adim;
  n.rotation.y = Math.atan2(dx, dz);
}

// ---------- Girdi ----------
const tuslar = new Set();
addEventListener('keydown', (olay) => {
  if (kip !== 'oyna') return;
  if (olay.code.startsWith('Arrow') || olay.code === 'Space') olay.preventDefault();
  tuslar.add(olay.code);
  if (olay.code === 'KeyE' && !olay.repeat) yakinEtkilesim()?.yap();
});
addEventListener('keyup', (olay) => tuslar.delete(olay.code));
addEventListener('blur', () => tuslar.clear());

function fareyiKilitle() {
  // Tarayıcı izin vermezse sorun değil: fare basılı sürüklenerek ya da ok tuşlarıyla bakılır.
  try { tuval.requestPointerLock?.()?.catch?.(() => {}); } catch { /* izin yok */ }
}
tuval.addEventListener('click', () => { if (kip === 'oyna') fareyiKilitle(); });
addEventListener('mousemove', (olay) => {
  if (kip !== 'oyna') return;
  if (document.pointerLockElement !== tuval && !(olay.buttons & 1)) return;
  kameraYonu -= olay.movementX * 0.003;
  kameraEgimi = THREE.MathUtils.clamp(kameraEgimi + olay.movementY * 0.002, 0.1, 1.2);
});

// ---------- Güncelleme ----------
function yuru(dt) {
  if (tuslar.has('ArrowLeft')) kameraYonu += 2 * dt;
  if (tuslar.has('ArrowRight')) kameraYonu -= 2 * dt;
  const ileri = tuslar.has('KeyW') - tuslar.has('KeyS');
  const sag = tuslar.has('KeyD') - tuslar.has('KeyA');
  if (!ileri && !sag) return;
  const s = Math.sin(kameraYonu), c = Math.cos(kameraYonu);
  const boy = Math.hypot(ileri, sag);
  const x = (s * ileri - c * sag) / boy, z = (c * ileri + s * sag) / boy;
  oyuncu.position.x += x * YURUME_HIZI * dt;
  oyuncu.position.z += z * YURUME_HIZI * dt;
  carpistir(oyuncu.position);
  const hedefAci = Math.atan2(x, z);
  const fark = Math.atan2(Math.sin(hedefAci - oyuncu.rotation.y), Math.cos(hedefAci - oyuncu.rotation.y));
  oyuncu.rotation.y += fark * Math.min(1, 14 * dt);
}

function kardesiYurut(dt) {
  if (!durum.kardesYaninda) return;
  const son = iz.at(-1) ?? kardes.position;
  if (oyuncu.position.distanceTo(son) > 0.3) iz.push(oyuncu.position.clone());
  if (oyuncu.position.distanceTo(kardes.position) < 1.3) { if (iz.length > 5) iz = iz.slice(-5); return; }
  while (iz.length && kardes.position.distanceTo(iz[0]) < 0.2) iz.shift();
  if (iz.length) yuruterekGotur(kardes, iz[0].x, iz[0].z, YURUME_HIZI * 1.1, dt);
}

function bolgeleriDenetle() {
  const { x, z } = oyuncu.position;
  if (durum.sonGorev === 'koridor' && !sonNobetci.bitti && !sonNobetci.etkin && nobetciBekleme === null && z < 0.2) {
    nobetciBekleme = 3;
    arayuz.ileti('Ayak sesleri! Son nöbetçi geliyor, saklan!', 4);
    sesCal('ayak-sesi');
  }
  if (gecildi('avlu')) {
    if (x > 60.6 && durum.sonGorev !== 'sarnic') {
      gorevKaydet('sarnic');
      arayuz.ileti('Su sarnıcı. Gizli geçit karşı duvarda, suyun arkasında.');
    } else if (x > 34.5 && x < 59 && durum.sonGorev !== 'surlar') {
      gorevKaydet('surlar');
      arayuz.ileti('Nöbetçinin kırmızı görüş alanına girme. Arkasından dolan.');
    }
  }
}

function gorevMetni() {
  if (kip === 'son') return '';
  if (!durum.anahtar1) return 'Gardiyanın anahtarını kap';
  switch (durum.sonGorev) {
    case 'hucre': return 'Hücrenin kapısını aç';
    case 'koridor': case 'zindan-kapisi':
      if (!sonNobetci.bitti) return 'Son nöbetçi geçene kadar saklan';
      if (!durum.anahtar2) return 'Koridordaki anahtarı al';
      if (!anahtarDenendi) return '2. anahtarı zindan kapısında dene';
      return durum.anahtar3 ? 'Zindan kapısını çilingir setiyle aç' : 'Kapının yanındaki masaya bak';
    case 'avlu':
      if (kapilar.oda.acikMi()) return 'Kız kardeşini kurtar';
      return 'Kız kardeşini kurtar ya da geçide kaç';
    case 'oda': return 'Kız kardeşinle surlara çık';
    case 'surlar': return 'Nöbetçiye görünmeden sarnıca geç';
    default: return 'Gizli geçidi aç';
  }
}

function adim(dt) {
  if (kip === 'oyna' || kip === 'mini') {
    durum.kalanSure = Math.max(0, durum.kalanSure - dt);
    if (durum.kalanSure === 0) {
      return bitisEkrani('kaybetme', 'Süre bitti', ['Kale düştü, sen hâlâ içerideydin.', 'Bir kez daha dene.']);
    }
  }
  if (kip === 'son') return sonSahneyiIlerlet(dt);
  if (kip !== 'oyna') return;
  yuru(dt);
  kardesiYurut(dt);
  bolgeleriDenetle();
  if (nobetciBekleme !== null && !sonNobetci.etkin) {
    nobetciBekleme -= dt;
    if (nobetciBekleme <= 0) { sonNobetci.sifirla(true); nobetciBekleme = null; }
  }
  sonNobetci.ilerle(dt);
  if (sonNobetci.etkin) {
    kapilar.zindan.ayarla(sonNobetci.konum.x > 21.5, true); // geçerken açılır, arkasından kilitlenir
    if (sonNobetci.bitti) {
      sonNobetci.etkinlestir(false);
      kapilar.zindan.ayarla(false);
      arayuz.ileti('Son nöbetçi savaşa gitti, zindan kapısını arkasından kilitledi. Koridor boş.');
    }
  }
  surNobetcisi.ilerle(dt);
  if (sonNobetci.yakaladiMi(oyuncu.position, dt) || surNobetcisi.yakaladiMi(oyuncu.position, dt)) {
    kaybet('Yakalandın.');
  }
}

const bakis = new THREE.Vector3(), kameraHedefi = new THREE.Vector3();
let gorunenEgim = kameraEgimi;
function kameraIsini(egim) {
  const uzaklik = 5.5, c = Math.cos(egim);
  kameraHedefi.set(
    bakis.x - Math.sin(kameraYonu) * c * uzaklik,
    bakis.y + Math.sin(egim) * uzaklik,
    bakis.z - Math.cos(kameraYonu) * c * uzaklik,
  );
  return isin(bakis, kameraHedefi);
}
// Arkada duvar varsa kamera yaklaşmak yerine duvarın üstüne yükselir (tavan yok).
function kamerayiYerlestir(dt = 1) {
  bakis.set(oyuncu.position.x, 0.9, oyuncu.position.z);
  let egim = kameraEgimi;
  while (egim < 1.35 && kameraIsini(egim) < 1) egim += 0.05;
  gorunenEgim += (egim - gorunenEgim) * Math.min(1, 10 * dt);
  const t = kameraIsini(gorunenEgim);
  kamera.position.lerpVectors(bakis, kameraHedefi, t < 1 ? Math.max(0.12, t - 0.06) : 1);
  kamera.lookAt(bakis.x, 1.4, bakis.z);
}

let onceki = performance.now();
cizici.setAnimationLoop((simdi) => {
  // Sekme arkadayken oyun durur; yavaş bilgisayarda küçük adımlara bölünür.
  const dt = Math.min((simdi - onceki) / 1000, 0.25);
  let kalan = dt;
  onceki = simdi;
  canlandir(dt);
  while (kalan > 0) { adim(Math.min(kalan, 0.05)); kalan -= 0.05; }
  if (kip === 'oyna') {
    const e = yakinEtkilesim();
    arayuz.ipucu(e ? `E · ${e.metin()}` : null);
  }
  if (kip !== 'ekran') arayuz.ustuYaz(durum, gorevMetni());
  kamerayiYerlestir(dt);
  cizici.render(sahne, kamera);
});

dunyayiDurumaGoreKur();
arayuz.ekranAc('baslangic', 'Harput Kalesi\'nden Kaçış', [
  '1122. Kız kardeşinle birlikte esir düştün. Gözünü Harput Kalesi\'nin zindanında açtın.',
  'Kale kuşatma altında. Nöbetçiler surlara koşuyor, 10 dakikan var.',
  '<b>WASD</b> yürü · <b>Fare</b> ya da <b>ok tuşları</b> bak · <b>E</b> etkileşim',
], 'Başla', yeniOyun);

// Deneme için: geliştirme sunucusunda ya da adresin sonunda #deneme varken
if (import.meta.env.DEV || location.hash === '#deneme') window.oyun = { durum, oyuncu, kardes, surNobetcisi, sonNobetci, kip: () => kip, yon: () => kameraYonu };
