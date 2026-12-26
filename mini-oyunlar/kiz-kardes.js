// Kız kardeşin yürüyüşü: oyuncuyu arkadan izler, surlar bitince öne geçip geçide kadar yol gösterir.
// Mini oyun değildir; oyun/main.js her adımda ilerle(dt) çağırır.
import { zeminY, carpistir, isin } from '../oyun/dunya.js';

// ---------- Ayarlar ----------
const MESAFE = 2;          // oyuncunun kaç metre arkasında durur
const EN_HIZLI = 5.6;      // geride kalınca (oyuncu 4 m/sn yürür)
const ONDE_HIZ = 5.2;      // yol gösterirken
const BEKLEME = 2.8;       // oyuncu bu kadar yaklaşınca sıradaki noktaya geçer
const CAGIRMA = 7;         // oyuncu bu kadar uzaktaysa seslenir
const CAGRI_ARASI = 9;     // iki seslenme arası (sn)
const ONE_GECME_X = 99;    // surların sonu, son nöbetçinin yolunun ötesi

// Surların sonundan geçide. Sütunlara ve havuza değmez; son nokta kapının yanıdır, önünü kapatmaz.
const YOL = [[101, -8.5], [103.6, -8.4], [107, -7.6], [111.5, -7.6], [114.6, -8.2], [115.3, -9.8], [115.3, -12]];

// oyun/metinler.js ile aynı biçim
const KIM = 'Kız kardeşin';
const SOZ = {
  oneGec: [{ kim: KIM, soz: 'Buradan sonrasını biliyorum abi, beni izle.', sn: 3.5 }],
  cagir: [{ kim: KIM, soz: 'Abi, bu taraftan!', sn: 2.2 }],
  geldik: [{ kim: KIM, soz: 'İşte geçit, abi!', sn: 2.8 }],
};

const uzaklik = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

// kardes, oyuncu: sahnedeki 3D nesneler. konus(sozler): isteğe bağlı, arayuz.konus.
export function kardesTakibi({ kardes, oyuncu, konus = () => {} }) {
  const k = kardes.position, o = oyuncu.position;
  let iz, onde, durak, cagriya, geldi;
  let sozSoylendi = false; // yakalanıp dönünce aynı söz tekrarlanmasın

  // Konumu oyun verir; duvarın içine denk geldiyse dışarı çıkarılır.
  function sifirla() {
    iz = [];
    onde = geldi = false;
    durak = 0;
    cagriya = CAGRI_ARASI;
    if (k.x < 50) sozSoylendi = false; // odadan yeniden kurtarıldı
    yereBas();
  }

  function yereBas() {
    carpistir(k);
    k.y = zeminY(k.x, k.z);
  }

  function don(aci, dt) {
    const fark = aci - kardes.rotation.y;
    kardes.rotation.y += Math.atan2(Math.sin(fark), Math.cos(fark)) * Math.min(1, 12 * dt);
  }
  const oyuncuyaDon = (dt) => don(Math.atan2(o.x - k.x, o.z - k.z), dt);

  // Noktaya doğru en çok "adim" kadar gider, kullandığı yolu döndürür.
  function git(x, z, adim, dt) {
    const u = uzaklik(x, z, k.x, k.z);
    if (u < 1e-4) return 0;
    const a = Math.min(u, adim);
    don(Math.atan2(x - k.x, z - k.z), dt);
    k.x += ((x - k.x) / u) * a;
    k.z += ((z - k.z) / u) * a;
    return a;
  }

  // Aradaki çizgi boş mu? Alçak korkuluk da engeldir.
  const arasiAcik = (x, z) => isin({ x: k.x, y: 0.2, z: k.z }, { x, y: 0.2, z }) === 1;

  // ---------- Arkadan izleme: oyuncunun bastığı yerlerden geçer, duvara takılmaz ----------
  function izle(dt) {
    const son = iz.at(-1) ?? { x: k.x, z: k.z };
    if (uzaklik(o.x, o.z, son.x, son.z) > 0.3) iz.push({ x: o.x, z: o.z });

    const yakin = uzaklik(o.x, o.z, k.x, k.z);
    if (yakin <= MESAFE && arasiAcik(o.x, o.z)) { // oyuncu yanında ya da ona geri döndü
      iz = [];
      if (yakin < 0.8) yolVer(dt);
      oyuncuyaDon(dt);
      return;
    }

    let kalan = 0, x = k.x, z = k.z; // iz boyunca oyuncuya olan yol
    for (const n of [...iz, o]) { kalan += uzaklik(n.x, n.z, x, z); x = n.x; z = n.z; }
    let adim = Math.min(EN_HIZLI, Math.max(0, kalan - MESAFE) * 8) * dt;
    while (adim > 1e-4) {
      const n = iz[0] ?? o;
      adim -= git(n.x, n.z, adim, dt);
      if (uzaklik(n.x, n.z, k.x, k.z) > 1e-3 || !iz.length) break;
      iz.shift();
    }
    k.y = zeminY(k.x, k.z);
  }

  // Oyuncu üstüne yürürse yana çekilir.
  function yolVer(dt) {
    const s = Math.sin(oyuncu.rotation.y), c = Math.cos(oyuncu.rotation.y);
    const yan = (k.x - o.x) * c - (k.z - o.z) * s >= 0 ? 1 : -1;
    k.x += c * yan * 2.5 * dt;
    k.z -= s * yan * 2.5 * dt;
    yereBas();
  }

  // ---------- Öne geçip yol gösterme: her noktada oyuncuyu bekler ----------
  function yolGoster(dt) {
    cagriya += dt;
    const [x, z] = YOL[durak];
    if (uzaklik(x, z, k.x, k.z) > 0.15) {
      git(x, z, ONDE_HIZ * dt, dt);
      if (uzaklik(o.x, o.z, k.x, k.z) < 0.8) yolVer(dt); // yanından geçerken oyuncunun içine girmesin
      yereBas();
      return;
    }
    const yakin = uzaklik(o.x, o.z, k.x, k.z);
    if (durak < YOL.length - 1) {
      // Oyuncu geldiyse ya da öne geçtiyse beklemeden devam
      if (yakin < BEKLEME || o.x > k.x) { durak++; return; }
    } else if (!geldi && yakin < BEKLEME) {
      geldi = true;
      konus(SOZ.geldik);
    }
    oyuncuyaDon(dt);
    if (!geldi && yakin > CAGIRMA && cagriya > CAGRI_ARASI) {
      cagriya = 0;
      konus(SOZ.cagir);
    }
  }

  function ilerle(dt) {
    if (!onde && o.x > ONE_GECME_X && arasiAcik(...YOL[0])) {
      onde = true;
      iz = [];
      // Yakalanıp sarnıçtan başlandıysa geride kalan noktalara dönmez
      while (durak < YOL.length - 1 && YOL[durak][0] < k.x) durak++;
      if (!sozSoylendi) { sozSoylendi = true; konus(SOZ.oneGec); }
    }
    if (onde) yolGoster(dt);
    else izle(dt);
  }

  sifirla();
  return { sifirla, ilerle };
}
