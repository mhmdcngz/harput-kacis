import * as THREE from 'three';
import { durum, durumuSifirla, ipucuMetni, TOPLAM_SURE } from './durum.js';
import { nesne, canlandir, sesCal, sesleriDurdur } from './varliklar.js';
import { dunyaKur, kapiKur, carpistir, gecitUzakligi, gecideHizala, bosMu, zeminY, engeller } from './dunya.js';
import { IsikYolu, YOLLAR, SECIM_YERI } from './isik.js';
import { Parilti } from './parilti.js';
import { Gedik, GEDIK, disariY } from './gedik.js';
import { IKINCI_SIFRE, SutOdasi, KAPAK_YERI, METIN as ODA_METNI } from './sut-odasi.js';
import { Nobetci } from './nobetci.js';
import { Taslar } from './taslar.js';
import kilitliKutu, { KILITLI_KUTU, kutuKur, SET_YERI, METIN as KUTU_METNI } from '../mini-oyunlar/kilitli-kutu.js';
import { kaleKur } from './kale.js';
import { manzaraKur } from './manzara.js';
import * as arayuz from './arayuz.js';
import { KONUSMA, SON } from './metinler.js';
import { Veda } from './veda.js';
import { araOynat, girisOynat, girisOynuyor } from './giris.js';
import { TakipKamerasi } from './kamera.js';
import { Durus } from './durus.js';
import { Uyari } from './uyari.js';
import { SIFRELI_KAPI, gecitte } from './ortulu-gecit.js';
import { Alarm } from './alarm.js';
import { anahtarYap } from '../mini-oyunlar/anahtar.js';
import gardiyanAnahtari from '../mini-oyunlar/gardiyan-anahtari.js';
import cilingir from '../mini-oyunlar/cilingir.js';
import kapiKirma from '../mini-oyunlar/kapi-kirma.js';
import sifre, { kilitTak } from '../mini-oyunlar/sifre.js';
import final from '../mini-oyunlar/final.js';
import harcKilidi from '../mini-oyunlar/harc-kilidi.js';
import { kardesTakibi } from '../mini-oyunlar/kiz-kardes.js';

const KOSMA_HIZI = 4.2, YURUME_HIZI = 1.9; // Shift basılıyken yürür
const AVLU_NOBETCISI_ILERI = 0.5, ODA_DONUSU_ILERI = 3; // sn
const EGILME_HIZI = 1.7, EGILME_MENZILI = 0.6; // eğilince nöbetçi bu oranda yakından görür
const ZIPLAMA_HIZI = 3.7, YERCEKIMI = 12; // en çok 0,57 m; çarpışma iki boyutlu, duvar aşılmaz
const GORUS_ACISI = 65;
const KUZEY = Math.PI, DOGU = Math.PI / 2;

// Deneme için: geliştirme sunucusunda ?sure=20 geri sayımı kısaltır.
const ZOR_SURE = 480; // Zor modda süre 8 dakika (sn)
const baslangicSuresi = () => (import.meta.env.DEV && Number(new URLSearchParams(location.search).get('sure'))) || (durum.zor ? ZOR_SURE : TOPLAM_SURE);

// ---------- Sahne ----------
const tuval = document.getElementById('sahne');
const cizici = new THREE.WebGLRenderer({ canvas: tuval, antialias: true });
const sahne = new THREE.Scene();
sahne.background = new THREE.Color(0x2a3350);
sahne.fog = new THREE.Fog(0x2a3350, 60, 420);
const kamera = new THREE.PerspectiveCamera(GORUS_ACISI, 1, 0.1, 600);
const gokIsigi = new THREE.HemisphereLight(0xdfe6ff, 0x554433, 1.8);
sahne.add(gokIsigi);
const gunes = new THREE.DirectionalLight(0xffd9a0, 1.6);
gunes.position.set(18, 34, 28); // şafağın geldiği yön
sahne.add(gunes);

// Her bölgenin havası: zindan dar ve loş, dışarısı açık, sarnıç serin ve karanlık.
const HAVA = {
  zindan: { sis: new THREE.Color(0x14100e), yakin: 7, uzak: 30, gok: 1.15, gunes: 0.35 },
  disari: { sis: new THREE.Color(0x2a3350), yakin: 60, uzak: 420, gok: 1.8, gunes: 1.6 },
  sarnic: { sis: new THREE.Color(0x0b1a20), yakin: 6, uzak: 26, gok: 1.1, gunes: 0.2 },
};
function havayiAyarla(dt) {
  const { x } = oyuncu.position;
  const acikta = kip === 'manzara' || (x > 22 && x < 102);
  // Açık kapıdan ve sarnıç girişinden bakınca da şehir ve gök görünür
  disarisi.visible = acikta || (x > 19 && x <= 22 && oyuncu.position.z < -12) || (x >= 102 && x < 117.5);
  if (disarisi.visible) {
    const g = manzara.guncelle(dt, 1 - durum.kalanSure / TOPLAM_SURE, oyuncu.position);
    HAVA.disari.sis.copy(g.sis);
    HAVA.disari.gok = 1.55 + 0.4 * g.isik;
    HAVA.disari.gunes = 0.9 + 0.8 * g.isik;
    gunes.color.copy(g.gunes);
  }
  const h = acikta ? HAVA.disari : x <= 22 ? HAVA.zindan : HAVA.sarnic;
  const k = Math.min(1, 3 * dt);
  sahne.fog.color.lerp(h.sis, k);
  sahne.background.copy(sahne.fog.color);
  sahne.fog.near += (h.yakin - sahne.fog.near) * k;
  sahne.fog.far += (h.uzak - sahne.fog.far) * k;
  gokIsigi.intensity += (h.gok * alarm.isikCarpani - gokIsigi.intensity) * k;
  gunes.intensity += (h.gunes - gunes.intensity) * k;
}

function boyutla() {
  cizici.setPixelRatio(Math.min(devicePixelRatio, 2));
  cizici.setSize(innerWidth, innerHeight, false);
  kamera.aspect = innerWidth / innerHeight;
  kamera.updateProjectionMatrix();
}
addEventListener('resize', boyutla);
boyutla();

const { avlu } = dunyaKur(sahne);
const disarisi = new THREE.Group(); // şehir, kuşatma, gökyüzü; kapalı yerlerde çizilmez
sahne.add(disarisi);
kaleKur(disarisi);
const manzara = manzaraKur(disarisi);
const kapilar = {
  hucre: kapiKur(sahne, 'hucre-kapisi', 0, 0, false, 0x4a4f57),
  zindan: kapiKur(sahne, 'zindan-kapisi', 22, -18.5, true, 0x7a4a22, -1),
  oda: kapiKur(sahne, 'oda-kapisi', 36, -30, false, 0x7a4a22),
  gecit: kapiKur(sahne, 'gecit-kapisi', 117, -11, true, 0x55606a),
};

