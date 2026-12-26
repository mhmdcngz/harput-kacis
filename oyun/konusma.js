// Konuşmaların sesi: sesler/konusma/<ad>.mp3. Dosya yoksa ya da çalmazsa oyun yalnız yazıyla sürer.
import { varlikYolu, sesAl } from './varliklar.js';

// Söz metni -> dosya adı. Metin değişirse ses çalmaz, yazı görünür.
const DOSYA = {
  'Abi! Geleceğini biliyordum.': 'kardes-geldin',
  'Abi, bu kale yapılırken su yokmuş, harcına süt katmışlar. Derler ki gizli geçide giden duvar geceleri parlarmış.': 'kardes-efsane',
  'Bak... parlıyor!': 'kardes-parliyor',
  'Buradan sonrasını biliyorum abi, beni izle.': 'kardes-beni-izle',
  'Abi, bu taraftan!': 'kardes-bu-taraftan',
  'İşte geçit, abi!': 'kardes-iste-gecit',
  'Abi, sen de gel!': 'kardes-sen-de-gel',
  'Arkana bakma. Koş.': 'abi-kos',
  'Bu ne?': 'gardiyan-bu-ne',
  'Anahtarı al! Çabuk, tutamıyorum!': 'mahkum-anahtari-al',
  'Bırak... seni öldürürüm!': 'gardiyan-birak',
  'Oradalar! Durdurun!': 'gardiyan-oradalar',
  'Surlara! Herkes surlara!': 'nobetci-surlara',
  'Kim var orada?': 'nobetci-kim-var',
  'Yakaladım seni!': 'nobetci-yakaladim',
  'Buranın anahtarı değil bu.': 'abi-uymadi',
  'Kardeşim... o da burada.': 'abi-kardesim',
  'Affet beni.': 'abi-affet',
  'Abi! Kapıyı her açtıklarında saydım: iki sağa, bir sola, üç sağa.': 'sifre-0',
  'Abi! Kapıyı her açtıklarında saydım: bir sola, üç sağa, iki sola.': 'sifre-1',
  'Abi! Kapıyı her açtıklarında saydım: üç sağa, iki sola, bir sağa.': 'sifre-2',
};
const KISIK = 0.35; // konuşma sürerken müzik, kendi düzeyinin bu kadarına iner

const sesler = {};
function sesBul(soz) {
  const yol = DOSYA[soz] && varlikYolu(`sesler/konusma/${DOSYA[soz]}.mp3`);
  if (!yol) return null;
  if (!sesler[soz]) {
    const ses = (sesler[soz] = new Audio(yol));
    ses.preload = 'auto';
    ses.addEventListener('ended', () => { if (calan === ses) sus(); });
  }
  return sesler[soz];
}
// Küçük dosyalar sayfa açıldıktan sonra indirilir ki söz gecikmeden başlasın.
addEventListener('load', () => Object.keys(DOSYA).forEach(sesBul));

let calan = null, baslama;

// Öncekini keser, sözü çalar. Sesi yoksa false döner. gecikme: sn
export function soyle(soz, gecikme = 0, siddet = 1) {
  sus();
  const ses = sesBul(soz);
  if (!ses || ses.error) return false;
  calan = ses;
  ses.volume = siddet;
  muzigiAyarla(KISIK);
  baslama = setTimeout(() => {
    ses.currentTime = 0;
    ses.play().catch(() => { if (calan === ses) sus(); });
  }, gecikme * 1000);
  return true;
}

export function sus() {
  clearTimeout(baslama);
  if (!calan) return;
  calan.pause();
  calan = null;
  muzigiAyarla(1);
}

// Süren sözün bitmesine kalan süre (sn). İnternet yavaşsa ve ses hâlâ başlamadıysa beklenmez.
export function kalanSoz() {
  if (!calan || calan.paused || !calan.currentTime) return 0;
  return Math.max(0, calan.duration - calan.currentTime) || 0;
}

// ---------- Müziği kısma ----------
let asil = null, gecis; // asil: müziğin kısılmadan önceki düzeyi
function muzigiAyarla(oran) {
  const muzik = sesAl('muzik');
  if (!muzik) return;
  asil ??= muzik.volume;
  clearInterval(gecis);
  gecis = setInterval(() => {
    const fark = asil * oran - muzik.volume;
    if (Math.abs(fark) > 0.02) { muzik.volume += Math.sign(fark) * 0.02; return; }
    muzik.volume = asil * oran;
    clearInterval(gecis);
    if (oran === 1) asil = null;
  }, 40);
}
