// Başlangıç videosu: gorseller/giris.mp4, altyazısı gorseller/giris.vtt. İkisi de isteğe bağlıdır.
import { varlikYolu, ilkHazir } from './varliklar.js';
import { indir } from './indir.js';

const GEC_TUSLARI = ['Space', 'Enter', 'NumpadEnter', 'Escape'];
const BASLAMA_SURESI = 6000; // video bu kadar sürede başlamazsa oyuna geçilir (ms)
const TAKILMA_SURESI = 5000; // oynarken bu kadar ilerlemezse de
const YOL = varlikYolu('gorseller/giris.mp4');

// Altyazı koda gömülür: file:// altında tarayıcı <track> dosyasını okutmaz.
const vtt = Object.values(import.meta.glob('../gorseller/giris.vtt', { query: '?raw', import: 'default', eager: true }))[0] ?? '';
const saniye = (s) => s.split(':').reduce((t, p) => t * 60 + Number(p), 0);
const ALTYAZI = [...vtt.replace(/\r/g, '').matchAll(/^([\d:.]+) --> ([\d:.]+).*\n([\s\S]*?)(?:\n\n|\n*$(?![\s\S]))/gm)]
  .map(([, bas, son, metin]) => ({ bas: saniye(bas), son: saniye(son), metin: metin.trim() }));

let oynatildi = false;
let oynuyor = false;
export const girisOynuyor = () => oynuyor; // bu sürede oyun sahneyi boşuna çizmez, bilgisayar videoya kalır

// Başlangıç ekranı görünürken arkada iner; ekranı ve modelleri bekletmez. İnerse kesintisiz oynar,
// yetişmezse "Başla"da doğrudan adresinden oynatılır. file:// altında indirme yoktur, dosya zaten yanındadır.
let inmis = null;
const inis = new AbortController();
if (YOL && location.protocol.startsWith('http')) {
  ilkHazir.then(() => (oynatildi ? null : indir(YOL, inis.signal)))
    .then((veri) => { if (veri && !oynatildi) inmis = URL.createObjectURL(new Blob([veri], { type: 'video/mp4' })); })
    .catch(() => {});
}

// Bir kez oynatır; her durumda (bitti, geçildi, bozuk, takıldı) çözülür. Tıklamanın içinde çağrılmalı ki ses çıksın.
export function girisOynat() {
  if (!YOL || oynatildi) return Promise.resolve();
  oynatildi = oynuyor = true;
  if (!inmis) inis.abort(); // bağlantı oynayan videoya kalsın

  return oynat(inmis ?? YOL, ALTYAZI);
}

const replikler = {
  bogusma: [
    [0.14, 3.05, 'Mahkûm — Anahtarı al! Çabuk, tutamıyorum!'],
    [3.14, 5.85, 'Gardiyan — Bırak... seni öldürürüm!'],
  ],
  feda: [
    [0.35, 2.95, 'Kardeşine son bir söz verdi.'],
    [3.2, 5.65, 'Seni buradan çıkaracağım.'],
    [10.25, 11.95, 'Sözünü tuttu.'],
    [13.5, 16.5, 'O gece Harput’tan bir kişi kaçtı.'],
  ],
};

export function araOynat(ad) {
  const yol = varlikYolu('gorseller/' + ad + '.mp4');
  if (!yol || oynuyor) return Promise.resolve();
  oynuyor = true;
  return oynat(yol, replikler[ad].map(([bas, son, metin]) => ({ bas, son, metin })));
}

function oynat(kaynak, altyazi) {
  return new Promise((coz) => {
    const kat = document.createElement('div');
    kat.id = 'giris';
    const video = document.createElement('video');
    video.playsInline = true;
    video.preload = 'auto';
    const yazi = document.createElement('p');
    const gec = document.createElement('button');
    gec.type = 'button';
    gec.textContent = 'Geç (Boşluk)';
    kat.append(video, yazi, gec);

    const dinleyiciler = new AbortController();
    const { signal } = dinleyiciler;
    const acilis = performance.now();
    let bitti = false, sonYer = 0;
    let sayac = setTimeout(bitir, BASLAMA_SURESI);
    const bekleme = setTimeout(() => { if (!sonYer) yazi.textContent = 'Video yükleniyor…'; }, 1200);

    function bitir() {
      if (bitti) return;
      bitti = true;
      clearTimeout(sayac);
      clearTimeout(bekleme);
      dinleyiciler.abort();
      video.pause();
      kat.classList.add('karar'); // görüntü 0,5 sn'de kararır
      setTimeout(() => {
        oynuyor = false;
        coz();
        kat.classList.add('sonen');
        setTimeout(() => {
          video.removeAttribute('src');
          video.load();
          if (kaynak === inmis) URL.revokeObjectURL(kaynak);
          kat.remove();
        }, 600);
      }, 500);
    }

    video.addEventListener('timeupdate', () => {
      const t = video.currentTime;
      if (!t) return;
      const metin = altyazi.find((a) => t >= a.bas && t < a.son)?.metin ?? '';
      if (yazi.textContent !== metin) yazi.textContent = metin;
      if (t <= sonYer) return; // ilerlemedi: takılma sayacı sürsün
      sonYer = t;
      clearTimeout(sayac);
      sayac = setTimeout(bitir, TAKILMA_SURESI);
    }, { signal });
    video.addEventListener('ended', bitir, { signal });
    video.addEventListener('error', bitir, { signal });
    gec.addEventListener('click', bitir, { signal });

    // Geçme tuşları oyuna ulaşmaz. Oyunu başlatan Enter'ın tekrarı videoyu geçmez.
    addEventListener('keydown', (olay) => {
      if (!GEC_TUSLARI.includes(olay.code)) return;
      olay.preventDefault();
      olay.stopImmediatePropagation();
      if (!olay.repeat && performance.now() - acilis >= 300) bitir();
    }, { capture: true, signal });

    document.body.append(kat);
    video.src = kaynak;
    video.play().catch(() => {
      if (bitti) return;
      video.muted = true;
      video.play().catch(bitir);
    });
  });
}