function koy(ad, boyut, renk, x, z, y = 0) {
  const n = nesne(ad, boyut, renk);
  n.position.set(x, y + zeminY(x, z), z);
  sahne.add(n);
  return n;
}
const oyuncu = koy('oyuncu', [0.6, 1.8, 0.6], 0x3f7fd0, 0, 3);
const kardes = koy('kiz-kardes', [0.55, 1.6, 0.55], 0xe08bb5, 36, -33.5);
const gardiyan = koy('gardiyan', [0.6, 1.8, 0.6], 0x8e2f24, 1.3, -0.45);
const mahkum = koy('mahkum', [0.6, 1.8, 0.6], 0xb08d57, 1.3, -1.1);
koy('masa', [1.4, 0.8, 0.7], 0x6b4423, 20.2, -19.35);
koy('kandil', [0.2, 0.35, 0.2], 0x8a7a3a, 20.2, -19.15, 0.8);
const anahtarNesnesi = anahtarYap(THREE); // sandığın üstünde yatar, boğumu tahtaya değer
anahtarNesnesi.scale.setScalar(1.6);
anahtarNesnesi.rotation.set(-Math.PI / 2, 0, 0.45);
anahtarNesnesi.position.set(15.53, zeminY(15.6, -13.4) + 0.836, -13.54);
sahne.add(anahtarNesnesi);
const cilingirNesnesi = koy('cilingir-seti', [0.35, 0.1, 0.2], 0xc8d0d8, 20.2, -19.52, 0.8);
const setKutusu = KILITLI_KUTU ? kutuKur(THREE, sahne) : null; // set masada değil, bu kutunun içinde
if (setKutusu) cilingirNesnesi.position.set(...SET_YERI);

const sonNobetci = new Nobetci(sahne, { yol: [[-7.4, -1.5], [20.5, -1.5], [20.5, -18.5], [24, -18.5]], hiz: 5.5, dongu: false, menzil: 8 });
const nobetciler = [
  new Nobetci(sahne, { yol: [[34, -10], [34.2, -9.6], [41.5, -10], [43.8, -18], [44.1, -17.9], [41.5, -10]], hiz: 2.1, dongu: true, menzil: 9, yariAci: 0.87 }), // avlu: doğu yarısında gidip gelir, ışığın yolunu ve gardiyan odasının önünü görmez. Menzil ve doğu dönüşü (41.5): sura yeni çıkanı 0,6 sn'den uzun görmesin; kuzey dönüşü (-18): odadan surlara giden kuzey duvarı boyu geçilebilsin
  new Nobetci(sahne, { yol: [[55, -8.5], [55, -13.3], [72, -13.3], [72, -8.5]], hiz: 1.9, dongu: true, menzil: 11, yariAci: Math.PI / 4 }), // surların batısı
  new Nobetci(sahne, { yol: [[80, -13.3], [80, -8.5], [98.5, -8.5], [98.5, -13.3]], hiz: 1.9, dongu: true, menzil: 11, yariAci: Math.PI / 4 }), // surların doğusu
];
const taslar = new Taslar(sahne, {
  alanlar: [{ x0: 54, x1: 73.5, z0: -14, z1: -8 }, { x0: 77, x1: 101, z0: -14, z1: -8 }],
  uygunMu: bosMu,
});
taslar.carpinca = () => sesCal('mancinik');
const alarm = new Alarm(sahne, gokIsigi, nobetciler);
const isikYolu = new IsikYolu(sahne);
const parilti = new Parilti(sahne);
const gedik = new Gedik(sahne);
const sutOdasi = new SutOdasi(sahne);
// Seçim yapılmadan, kurtarma yolunda da kız kardeş alınmadan avludan çıkılmaz (görünmez engel)
const avluCikisi = { x0: 49.9, x1: 50.1, z0: -11.5, z1: -9.5, h: 3, saydam: true };
engeller.push(avluCikisi);
const finalGardiyanlari = [koy('nobetci', [0.6, 1.8, 0.6], 0xc0392b, 0, 0), koy('nobetci', [0.6, 1.8, 0.6], 0xc0392b, 0, 0)];

// ---------- Görev noktaları (sonGorev) ----------
// Yakalanınca buralara dönülür: hiçbiri nöbetçilerin kırmızı alanına girmez.
// kardes: kız kardeşin duracağı yer; verilmezse oyuncunun arkası
const GOREVLER = {
  hucre: { x: 0, z: 3.5, yon: KUZEY, bolum: 'Bölüm 1: Zindan' },
  koridor: { x: -0.9, z: 2, yon: KUZEY, bolum: 'Bölüm 2: Kale içi' },
  'zindan-kapisi': { x: 21.2, z: -17.7, yon: KUZEY },
  avlu: { x: 23.4, z: -18.5, yon: DOGU },
  oda: { x: 36, z: -31.5, yon: 0 },
  surlar: { x: 51.4, z: -13.2, yon: DOGU, bolum: 'Bölüm 3: Surlar' },
  sarnic: { x: 103.5, z: -10.9, yon: DOGU, kardes: [103.2, -8.9] },
};
const SIRA = Object.keys(GOREVLER);
const gecildi = (gorev) => SIRA.indexOf(durum.sonGorev) >= SIRA.indexOf(gorev);

// ---------- Oyun hâli ----------
// kip: 'ekran' | 'oyna' | 'mini' | 'karanlik' | 'son'
let kip = 'ekran';
let oturum = 0; // yeniden başlayınca eski mini oyun ve bekleme sonuçlarını geçersiz kılar
let nobetciBekleme = null; // koridora ilk adımdan sonra nöbetçinin gelişine kalan süre
let anahtarDenendi = false;
if (SIFRELI_KAPI) kilitTak(THREE, kapilar.oda.grup);
let odaKirildi = false; // gardiyan odasının kapısı açıldı
let sifreSoylendi = false, sifreDuyuldu = false; // bu gelişte söylendi, en az bir kez sonuna kadar dinlendi
let sifreYakin = 0, sifreUzak = 0; // son söyleyişten beri kapıya en yakın gelinen, sonra en çok uzaklaşılan yer (m)
const CEKILME = 1.2, YAKLASMA = 0.5; // şifreyi yeniden duymak için: bu kadar geri çekil, sonra bu kadar yaklaş (m)
let surYarisi = false; // ilk sur nöbetçisi geçildi: kaybedince aradaki cepten devam
const takipKamerasi = new TakipKamerasi(kamera, oyuncu);
const uyari = new Uyari(sahne, [sonNobetci, ...nobetciler]);
const takip = kardesTakibi({ kardes, oyuncu, konus: arayuz.konus });
const durusOyuncu = new Durus(oyuncu), durusKardes = new Durus(kardes);
let egik = false, egilme = 0; // istenen duruş ve şu anki eğilme (0..1)
let ziplamaY = 0, ziplamaHizi = 0; // yerden yükseklik
let escBasildi = false; // son mini oyundan Esc ile mi çıkıldı
let mini = null; // süren mini oyun: { iptal, kareler, grup, geriAl, hata }
let kameraDonusu = null; // mini oyundan sonra kendi kameramıza yumuşak dönüş
let sonSahne = null;
const MANZARA_SURESI = 2.6;
let manzaraGorundu = false, manzaraZamani = 0; // surlara ilk çıkışta bir kez

