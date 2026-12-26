import { gorselYolu } from './varliklar.js';
import { ipucuMetni } from './durum.js';
import { soyle, sus, kalanSoz } from './konusma.js';

const kok = document.getElementById('arayuz');
kok.innerHTML = `
  <div id="ust" hidden>
    <div id="gorev"></div>
    <div id="sure"></div>
    <div id="cantada"></div>
  </div>
  <div id="acil"></div>
  <div id="ileti"></div>
  <div id="ipucu"></div>
  <div id="bolum"></div>
  <div id="mini" hidden></div>
  <div id="karartma"><p></p></div>
  <div id="ekran"></div>`;
const al = (id) => document.getElementById(id);
const yaz = (oge, metin) => { if (oge.textContent !== metin) oge.textContent = metin; };

export const miniKap = al('mini');
export const ustuGoster = (acik) => { al('ust').hidden = !acik; };
export const ipucu = (metin) => { yaz(al('ipucu'), metin ?? ''); };

export function ustuYaz(durum, gorev) {
  yaz(al('gorev'), ipucuMetni(gorev));
  const s = Math.ceil(durum.kalanSure);
  yaz(al('sure'), `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
  al('sure').classList.toggle('az', s <= 60);
  const c = [durum.anahtar1 && '1. anahtar', durum.anahtar2 && '2. anahtar', durum.anahtar3 && 'Çilingir seti'].filter(Boolean);
  yaz(al('cantada'), c.join(' · '));
}

let iletiSayaci;
let konusmalar = []; // sırada bekleyen sözler
let konusuluyor = false;
let iletiBitis = 0; // ekrandaki iletinin kapanacağı an
let bekleyenIleti = null; // konuşma sürerken gelen son ileti, konuşma bitince gösterilir

// Boş metin her şeyi (sıradaki konuşmalar dahil) siler.
// zorda: zor modda yerine görünecek metin; verilmezse zor modda hiçbir şey yazılmaz.
export function ileti(metin, saniye = 5, zorda = '') {
  if (!metin) {
    sus();
    clearTimeout(iletiSayaci);
    iletiBitis = 0;
    konusmalar = [];
    konusuluyor = false;
    bekleyenIleti = null;
    yaz(al('ileti'), '');
    clearTimeout(acilSayaci);
    yaz(al('acil'), '');
    return;
  }
  metin = ipucuMetni(metin, zorda);
  if (!metin) return;
  if (konusuluyor) { bekleyenIleti = [metin, saniye, metin]; return; }
  clearTimeout(iletiSayaci);
  yaz(al('ileti'), metin);
  iletiBitis = performance.now() + saniye * 1000;
  iletiSayaci = setTimeout(() => yaz(al('ileti'), ''), saniye * 1000);
}

// sozler: metinler.js'teki gibi [{ kim, soz, sn }]. basla(i): i. söz ekrana gelince,
// bitince: son söz kapanınca çağrılır (ileti('') ile kesilirse çağrılmaz).
export function konus(sozler, basla, bitince) {
  konusmalar.push(...sozler.map((s, i) => ({ ...s, basla: () => basla?.(i), bitince: i === sozler.length - 1 ? bitince : null })));
  if (konusuluyor) return;
  // Söz, ekrandaki iletiyi silmesin: kalan süresi konuşmadan sonra gösterilir.
  const kalan = (iletiBitis - performance.now()) / 1000;
  if (kalan > 0.5) bekleyenIleti = [al('ileti').textContent, Math.max(kalan, 2), al('ileti').textContent];
  iletiBitis = 0;
  sonrakiSoz();
}
// Yalnız o an kimse konuşmuyorsa söylenir.
export const konusanVar = () => konusuluyor;
export function araSoz(sozler) { if (!konusuluyor) konus(sozler); }
function sonrakiSoz() {
  clearTimeout(iletiSayaci);
  const s = konusmalar.shift();
  konusuluyor = !!s;
  if (!s) {
    sus();
    yaz(al('ileti'), '');
    if (bekleyenIleti) ileti(...bekleyenIleti);
    bekleyenIleti = null;
    return;
  }
  yaz(al('ileti'), `${s.kim}: “${s.soz}”`);
  soyle(s.soz, 0, s.siddet);
  iletiSayaci = setTimeout(sozuBitir, s.sn * 1000, false, s.bitince);
  s.basla();
}

// Ses yazıdan uzunsa yazı ses bitene kadar kalır (bir kez uzar ki takılan ses oyunu bekletmesin).
function sozuBitir(uzadi, bitince) {
  const kalan = uzadi ? 0 : kalanSoz();
  if (kalan) iletiSayaci = setTimeout(sozuBitir, kalan * 1000 + 250, true, bitince);
  else { sonrakiSoz(); bitince?.(); }
}

// Beklemeyen uyarı: konuşma sürüyorsa sözü kesmeden üstünde görünür.
let acilSayaci;
export function acilIleti(metin, saniye = 5, zorda = '') {
  if (!konusuluyor) return ileti(metin, saniye, zorda);
  metin = ipucuMetni(metin, zorda);
  if (!metin) return;
  clearTimeout(acilSayaci);
  yaz(al('acil'), metin);
  acilSayaci = setTimeout(() => yaz(al('acil'), ''), saniye * 1000);
}

let bolumSayaci;
export function bolumYaz(metin) {
  clearTimeout(bolumSayaci);
  yaz(al('bolum'), metin);
  al('bolum').classList.add('acik');
  bolumSayaci = setTimeout(() => al('bolum').classList.remove('acik'), 2500);
}

export function karart(metin) {
  al('karartma').classList.toggle('acik', metin !== null);
  if (metin !== null) yaz(al('karartma').firstElementChild, metin);
}

// Tam ekran sayfa: başlangıç, iki son, kaybetme. gorseller/<ad>.png varsa arkada görünür.
// dugme: yazı ya da [{ yazi, aciklama, deger }]; basılanın değeri tiklaninca'ya gider, ilki seçili gelir.
// ust: başlığın üstündeki küçük satır (isteğe bağlı)
export function ekranAc(ad, baslik, paragraflar, dugme, tiklaninca, ust = '') {
  const secenekler = Array.isArray(dugme) ? dugme : [{ yazi: dugme }];
  const ekran = al('ekran');
  const resim = gorselYolu(ad);
  ekran.style.backgroundImage = resim ? `linear-gradient(#0009, #000c), url("${resim}")` : '';
  ekran.innerHTML = `<div>${ust && `<p class="ust">${ust}</p>`}<h1>${baslik}</h1>${paragraflar.map((p) => `<p>${p}</p>`).join('')}<div class="secenekler">${secenekler.map((s) => `<div><button>${s.yazi}</button>${s.aciklama ? `<p class="kucuk">${s.aciklama}</p>` : ''}</div>`).join('')}</div></div>`;
  ekran.dataset.ad = ad;
  ekran.classList.add('acik');
  const dugmeler = [...ekran.querySelectorAll('button')];
  const tuslar = new AbortController();
  dugmeler[0].focus();
  // Oyunda zıplarken basılan Boşluk ya da basılı kalan Enter açılan ekranı hemen geçmesin
  const acilis = performance.now();
  addEventListener('keydown', (olay) => {
    const bosluk = olay.code === 'Space';
    if ((bosluk || olay.key === 'Enter') && (olay.repeat || (bosluk && performance.now() - acilis < 800))) olay.preventDefault();
    else oklaGez(olay, dugmeler);
  }, { signal: tuslar.signal });
  dugmeler.forEach((d, i) => d.addEventListener('click', () => {
    if (tuslar.signal.aborted) return;
    tuslar.abort();
    ekran.classList.remove('acik');
    ekran.innerHTML = '';
    tiklaninca(secenekler[i].deger);
  }));
}

// Ok tuşları, A ve D seçili düğmeyi değiştirir.
function oklaGez(olay, dugmeler) {
  const yon = { ArrowLeft: -1, ArrowUp: -1, KeyA: -1, ArrowRight: 1, ArrowDown: 1, KeyD: 1 }[olay.code];
  if (!yon || olay.repeat) return;
  olay.preventDefault();
  const simdi = dugmeler.indexOf(document.activeElement);
  dugmeler[simdi < 0 ? 0 : (simdi + yon + dugmeler.length) % dugmeler.length].focus();
}

// Oyunu durduran seçim ekranı. secenekler: [{ yazi, deger }]
export function secimAc(baslik, secenekler, secilince) {
  const ekran = al('ekran');
  ekran.style.backgroundImage = '';
  ekran.dataset.ad = 'secim';
  ekran.innerHTML = `<div><h1>${baslik}</h1>${secenekler.map((s, i) => `<button data-i="${i}">${s.yazi}</button>`).join('')}<p class="kucuk">Fareyle tıkla ya da ← → ile seçip Enter'a bas</p></div>`;
  ekran.classList.add('acik');
  const dugmeler = [...ekran.querySelectorAll('button')];
  const tuslar = new AbortController();
  dugmeler[0].focus();
  addEventListener('keydown', (olay) => {
    if (olay.code === 'Space') return olay.preventDefault(); // zıplama tuşu yanlışlıkla seçim yapmasın
    oklaGez(olay, dugmeler);
  }, { signal: tuslar.signal });
  dugmeler.forEach((d) => d.addEventListener('click', () => {
    if (tuslar.signal.aborted) return;
    tuslar.abort();
    ekran.classList.remove('acik');
    ekran.innerHTML = '';
    secilince(secenekler[d.dataset.i].deger);
  }));
}