// Ayağa kaldırır ve yere indirir (mini oyun, son sahne, baştan başlama)
function dikDur() {
  egik = false;
  egilme = ziplamaY = ziplamaHizi = takipKamerasi.alcal = 0;
  takipKamerasi.govdeyiAyarla();
  durusOyuncu.geriAl();
  durusKardes.geriAl();
  oyuncu.position.y = zeminY(oyuncu.position.x, oyuncu.position.z);
}

function dunyayiDurumaGoreKur() {
  dikDur();
  const g = durum.sonGorev === 'surlar' && surYarisi ? { x: 74.8, z: -8.4, yon: DOGU, kardes: [74.8, -9.2] } : GOREVLER[durum.sonGorev];
  oyuncu.position.set(g.x, zeminY(g.x, g.z), g.z);
  oyuncu.rotation.set(0, g.yon, 0);
  kardes.rotation.set(0, g.yon, 0);
  kapilar.hucre.ayarla(gecildi('koridor'));
  kapilar.zindan.ayarla(gecildi('avlu'));
  kapilar.oda.ayarla(durum.kardesYaninda || odaKirildi);
  gedik.sifirla(durum.secim === 'kac');
  sutOdasi.ayarla(durum.secim === 'kac');
  parilti.ayarla(durum.kardesYaninda);
  isikYolu.kapat(); // ışık yolun başından yeniden başlasın
  isigiAyarla();
  kapilar.gecit.ayarla(false);
  bogusmayiGoster();
  anahtarNesnesi.visible = !durum.anahtar2;
  cilingirNesnesi.visible = !durum.anahtar3;
  setKutusu?.ayarla(durum.anahtar3);
  alarm.ayarla(durum.anahtar3);
  sonNobetci.sifirla(false);
  sonNobetci.bitti = gecildi('zindan-kapisi');
  nobetciler.forEach((n) => n.sifirla(true));
  // Avludaki yola biraz ileriden başlar ki dönünce hemen koşan oyuncu hep aynı yerde ona rastlamasın
  const ilerden = durum.sonGorev === 'oda' ? ODA_DONUSU_ILERI : AVLU_NOBETCISI_ILERI;
  for (let t = 0; t < ilerden; t += 0.05) nobetciler[0].ilerle(0.05, false);
  taslar.sifirla();
  nobetciBekleme = null;
  sifreSoylendi = false;
  anahtarDenendi = gecildi('zindan-kapisi');
  finalGardiyanlari.forEach((n) => { n.visible = false; });
  const [kx, kz] = g.kardes ?? [g.x - Math.sin(g.yon) * 0.8, g.z - Math.cos(g.yon) * 0.8]; // varsayılan: oyuncunun arkası
  if (durum.kardesYaninda) kardes.position.set(kx, 0, kz);
  else kardes.position.set(36, 0, -33.5);
  takip.sifirla();
  kardes.visible = true;
  sonSahne = null;
  kamera.fov = GORUS_ACISI;
  kamera.updateProjectionMatrix();
  kameraDonusu = null;
  hizVektoru.set(0, 0, 0);
  tuslar.clear();
  takipKamerasi.sifirla(g.yon);
  kamerayiYerlestir();
}

function isigiAyarla() {
  avluCikisi.acik = durum.secim === 'kac' || durum.kardesYaninda;
  const yol = !gecildi('avlu') || durum.kardesYaninda || gecildi('surlar') ? null : YOLLAR[durum.secim ?? 'secim'];
  if (yol) isikYolu.ac(yol, oyuncu.position);
  else isikYolu.kapat();
}

function secimiSor() {
  kip = 'secim';
  tuslar.clear();
  arayuz.ipucu(null);
  arayuz.ileti('');
  document.exitPointerLock?.();
  arayuz.konus(KONUSMA.secim, null, secimiAc);
}
function secimiAc() {
  arayuz.secimAc('Ne yapacaksın?', [
    { yazi: 'Kaç', deger: 'kac' },
    { yazi: 'Kız kardeşin burada, onu da kurtar', deger: 'kurtar' },
  ], (secim) => {
    durum.secim = secim;
    gedik.sonuKapat(secim === 'kac');
    sutOdasi.ayarla(secim === 'kac');
    isigiAyarla();
    arayuz.ileti(secim === 'kac'
      ? 'Tek başınasın. Işık seni surlara götürüyor.'
      : 'Kız kardeşin gardiyan odasında. Işığı takip et, ' + (SIFRELI_KAPI ? 'kapının önünde onu dinle.' : 'kapıyı kır.'), 6);
    kip = 'oyna';
    fareyiKilitle();
  });
}

function bogusmayiGoster() {
  const alindi = durum.anahtar1;
  mahkum.visible = !alindi;
  mahkum.rotation.set(0, 0, 0);
  gardiyan.rotation.set(0, 0, alindi ? Math.PI / 2 : 0);
  gardiyan.position.set(alindi ? 2.6 : 1.3, (alindi ? 0.3 : 0) + zeminY(1.3, -0.45), alindi ? -0.4 : -0.45);
}

function gorevKaydet(ad) {
  if (durum.sonGorev === ad) return;
  durum.sonGorev = ad;
  if (GOREVLER[ad].bolum) arayuz.bolumYaz(GOREVLER[ad].bolum);
}

let darbeT = 0;
function demireCarp(dt) {
  const once = darbeT;
  darbeT += dt;
  const t = darbeT - 0.57;
  if (once < 0.57 && t >= 0) sesCal('demir-darbe', { siddet: 0.95 });
  const itis = Math.max(0, 1 + t / 0.48) ** 2;
  const sarsinti = t < 0 ? 0 : Math.exp(-8 * t);
  const z = t < 0 ? -0.68 + 0.76 * itis : 0.08 * sarsinti * Math.cos(20 * t);
  gardiyan.position.z = -0.45 + z;
  gardiyan.rotation.x = t < 0 ? 0.09 * itis : 0.09 * sarsinti * Math.cos(24 * t);
  mahkum.position.z = -1.1 + z + 0.09 * Math.min(1, itis);
  mahkum.rotation.x = 0.19 * Math.min(1, itis);
  if (darbeT >= 1.46) {
    mahkum.position.z = -1.1;
    bogusmayiGoster();
    kip = 'oyna';
    arayuz.ileti('Mahkûm gardiyanı tutuyor. Yaklaş ve E ile anahtarı kap!', 7);
  }
}

function yeniOyun() {
  oturum++;
  durumuSifirla(baslangicSuresi());
  manzaraGorundu = odaKirildi = surYarisi = sifreDuyuldu = false;
  dunyayiDurumaGoreKur();
  arayuz.karart(null);
  arayuz.ustuGoster(true);
  arayuz.bolumYaz(GOREVLER.hucre.bolum);
  darbeT = 0;
  sesCal('muzik', { dongu: true, siddet: 0.35 });
  kip = 'darbe';
  tuslar.clear();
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
    if (gorev === 'hucre' || gorev === 'koridor') durum.anahtar2 = durum.anahtar3 = odaKirildi = false;
    dunyayiDurumaGoreKur();
    arayuz.karart(null);
    kip = 'oyna';
    fareyiKilitle();
    if (durum.secim && (gorev === 'avlu' || gorev === 'oda')) arayuz.ileti('Nöbetçi sana dönükse sur kapısının yanındaki arabanın arkasında bekle.', 6);
  }, 2200);
}

function bitisEkrani(ad, baslik, paragraflar, ust) {
  oturum++;
  kip = 'ekran';
  miniBitir();
  kameraDonusu = null;
  arayuz.ustuGoster(false);
  arayuz.ipucu(null);
  arayuz.ileti('');
  arayuz.karart(null);
  document.exitPointerLock?.();
  sesleriDurdur();
  arayuz.ekranAc(ad, baslik, paragraflar, 'Baştan oyna', baslangicEkrani, ust);
}

// ---------- Mini oyunlar ----------
// Nesnenin ve parçalarının yerini saklar; dönen işlev hepsini eski hâline getirir.
function yeriniSakla(kok) {
  const eski = [];
  kok.traverse((n) => eski.push([n, n.position.clone(), n.rotation.clone(), n.scale.clone(), n.visible]));
  return () => {
    for (const [n, konum, donus, olcek, gorunur] of eski) {
      n.position.copy(konum);
      n.rotation.copy(donus); // quaternion geri yüklenirse rotation.y başka sayıya çözülür, karakter ters yürür
      n.scale.copy(olcek);
      n.visible = gorunur;
    }
  };
}

// hedef: mini oyunun ilgili olduğu 3D nesne (kapı ya da gardiyan)
async function miniOyun(baslat, hedef) {
  dikDur();
  hizVektoru.set(0, 0, 0);
  escBasildi = false;
  if (baslat === cilingir) oyuncu.visible = takipKamerasi.uzaklik > 0.85; // orada kamera yerinde kalır, gövde önünü kapatmasın
  const bu = oturum;
  kip = 'mini';
  tuslar.clear();
  arayuz.ipucu(null);
  arayuz.ileti('');
  document.exitPointerLock?.();
  const kap = arayuz.miniKap;
  kap.replaceChildren();
  kap.hidden = false;
  const iptal = new AbortController();
  const grup = new THREE.Group();
  sahne.add(grup);
  const { fov, near, far, zoom } = kamera;
  const geriAlinacaklar = [yeriniSakla(hedef), yeriniSakla(oyuncu)];
  const kareler = new Set();
  let hataVer;
  const kareHatasi = new Promise((_, reddet) => { hataVer = reddet; });
  kareHatasi.catch(() => {});
  mini = {
    iptal, grup, kareler, hataVer,
    geriAl() {
      geriAlinacaklar.forEach((f) => f());
      kameraDonusu = { t: 0, konum: kamera.position.clone(), yon: kamera.quaternion.clone(), fov: kamera.fov };
      kamera.up.set(0, 1, 0);
      Object.assign(kamera, { fov, near, far, zoom });
      kamera.updateProjectionMatrix();
    },
  };
  let sonuc;
  try {
    sonuc = await Promise.race([kareHatasi, baslat({
      kap, durum, iptal: iptal.signal,
      THREE, kamera, grup, hedef, oyuncu, nesne,
      herKare: (fn) => { if (!iptal.signal.aborted) kareler.add(fn); },
    })]);
  } catch (hata) {
    // Bozuk bir mini oyun oyunu kilitlemesin: geçilmiş say, hatayı konsola yaz.
    console.error('Mini oyun hatası, geçilmiş sayıldı:', hata);
    sonuc = 'basarili';
  }
  if (bu !== oturum) return null; // süre bitti
  miniBitir();
  tuslar.clear();
  kip = 'oyna';
  if (sonuc === 'basarili') fareyiKilitle();
  return sonuc;
}

// Mini oyunun sahnede ve ekranda bıraktığı her şeyi kaldırır.
function miniBitir() {
  if (!mini) return;
  const { iptal, grup, kareler, geriAl } = mini;
  mini = null;
  iptal.abort();
  arayuz.ileti(''); // mini oyunda başlayan söz sürmesin
  kareler.clear();
  geriAl();
  sahne.remove(grup);
  grup.traverse((n) => {
    if (n.userData.paylasilan) return; // sahnedeki aynı model kullanıyor
    n.geometry?.dispose();
    [n.material].flat().forEach((malzeme) => malzeme?.dispose());
  });
  arayuz.miniKap.hidden = true;
  arayuz.miniKap.replaceChildren();
}

function miniKare(dt) {
  try {
    for (const fn of mini.kareler) fn(dt);
  } catch (hata) {
    mini?.kareler.clear();
    mini?.hataVer(hata);
  }
}

// ---------- Etkileşimler ----------
// metin() null dönerse o an kullanılamaz.
const etkilesimler = [
  {
    x: 1.2, z: 0.5, r: 1.6,
    metin: () => (!durum.anahtar1 ? 'Gardiyanın anahtarını kap' : null),
    async yap() {
      const sonuc = await miniOyun(gardiyanAnahtari, gardiyan);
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
    metin: () => (kapilar.hucre.kilitsizMi() ? null : durum.anahtar1 ? 'Hücreyi 1. anahtarla aç' : 'Hücre kapısı (kilitli)'),
    yap() {
      if (!durum.anahtar1) return arayuz.ileti('Kilitli. Anahtar gardiyanda.', 5, 'Kilitli.');
      kapilar.hucre.ayarla(true);
      sesCal('kapi');
      gorevKaydet('koridor');
    },
  },
  {
    x: 16.2, z: -13, r: 1.5,
    metin: () => (durum.anahtar2 ? null : 'Anahtarı al'),
    yap() {
      if (!sonNobetci.bitti) return arayuz.ileti('Önce saklan! Son nöbetçi geçmeden olmaz.', 5, 'Şimdi olmaz, nöbetçi daha geçmedi.');
      durum.anahtar2 = true;
      anahtarNesnesi.visible = false;
      sesCal('anahtar');
      arayuz.ileti('2. anahtar sende. Köşeyi dönünce koridorun sonundaki zindan kapısında dene.');
    },
  },
  {
    x: 20.2, z: -18.6, r: 1.2,
    metin: () => (durum.anahtar3 ? null : setKutusu ? KUTU_METNI.ipucu : 'Sönük kandilin arkasına bak'),
    async yap() {
      if (!sonNobetci.bitti) return arayuz.ileti('Önce saklan! Son nöbetçi geçmeden olmaz.', 5, 'Şimdi olmaz, nöbetçi daha geçmedi.');
      if (setKutusu) {
        const sonuc = await miniOyun(kilitliKutu, setKutusu.kutu);
        if (sonuc === 'vazgec') fareyiKilitle();
        if (sonuc !== 'basarili') return;
        setKutusu.ayarla(true);
      }
      const bulundu = setKutusu ? KUTU_METNI.bulundu : 'Kandilin arkasında bir çilingir seti!';
      durum.anahtar3 = true;
      alarm.baslat();
      arayuz.konus(KONUSMA.alarm); // ipucu bu bağırıştan sonra gösterilir
      cilingirNesnesi.visible = false;
      sesCal('anahtar');
      arayuz.ileti(!durum.anahtar2 ? `${bulundu} Şimdi ışık sızan yan hücredeki anahtarı bul.`
        : anahtarDenendi ? `${bulundu} Zindan kapısını bununla açabilirsin.`
          : `${bulundu} Ama önce kapıda 2. anahtarı dene.`, 10);
    },
  },
  {
    x: 21.7, z: -18.5, r: 1.3,
    metin: () => {
      if (kapilar.zindan.kilitsizMi()) return null;
      if (durum.anahtar2 && !anahtarDenendi) return 'Zindan kapısında 2. anahtarı dene';
      return durum.anahtar2 && durum.anahtar3 ? 'Kilidi çilingir setiyle aç' : 'Zindan kapısı (kilitli)';
    },
    async yap() {
      if (!durum.anahtar2) return arayuz.ileti('Kilitli. Basamakların altındaki, ışık sızan yan hücrede anahtar olabilir.', 5, 'Kilitli.');
      if (!anahtarDenendi) {
        anahtarDenendi = true;
        arayuz.konus(KONUSMA.uymadi); // ileti bu sözden sonra gösterilir
        return arayuz.ileti(durum.anahtar3
          ? '2. anahtar uymadı. Sakla, bir yere uyuyordur. Çilingir setini kullan.'
          : '2. anahtar uymadı. Sakla, bir yere uyuyordur. Yandaki masaya bir bak.', 7);
      }
      if (!durum.anahtar3) return arayuz.ileti('Bu anahtar uymuyor. Kapının yanındaki masaya bak.', 5, 'Bu anahtar uymuyor.');
      gorevKaydet('zindan-kapisi');
      const sonuc = await miniOyun(cilingir, kapilar.zindan.grup);
      if (sonuc === 'basarisiz') return kaybet(escBasildi ? 'Vazgeçtin.' : 'Maymuncuk kırıldı.');
      if (sonuc !== 'basarili') return;
      kapilar.zindan.ayarla(true);
      sesCal('kapi');
      gorevKaydet('avlu');
      isigiAyarla();
      arayuz.ileti('Kapı açıldı! Kale ayakta, biri elinde meşaleyle önden koşuyor. Duvara vuran ışığı takip et, nöbetçiye görünme.', 7);
    },
  },
  {
    x: 36, z: -29.6, r: 1.5,
    metin: () => (durum.secim !== 'kurtar' || kapilar.oda.kilitsizMi() ? null : !SIFRELI_KAPI ? 'Gardiyan odasının kapısını kır' : sifreDuyuldu ? 'Şifreli kilidi çevir' : null),
    async yap() {
      const sonuc = await miniOyun(SIFRELI_KAPI ? sifre : kapiKirma, kapilar.oda.grup);
      if (sonuc === 'basarisiz') return kaybet(SIFRELI_KAPI ? 'Kilidin sesini duyan gardiyanlar seni yakaladı.' : 'Gürültüyü duyan gardiyanlar seni yakaladı.');
      if (sonuc !== 'basarili') return;
      odaKirildi = true;
      kapilar.oda.ayarla(true);
      sesCal('kapi');
      arayuz.konus(KONUSMA.kapiKirildi);
    },
  },
  {
    x: 36, z: -33.5, r: 1.8,
    metin: () => (!durum.kardesYaninda && kapilar.oda.kilitsizMi() ? 'Kız kardeşini kurtar' : null),
    yap() {
      durum.kardesYaninda = true;
      takip.sifirla();
      gorevKaydet('oda');
      isigiAyarla();
      arayuz.konus(KONUSMA.efsane, (i) => { if (i === 1) parilti.ayarla(true, true); });
    },
  },
  {
    x: 116.6, z: -11, r: 1.6,
    metin: () => (!durum.kardesYaninda || kapilar.gecit.acikMi() ? null : 'Gizli geçidi 2. anahtarla aç'),
    async yap() {
      const oyun = miniOyun(final, kapilar.gecit.grup), bu = oturum;
      setTimeout(() => { if (bu === oturum && kip === 'mini') arayuz.konus(KONUSMA.baskin); }, 1200); // gardiyanlar sarnıca girerken
      const sonuc = await oyun;
      if (sonuc === 'basarisiz') return kaybet('Gardiyanlar geçide ulaşmadan seni yakaladı.');
      if (sonuc !== 'basarili') return;
      sonSahneyiBaslat();
    },
  },
  {
    ...KAPAK_YERI, r: 1.4,
    metin: () => (IKINCI_SIFRE && durum.secim === 'kac' && gedik.acik ? ODA_METNI.ipucu : null),
    async yap() {
      const sonuc = await miniOyun(harcKilidi, sutOdasi.kapak);
      if (sonuc === 'vazgec') fareyiKilitle();
      if (sonuc === 'basarili') kapaktanCik();
    },
  },
  // Kilidi açılmış kapılar açılıp kapatılır
  ...[kapilar.hucre, kapilar.zindan, kapilar.oda].map((kapi) => ({
    x: kapi.x, z: kapi.z, r: 1.5,
    metin() {
      if (!kapi.hazirMi()) return null;
      if (!kapi.acikMi()) return 'Kapıyı aç';
      return Math.abs(kapininNeresinde(kapi, oyuncu)) < 0.5 ? null : 'Kapıyı kapat'; // eşikteyken üstüne kapanmaz
    },
    yap() {
      if (kapi.acikMi() && durum.kardesYaninda && kapininNeresinde(kapi, kardes) * Math.sign(kapininNeresinde(kapi, oyuncu)) < 0.5) {
        return arayuz.acilIleti('Önce kız kardeşin geçsin.', 2, 'Önce kız kardeşin geçsin.');
      }
      kapi.cevir();
      sesCal('kapi');
    },
  })),
];

// Kapı düzlemine uzaklık; işareti hangi yanda olduğunu söyler
function kapininNeresinde(kapi, { position: p }) {
  return kapi.dikey ? p.x - kapi.x : p.z - kapi.z;
}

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
  kameraDonusu = null;
  arayuz.ustuGoster(false);
  sesCal('kapi');
  arayuz.ileti('Kapı açıldı! Gardiyanlar yetişmek üzere.', 2.3);
  sonSahne = {
    t: 0,
    veda: new Veda({
      oyuncu, kardes, kamera, gardiyanlar: finalGardiyanlari, kapi: kapilar.gecit.grup, isik: isikYolu.isik,
      gotur: yuruterekGotur, konus: arayuz.konus, karart: arayuz.karart, kapiSesi: () => sesCal('kapi'),
    }),
  };
}

function sonSahneyiIlerlet(dt) {
  sonSahne.t += dt;
  if (!sonSahne.veda) return gediktenKac(dt);
  if (!sonSahne.veda.ilerle(dt)) return;
  kip = 'video';
  document.exitPointerLock?.();
  sesleriDurdur();
  araOynat('feda').then(() => {
    bitisEkrani('son-feda', SON.feda.baslik, [...SON.feda.yazilar, kalanYazisi()], SON.feda.ust);
  });
}

function kalanYazisi() {
  const sn = Math.ceil(durum.kalanSure);
  return `Kalan süre: ${Math.floor(sn / 60)}:${String(sn % 60).padStart(2, '0')}`;
}

// Kapağın merdiveni surun dibine, gediğin altına çıkar; oradan "Kaç" sonu oynar.
function kapaktanCik() {
  kip = 'son';
  sonSahne = { t: 0 };
  kameraDonusu = null;
  oyuncu.position.set((GEDIK.x0 + GEDIK.x1) / 2, disariY(-4.6), -4.6);
  oyuncu.rotation.set(0, 0, 0);
  takipKamerasi.sifirla(0);
  arayuz.konus(KONUSMA.kacis);
}

// "Kaç" sonu: gedikten dışarı, moloz yokuşundan aşağı
function gediktenKac(dt) {
  gedik.ilerle(dt); // moloz ve toz yerine otursun
  yuruterekGotur(oyuncu, (GEDIK.x0 + GEDIK.x1) / 2, -0.8, 2.6, dt);
  oyuncu.position.y = disariY(oyuncu.position.z);
  if (sonSahne.t < 2.6) return;
  bitisEkrani('son-kacis', SON.kacis.baslik, [IKINCI_SIFRE ? ODA_METNI.son : SON.kacis.yazilar[0], ...SON.kacis.yazilar.slice(1), kalanYazisi()], SON.kacis.ust);
}

function yuruterekGotur(n, x, z, hiz, dt) {
  const dx = x - n.position.x, dz = z - n.position.z;
  const u = Math.hypot(dx, dz);
  if (u < 0.05) return;
  const adim = Math.min(u, hiz * dt);
  n.position.x += (dx / u) * adim;
  n.position.z += (dz / u) * adim;
  n.position.y = zeminY(n.position.x, n.position.z);
  aciyaDon(n, Math.atan2(dx, dz), 12, dt);
}

// ---------- Girdi ----------
const tuslar = new Set();
addEventListener('keydown', (olay) => {
  if (kip === 'mini' && olay.key === 'Escape') escBasildi = true;
  if (kip !== 'oyna') return;
  if (olay.code.startsWith('Arrow') || olay.code === 'Space') olay.preventDefault();
  tuslar.add(olay.code);
  if (olay.repeat) return;
  if (olay.code === 'KeyE') yakinEtkilesim()?.yap();
  // Eğilme Ctrl'de değil: Ctrl+W tarayıcıda sekmeyi kapatır
  if (olay.code === 'KeyC') egik = !egik;
  if (olay.code === 'Space') {
    if (egik) egik = false; // önce ayağa kalkar
    else if (ziplamaY === 0) ziplamaHizi = ZIPLAMA_HIZI;
  }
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
  takipKamerasi.cevir(olay.movementX * 0.0028, olay.movementY * 0.0018);
});

// ---------- Güncelleme ----------
const hizVektoru = new THREE.Vector3(), istenenHiz = new THREE.Vector3();
const adimDenemesi = new THREE.Vector3();
function yuru(dt) {
  if (dt <= 0) return;
  if (tuslar.has('ArrowLeft')) takipKamerasi.yon += 2 * dt;
  if (tuslar.has('ArrowRight')) takipKamerasi.yon -= 2 * dt;
  const ileri = tuslar.has('KeyW') - tuslar.has('KeyS');
  const sag = tuslar.has('KeyD') - tuslar.has('KeyA');
  const s = Math.sin(takipKamerasi.yon), c = Math.cos(takipKamerasi.yon);
  istenenHiz.set(s * ileri - c * sag, 0, c * ileri + s * sag);
  let ustHiz = KOSMA_HIZI;
  if (ileri || sag) {
    const hiz = egik ? EGILME_HIZI : tuslar.has('ShiftLeft') || tuslar.has('ShiftRight') ? YURUME_HIZI : KOSMA_HIZI;
    istenenHiz.setLength(hiz);
    // Duvarın izin verdiği yönü kapı hizalamasından önce bul.
    adimDenemesi.copy(oyuncu.position).addScaledVector(istenenHiz, dt);
    const { x, z } = adimDenemesi;
    carpistir(adimDenemesi, gecitUzakligi(adimDenemesi) < 1.1 ? 0.24 : 0.35);
    const duvar = Math.hypot(adimDenemesi.x - x, adimDenemesi.z - z) > 1e-7;
    adimDenemesi.sub(oyuncu.position);
    const oran = duvar ? adimDenemesi.length() / (hiz * dt) : 0;
    const karisim = THREE.MathUtils.smoothstep(oran, 0.25, 0.6);
    const yon = karisim > 0 ? adimDenemesi.setLength(hiz).lerp(istenenHiz, 1 - karisim) : istenenHiz;
    const aci = Math.atan2(yon.x, yon.z) - oyuncu.rotation.y;
    const fark = Math.atan2(Math.sin(aci), Math.cos(aci));
    const sinir = 10.5 * dt;
    oyuncu.rotation.y += THREE.MathUtils.clamp(fark * (1 - Math.exp(-24 * dt)), -sinir, sinir);

    if (duvar) {
      hizVektoru.lerp(istenenHiz, 1 - Math.exp(-11 * dt));
    } else {
      // Keskin dönüşte hız kes, gövdenin baktığı yöne ilerle.
      const hedef = hiz * (1 - 0.85 * THREE.MathUtils.smoothstep(Math.abs(fark), Math.PI / 3, 5 * Math.PI / 6));
      const oncekiHiz = hizVektoru.length();
      const v = THREE.MathUtils.lerp(oncekiHiz, hedef, 1 - Math.exp(-(hedef < oncekiHiz ? 22 : 11) * dt));
      hizVektoru.set(Math.sin(oyuncu.rotation.y) * v, 0, Math.cos(oyuncu.rotation.y) * v);
    }
  } else {
    // Durmaya yaklaştıkça fren hafifler, yol ortalama hızdan hesaplanır.
    const v = hizVektoru.length();
    if (!v) return;
    ustHiz = Math.max(0, Math.sqrt(v) - 7.5 * dt) ** 2;
    hizVektoru.setLength((v + ustHiz) / 2);
  }
  const { x, z } = oyuncu.position;
  oyuncu.position.addScaledVector(hizVektoru, dt);
  gecideHizala(oyuncu.position, hizVektoru.x * dt, hizVektoru.z * dt);
  carpistir(oyuncu.position, gecitUzakligi(oyuncu.position) < 1.1 ? 0.24 : 0.35);
  hizVektoru.set((oyuncu.position.x - x) / dt, 0, (oyuncu.position.z - z) / dt).clampLength(0, ustHiz); // duvarda hız kesilir
}

// Eğilme ve zıplama. Oyun havadayken durursa (seçim, manzara, yakalanma) karakter yine yere iner.
function durusuIlerlet(dt) {
  egilme += (egik - egilme) * (1 - Math.exp(-12 * dt));
  takipKamerasi.alcal = 0.45 * egilme;
  for (const n of [sonNobetci, ...nobetciler]) n.menziliAyarla(1 - (1 - EGILME_MENZILI) * egilme);
  if (ziplamaHizi || ziplamaY) {
    ziplamaY += ziplamaHizi * dt;
    ziplamaHizi -= YERCEKIMI * dt;
    if (ziplamaY <= 0) ziplamaY = ziplamaHizi = 0;
    if (gecitUzakligi(oyuncu.position) < 0.9) ziplamaY = Math.min(ziplamaY, 0.3); // başı kapı üstüne girmesin
  }
  oyuncu.position.y = zeminY(oyuncu.position.x, oyuncu.position.z) + ziplamaY;
}

// 2. anahtar alınana kadar hücresinin kapısından karşı duvara titrek ışık vurur
function anahtarIsigi(t) {
  if (oyuncu.position.x > 22 || kip === 'son') return;
  isikYolu.isik.position.set(18.7, -0.1, -12.1);
  isikYolu.isik.intensity = durum.anahtar2 || mini || !gecildi('koridor') ? 0 : 13 * (1 + 0.12 * Math.sin(t * 9) + 0.1 * Math.sin(t * 3.1));
}

function aciyaDon(n, aci, hiz, dt) {
  const fark = aci - n.rotation.y;
  n.rotation.y += Math.atan2(Math.sin(fark), Math.cos(fark)) * (1 - Math.exp(-hiz * dt));
}

function bolgeleriDenetle() {
  const { x, z } = oyuncu.position;
  if (durum.sonGorev === 'koridor' && !sonNobetci.bitti && !sonNobetci.etkin && nobetciBekleme === null) {
    nobetciBekleme = 4;
    arayuz.ileti('Ayak sesleri! Son nöbetçi geliyor. Hücrende ya da yan hücrelerde saklan, ona görünme.', 6);
    sesCal('ayak-sesi');
  }
  if (gecildi('avlu')) {
    if (!durum.secim && (Math.hypot(x - SECIM_YERI.x, z - SECIM_YERI.z) < SECIM_YERI.r || Math.hypot(x - 36, z + 29.5) < 3 || (x > 46.5 && x < 50 && z > -13.5))) return secimiSor();
    if (durum.secim === 'kurtar' && !durum.kardesYaninda && x > 48.6 && x < 50 && z > -12 && z < -9) arayuz.ileti('Kız kardeşini bırakıp gidemezsin.', 2, 'Kız kardeşini bırakıp gidemezsin.');
    if (SIFRELI_KAPI && durum.secim === 'kurtar' && !kapilar.oda.kilitsizMi()) {
      const u = Math.hypot(x - 36, z + 30);
      if (sifreSoylendi && !arayuz.konusanVar()) { // söz sürerken yeniden başlamaz
        if (u < sifreYakin) sifreYakin = sifreUzak = u;
        sifreUzak = Math.max(sifreUzak, u);
        if (sifreUzak - sifreYakin > CEKILME && sifreUzak - u > YAKLASMA) sifreSoylendi = false; // birkaç adım çekilip yaklaşan yeniden duyar
      }
      if (!sifreSoylendi && gecitte(oyuncu.position) && z < -26) {
        sifreSoylendi = true;
        sifreYakin = sifreUzak = u;
        arayuz.konus([KONUSMA.sifre[durum.sifre]], null, () => { sifreDuyuldu = true; });
      }
    }
    if (durum.secim === 'kac' && !gedik.basladi && x > 97.2 && x < 102) {
      gedik.baslat();
      taslar.sifirla(); // havadaki taş ve işareti donup kalmasın
      arayuz.ileti('Dikkat! Mancınık taşı geliyor!', 3);
    }
    if (gedik.acik && z > -7.4 && x > 98 && x < 102.5) { kip = 'son'; sonSahne = { t: 0 }; tuslar.clear(); arayuz.ileti(''); arayuz.konus(KONUSMA.kacis); dikDur(); return; }
    if (x > 74.6 && x < 76) surYarisi = true;
    else if (x < 50) surYarisi = false; // avluya döndü
    if (x > 102.6 && durum.sonGorev !== 'sarnic') {
      gorevKaydet('sarnic');
      arayuz.ileti('Su sarnıcı. Parıltı karşı duvardaki kapıda bitiyor.');
    } else if (x > 50.6 && x < 101 && !gecildi('surlar')) {
      gorevKaydet('surlar');
      isigiAyarla();
      if (!manzaraGorundu) { manzaraGorundu = true; manzaraZamani = 0; kip = 'manzara'; tuslar.clear(); arayuz.ipucu(null); }
      arayuz.acilIleti('İki nöbetçi var. Kırmızı görüş alanlarına girme, arkalarından dolan. Yerde işaret görünce kaç, oraya taş düşecek!', 8);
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
      if (!durum.anahtar2) return 'Köşeyi dön, ışık sızan hücrede anahtarı bul';
      if (!anahtarDenendi) return '2. anahtarı zindan kapısında dene';
      return durum.anahtar3 ? 'Zindan kapısını çilingir setiyle aç' : 'Kapının yanındaki masaya bak';
    case 'avlu':
      if (!durum.secim) return 'Işığı takip et';
      if (durum.secim === 'kac') return 'Işığı takip et, surlara çık';
      return kapilar.oda.kilitsizMi() ? 'Kız kardeşini kurtar' : !SIFRELI_KAPI ? 'Gardiyan odasının kapısını kır'
        : sifreDuyuldu ? 'Kilidi kız kardeşinin söylediği sırayla çevir' : sifreSoylendi ? 'Kız kardeşini dinle' : 'Gardiyan odasının kapısına git';
    case 'oda': return parilti.grup.visible ? 'Parlayan duvarı takip et' : 'Kız kardeşini dinle';
    case 'surlar':
      if (durum.secim === 'kurtar') return 'Parlayan duvarı takip et, nöbetçilere görünme';
      return gedik.acik ? (IKINCI_SIFRE ? ODA_METNI.gorev : 'Gedikten kaç!') : 'Nöbetçilere görünmeden surlar boyunca ilerle';
    default: return 'Gizli geçidi aç';
  }
}

function adim(dt) {
  if (kip === 'darbe') return demireCarp(dt);
  if (kip === 'oyna' || kip === 'mini') {
    durum.kalanSure = Math.max(0, durum.kalanSure - dt);
    if (durum.kalanSure === 0) {
      return bitisEkrani('kaybetme', 'Süre bitti', ['Kale düştü, sen hâlâ içerideydin.', 'Bir kez daha dene.']);
    }
  }
  for (const k of Object.values(kapilar)) k.ilerle(dt);
  if (kip === 'son') return sonSahneyiIlerlet(dt);
  if (kip === 'manzara' || kip === 'secim' || kip === 'karanlik') durusuIlerlet(dt);
  if (kip === 'manzara') { // nöbetçi, taş ve süre durur
    manzaraZamani += dt;
    if (manzaraZamani >= MANZARA_SURESI) { kip = 'oyna'; }
    return;
  }
  if (kip !== 'oyna') return;
  yuru(dt);
  durusuIlerlet(dt);
  if (durum.kardesYaninda) takip.ilerle(dt);
  bolgeleriDenetle();
  if (kip !== 'oyna') return;
  if (gedik.ilerle(dt)) {
    sesCal('mancinik');
    sutOdasi.tikaniklik(true, isikYolu.isik);
    arayuz.ileti(IKINCI_SIFRE ? ODA_METNI.gedik : 'Taş duvarı yıktı! Gedikten çık!', IKINCI_SIFRE ? 7 : 5);
  }
  if (gedik.basladi) return; // nöbetçiler ve taşlar artık karışmaz, çıkış açık
  if (nobetciBekleme !== null && !sonNobetci.etkin) {
    nobetciBekleme -= dt;
    if (nobetciBekleme <= 0) { sonNobetci.sifirla(true); nobetciBekleme = null; arayuz.konus(KONUSMA.sonNobetci); }
  }
  sonNobetci.ilerle(dt);
  if (sonNobetci.etkin) {
    kapilar.zindan.ayarla(sonNobetci.konum.z < -15.5, true); // geçerken açılır, arkasından kilitlenir
    if (sonNobetci.bitti) {
      sonNobetci.etkinlestir(false);
      kapilar.zindan.ayarla(false);
      arayuz.ileti('Son nöbetçi savaşa gitti, zindan kapısını kilitledi. Köşeyi dön, ışık sızan yan hücrede anahtar ara.', 8);
    }
  }
  for (const n of nobetciler) n.ilerle(dt, n.konum.distanceTo(oyuncu.position) < 50);
  if (taslar.ilerle(dt, oyuncu.position)) return kaybet('Mancınık taşı isabet etti.');
  if ([sonNobetci, ...nobetciler].some((n) => n.yakaladiMi(oyuncu.position, dt, 1.3 - 0.6 * egilme))) {
    kaybet('Yakalandın.');
    arayuz.konus(KONUSMA.yakalandi);
  } else if (nobetciler.some((n) => n.suphelendi())) arayuz.araSoz(KONUSMA.suphe);
}

const kameraBakisi = new THREE.Vector3();
function kamerayiYerlestir(dt = 1) {
  takipKamerasi.yerlestir(dt, kameraBakisi);
  if (kip === 'darbe') {
    const k = Math.min(1, (1.46 - darbeT) / 0.56);
    const t = darbeT - 0.57;
    const titreme = t < 0 ? 0 : 0.055 * Math.sin(73 * t) * Math.exp(-10 * t);
    kamera.position.lerp(new THREE.Vector3(0.22, 1.48 + titreme, 1.55), k);
    kameraBakisi.lerp(new THREE.Vector3(1.3, 1.15, -0.48), k);
  }
  if (kip === 'manzara') {
    // Yumuşak git, bekle, dön
    const p = Math.min(1, manzaraZamani / 0.5, (MANZARA_SURESI - manzaraZamani) / 0.4);
    const k = p * p * (3 - 2 * p);
    takipKamerasi.govdeyiAyarla();
    kamera.position.lerp(manzara.bakis.konum, k);
    kameraBakisi.lerp(manzara.bakis.hedef, k);
  }
  kamera.lookAt(kameraBakisi);
  if (kameraDonusu) {
    const d = kameraDonusu;
    d.t += dt / 0.6;
    const p = Math.min(1, d.t), k = p * p * (3 - 2 * p);
    kamera.position.lerpVectors(d.konum, kamera.position, k);
    kamera.quaternion.slerpQuaternions(d.yon, kamera.quaternion.clone(), k);
    kamera.fov = d.fov + (GORUS_ACISI - d.fov) * k;
    if (p === 1) kameraDonusu = null;
    kamera.updateProjectionMatrix();
  }
}

let onceki = performance.now();
cizici.setAnimationLoop((simdi) => {
  if (girisOynuyor()) { onceki = simdi; return; }
  // Sekme arkadayken oyun durur; yavaş bilgisayarda küçük adımlara bölünür.
  const dt = Math.min((simdi - onceki) / 1000, 0.25);
  let kalan = dt;
  onceki = simdi;
  durusOyuncu.geriAl();
  durusKardes.geriAl();
  canlandir(dt);
  while (kalan > 0) { adim(Math.min(kalan, 0.05)); kalan -= 0.05; }
  durusOyuncu.uygula(egilme, Math.min(1, ziplamaY / 0.3));
  if (durum.kardesYaninda) durusKardes.uygula(egilme);
  if (kip === 'oyna') {
    const e = yakinEtkilesim();
    arayuz.ipucu(e ? `E · ${ipucuMetni(e.metin(), 'Etkileşim')}` : document.pointerLockElement ? null : 'Fareyle bakmak için ekrana tıkla');
  }
  if (kip !== 'ekran') arayuz.ustuYaz(durum, gorevMetni());
  isikYolu.guncelle(dt, oyuncu.position, !!mini);
  anahtarIsigi(simdi / 1000);
  parilti.guncelle(dt);
  avlu.guncelle(dt, oyuncu.position.x);
  havayiAyarla(dt);
  alarm.guncelle(dt, kip, oyuncu.position);
  // Mini oyun sürerken kamera onundur
  if (mini) miniKare(Math.min(dt, 0.1));
  else if (kip === 'son' && sonSahne.veda) sonSahne.veda.kameraKur();
  else if (kip !== 'ekran' || !sonSahne?.veda) kamerayiYerlestir(dt);
  uyari.guncelle(kip === 'oyna' && !gedik.basladi, oyuncu.position, takipKamerasi.yon, kamera, taslar.havuz);
  cizici.render(sahne, kamera);
});

dunyayiDurumaGoreKur();
const baslangicEkrani = () => arayuz.ekranAc('baslangic', 'Harput Kalesi\'nden Kaçış', [
  '1122. Kız kardeşinle birlikte esir düştün. Gözünü Harput Kalesi\'nin zindanında açtın.',
  'Kale kuşatma altında. Nöbetçiler surlara koşuyor, vaktin az.',
  '<b>WASD</b> koş · <b>Shift</b> yavaş yürü · <b>C</b> eğil · <b>Boşluk</b> zıpla · <b>Fare</b> ya da <b>ok tuşları</b> bak · <b>E</b> etkileşim, kapı aç/kapat',
], [
  { yazi: 'Kolay', aciklama: 'Ne yapacağın ekranda yazar. 10 dakika.', deger: false },
  { yazi: 'Zor', aciklama: 'İpucu yok, yolunu kendin bul. 8 dakika.', deger: true },
], (zor) => { durum.zor = zor; girisOynat().then(() => araOynat('bogusma')).then(yeniOyun); });
baslangicEkrani();

// Deneme için: geliştirme sunucusunda ya da adresin sonunda #deneme varken
if (import.meta.env.DEV || location.hash === '#deneme') window.oyun = { durum, oyuncu, kardes, nobetciler, sonNobetci, kip: () => kip, yon: () => takipKamerasi.yon, takipKamerasi, taslar, cizim: () => cizici.info.render, kamera, sahne, gedik, sutOdasi, engeller, alarm, isikYolu, isigiAyarla, kapilar, manzara };
