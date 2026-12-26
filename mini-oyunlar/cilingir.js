/*
 * Çilingir mini oyunu (zindan çıkış kapısı). Arayüz README'deki gibi:
 * baslat({ kap, durum, iptal }) -> 'basarili' | 'basarisiz'
 * Dosya gerektirmez: kapı, kilit ve sesler burada üretilir.
 */
import { ipucuMetni } from '../oyun/durum.js';
const AYAR = {
  hak: 3,          // maymuncuk sayısı (oyun-fikri.md)
  tolerans: 7,     // doğru açının iki yanındaki pay (derece). Büyürse kolaylaşır
  dayanma: 1.2,    // maymuncuk zorlanınca kaç saniye dayanır
  aci: null,       // doğru açı (-75..75). null: her açılışta rastgele
  ses: true,
};

const G = 1280, Y = 720;            // tasarım ölçüsü
const MX = 640, MY = 348;           // kilidin ortası
const PLAKA = 196, GOBEK = 84;      // yarıçaplar
const SINIR = 75;                   // telin en fazla açısı
const PERVAZ = MX - 318;             // taş pervazın bittiği, kapının başladığı yer
const TAM_DONUS = 70;               // kilit açılınca göbeğin döndüğü açı
const TEL = 215;                    // telin boyu
const RAD = Math.PI / 180;
const sinirla = (v, a, b) => Math.min(b, Math.max(a, v));

const ICERIK = `<style>
.cilingir{position:absolute;inset:0;overflow:hidden;user-select:none;opacity:0;transition:opacity .25s;
color:#f2e8d5;font-size:clamp(16px,1.6vw,26px);text-shadow:0 1px 4px #000}
.cilingir.acik{opacity:1}
.cilingir canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.cilingir .sure{position:absolute;top:18px;left:50%;transform:translateX(-50%);font-size:1.7em;font-weight:700;font-variant-numeric:tabular-nums}
.cilingir .sure.az{color:#ff6a4d}
.cilingir .mesaj{position:absolute;top:calc(18px + 2.25em);left:0;right:0;padding:0 24px;text-align:center}
.cilingir .alt{position:absolute;bottom:3.4vh;left:0;right:0;display:flex;flex-direction:column;align-items:center;gap:1vh}
.cilingir .hak{display:flex;align-items:center;gap:.5em;padding:.1em .7em;background:#000a;border-radius:6px;font-size:1.25em;font-variant-numeric:tabular-nums}
.cilingir .hak svg{width:1.5em;height:1em}
.cilingir .tuslar{display:flex;flex-wrap:wrap;justify-content:center;gap:.2em 1.7em;padding:.4em 1em;background:#000a;border-radius:6px}
.cilingir .tuslar span{white-space:nowrap}
.cilingir .tuslar b{color:#f2c66d;font-weight:600;margin-right:.35em}
</style>
<canvas></canvas>
<div class="sure"></div>
<div class="mesaj" role="status"></div>
<div class="alt">
<div class="hak"><span class="sayi"></span><svg viewBox="0 0 30 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M2 17 22 7q4-2 6-5"/><path d="M2 17l7-1"/></svg></div>
<div class="tuslar"><span><b>[Fare]</b>Teli çevir</span><span><b>[A]</b>Basılı tut, kilidi çevir</span><span><b>[Esc]</b>Vazgeç</span></div>
</div>`;

/* ---------- Ses ---------- */
function sesKur(acik) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!acik || !AC) return { cal() {}, kapat() {} };
  const ctx = new AC();
  ctx.resume().catch(() => {});
  const gurultu = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
  const v = gurultu.getChannelData(0);
  for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1;

  const zarf = (guc, sure, gecikme) => {
    const g = ctx.createGain(), t = ctx.currentTime + gecikme;
    g.gain.setValueAtTime(guc, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    g.connect(ctx.destination);
    return [g, t];
  };
  const hisir = (frekans, q, guc, sure, gecikme = 0) => {
    const [g, t] = zarf(guc, sure, gecikme);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    s.buffer = gurultu; f.type = 'bandpass'; f.frequency.value = frekans; f.Q.value = q;
    s.connect(f).connect(g); s.start(t, Math.random() * 0.2, sure);
  };
  const ton = (frekans, tur, guc, sure, gecikme = 0) => {
    const [g, t] = zarf(guc, sure, gecikme);
    const o = ctx.createOscillator();
    o.type = tur; o.frequency.setValueAtTime(frekans, t);
    o.frequency.exponentialRampToValueAtTime(frekans * 0.6, t + sure);
    o.connect(g); o.start(t); o.stop(t + sure);
  };
  const sesler = {
    tik: () => hisir(3800, 6, 0.10, 0.03),
    don: () => hisir(1300, 4, 0.28, 0.05),
    zorla: () => { hisir(2300, 9, 0.35, 0.06); ton(170, 'sawtooth', 0.03, 0.06); },
    kir: () => { hisir(4200, 2, 0.9, 0.12); ton(2100, 'triangle', 0.25, 0.3); ton(3170, 'sine', 0.12, 0.45); },
    ac: () => { hisir(700, 2, 1, 0.12); ton(120, 'triangle', 0.6, 0.25); hisir(420, 2, 1, 0.25, 0.16); ton(75, 'triangle', 0.8, 0.45, 0.16); },
  };
  return { cal: (ad) => sesler[ad](), kapat: () => setTimeout(() => ctx.close(), 600) };
}

/* ---------- Çizim ---------- */
function tuval(g, y) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(g)); c.height = Math.max(1, Math.round(y));
  return c;
}

// Aynı görünen kilit için sabit tohumlu rastgele sayı
function rastgele(tohum) {
  return () => {
    tohum = (tohum + 0x6d2b79f5) | 0;
    let t = Math.imul(tohum ^ (tohum >>> 15), 1 | tohum);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function daire(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); }

function doku(c, r, adet, enAz, enCok, guc) {
  // Dövme demir: küçük açık/koyu çukurlar
  for (let i = 0; i < adet; i++) {
    const a = r() * 7, u = Math.sqrt(r()) * PLAKA, b = enAz + r() * (enCok - enAz);
    const x = MX + Math.cos(a) * u, y = MY + Math.sin(a) * u;
    const g = c.createRadialGradient(x - b * .25, y - b * .25, 0, x, y, b);
    const k = r() * guc;
    g.addColorStop(0, `rgba(0,0,0,${k})`);
    g.addColorStop(.7, `rgba(255,225,185,${k * .28})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; daire(c, x, y, b); c.fill();
  }
}

function percin(c, x, y, r) {
  c.save();
  c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = 8; c.shadowOffsetX = 3; c.shadowOffsetY = 4;
  const g = c.createRadialGradient(x - r * .4, y - r * .45, r * .1, x, y, r);
  g.addColorStop(0, '#b3a48e'); g.addColorStop(.35, '#665b4e'); g.addColorStop(1, '#201b17');
  c.fillStyle = g; daire(c, x, y, r); c.fill();
  c.restore();
}

// Kapının solundaki taş pervaz: haritadaki duvarla aynı taş rengi (0x8a7c68)
function pervazCiz(c, r, sol, ust, alt) {
  c.save();
  c.shadowColor = 'rgba(0,0,0,.95)'; c.shadowBlur = 40; c.shadowOffsetX = 20;
  c.fillStyle = '#15110d'; c.fillRect(sol - 60, ust - 60, PERVAZ - sol + 60, alt - ust + 120);
  c.restore();
  c.save(); c.beginPath(); c.rect(sol, ust, PERVAZ - sol, alt - ust); c.clip();
  const sira = 132;
  for (let k = Math.floor((ust - MY) / sira) - 1; MY + k * sira < alt; k++) {
    const y = MY + k * sira + 38;
    let x1 = PERVAZ;
    for (let ilk = true; x1 > sol; ilk = false) {
      const en = ilk ? (k & 1 ? 128 : 214) : 170 + r() * 90, x0 = x1 - en, p = 32 + r() * 9;
      const g = c.createLinearGradient(x0, y, x0 + en * .3, y + sira);
      g.addColorStop(0, `hsl(35 15% ${p + 7}%)`); g.addColorStop(1, `hsl(33 15% ${p - 9}%)`);
      c.fillStyle = g; c.beginPath(); c.roundRect(x0 + 4, y + 4, en - 6, sira - 8, 9); c.fill();
      c.strokeStyle = 'rgba(255,230,190,.16)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x0 + 7, y + sira - 14); c.lineTo(x0 + 7, y + 7); c.lineTo(x1 - 10, y + 7); c.stroke();
      for (let i = 0; i < 95; i++) {   // taşın pürüzü
        c.fillStyle = r() < .6 ? `rgba(12,8,5,${r() * .2})` : `rgba(255,232,195,${r() * .09})`;
        c.beginPath(); c.ellipse(x0 + 8 + r() * (en - 14), y + 8 + r() * (sira - 16), 1 + r() * 10, 1 + r() * 5, r() * 3, 0, 7); c.fill();
      }
      x1 = x0;
    }
  }
  c.restore();
  // Pervazla kapı arasındaki karanlık aralık
  const a = c.createLinearGradient(PERVAZ - 4, 0, PERVAZ + 26, 0);
  a.addColorStop(0, 'rgba(0,0,0,.3)'); a.addColorStop(.25, 'rgba(0,0,0,1)'); a.addColorStop(.5, 'rgba(0,0,0,.85)'); a.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = a; c.fillRect(PERVAZ - 4, ust, 30, alt - ust);
}

// Taşa çakılı demir yuva ve içine giren sürgü
function surguCiz(c) {
  c.save(); c.shadowColor = 'rgba(0,0,0,.9)'; c.shadowBlur = 16; c.shadowOffsetX = 6; c.shadowOffsetY = 9;
  const s = c.createLinearGradient(0, MY - 22, 0, MY + 22);
  s.addColorStop(0, '#8d8375'); s.addColorStop(.3, '#5b5249'); s.addColorStop(1, '#1d1916');
  c.fillStyle = s; c.fillRect(PERVAZ - 60, MY - 22, 130, 44);
  const y = c.createLinearGradient(0, MY - 62, 0, MY + 62);
  y.addColorStop(0, '#6d6257'); y.addColorStop(.08, '#453d36'); y.addColorStop(1, '#1c1815');
  c.fillStyle = y; c.beginPath(); c.roundRect(PERVAZ - 118, MY - 62, 92, 124, 7); c.fill();
  c.restore();
  for (const dy of [-42, 42]) percin(c, PERVAZ - 72, MY + dy, 10);
}

// Değişmeyen kısım: taş pervaz, ahşap kapı, demir kuşak, kilit plakası
function sabitCiz(c, sol, sag, ust, alt) {
  const r = rastgele(1122);
  const g0 = sag - sol, y0 = alt - ust;
  c.fillStyle = '#2b1e14'; c.fillRect(sol, ust, g0, y0);
  const tahta = 178;
  for (let i = Math.floor((PERVAZ - MX) / tahta - .5); MX + (i + .5) * tahta < sag; i++) {
    const x = MX + (i + .5) * tahta, ton = 24 + r() * 9;
    c.fillStyle = `hsl(${25 + r() * 5} 50% ${ton * .68}%)`; c.fillRect(x, ust, tahta, y0);
    for (let k = 0; k < 75; k++) {   // damarlar
      const dx = x + r() * tahta, s = (r() - .5) * 14;
      c.strokeStyle = r() < .65 ? `rgba(8,4,2,${.1 + r() * .3})` : `rgba(190,140,90,${.03 + r() * .07})`;
      c.lineWidth = .5 + r() * 1.8;
      c.beginPath(); c.moveTo(dx, ust);
      c.bezierCurveTo(dx + s, ust + y0 * .3, dx - s, ust + y0 * .7, dx + s * .4, alt); c.stroke();
    }
    const a = c.createLinearGradient(x - 7, 0, x + 9, 0);
    a.addColorStop(0, 'rgba(0,0,0,0)'); a.addColorStop(.45, 'rgba(0,0,0,.95)'); a.addColorStop(.6, 'rgba(0,0,0,.8)');
    a.addColorStop(.72, 'rgba(200,150,100,.16)'); a.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = a; c.fillRect(x - 7, ust, 16, y0);
  }

  // Demir kuşak
  c.save();
  c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = 22; c.shadowOffsetY = 10;
  const ku = c.createLinearGradient(0, MY - 58, 0, MY + 58);
  ku.addColorStop(0, '#5a5047'); ku.addColorStop(.06, '#3a342f'); ku.addColorStop(.9, '#25211e'); ku.addColorStop(1, '#0e0c0b');
  c.fillStyle = ku; c.fillRect(sol - 30, MY - 58, g0 + 60, 116);
  c.restore();
  for (let i = 0; i < 420; i++) {
    c.fillStyle = r() < .5 ? `rgba(0,0,0,${r() * .25})` : `rgba(180,120,70,${r() * .09})`;
    c.beginPath(); c.ellipse(sol + r() * g0, MY - 54 + r() * 108, 2 + r() * 16, 1 + r() * 6, r() * 3, 0, 7); c.fill();
  }
  for (let i = 1; i < 9; i++) for (const y of [MY - 33, MY + 33]) {
    if (i === 1) percin(c, MX - 170 - i * 65, y, 11);
    percin(c, MX + 170 + i * 88, y, 11);
  }
  pervazCiz(c, r, sol, ust, alt);
  surguCiz(c);

  // Plaka
  c.save();
  c.shadowColor = 'rgba(0,0,0,.95)'; c.shadowBlur = 42; c.shadowOffsetX = 12; c.shadowOffsetY = 20;
  c.fillStyle = '#2d2824'; daire(c, MX, MY, PLAKA); c.fill();
  c.restore();
  const kenar = c.createLinearGradient(MX - 140, MY - 140, MX + 140, MY + 140);
  kenar.addColorStop(0, '#a4937c'); kenar.addColorStop(.4, '#51483f'); kenar.addColorStop(1, '#14110f');
  c.fillStyle = kenar; daire(c, MX, MY, PLAKA); c.fill();
  const yuz = c.createRadialGradient(MX - 80, MY - 95, 10, MX, MY, PLAKA);
  yuz.addColorStop(0, '#82766a'); yuz.addColorStop(.5, '#4d453e'); yuz.addColorStop(1, '#2b2622');
  c.fillStyle = yuz; daire(c, MX, MY, PLAKA - 9); c.fill();
  c.save(); daire(c, MX, MY, PLAKA - 9); c.clip();
  doku(c, r, 750, 5, 20, .3);
  for (let i = 0; i < 70; i++) {     // pas
    const a = r() * 7, u = (0.55 + r() * .45) * PLAKA, b = 6 + r() * 26;
    const x = MX + Math.cos(a) * u, y = MY + Math.sin(a) * u, g = c.createRadialGradient(x, y, 0, x, y, b);
    g.addColorStop(0, `rgba(134,66,26,${r() * .3})`); g.addColorStop(1, 'rgba(134,66,26,0)');
    c.fillStyle = g; daire(c, x, y, b); c.fill();
  }
  c.restore();

  // Kazınmış halka ve sekiz köşeli yıldız: koyu çizgi + kaydırılmış açık çizgi = oyma
  const oyma = (yol, kal) => {
    c.save(); c.translate(1.4, 1.6); c.strokeStyle = 'rgba(225,200,165,.26)'; c.lineWidth = kal; yol(); c.stroke(); c.restore();
    c.strokeStyle = 'rgba(10,7,5,.8)'; c.lineWidth = kal; yol(); c.stroke();
  };
  oyma(() => daire(c, MX, MY, PLAKA - 22), 2.6);
  for (const d of [0, 45]) oyma(() => {
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (d + i * 90) * RAD;
      c.lineTo(MX + Math.cos(a) * (PLAKA - 24), MY + Math.sin(a) * (PLAKA - 24));
    }
    c.closePath();
  }, 3);
  for (let i = 0; i < 8; i++) {
    const a = (22.5 + i * 45) * RAD;
    percin(c, MX + Math.cos(a) * 157, MY + Math.sin(a) * 157, 8.5);
  }

  // Göbeğin yuvası (tunç bilezik)
  c.save(); c.shadowColor = 'rgba(0,0,0,.9)'; c.shadowBlur = 16; c.shadowOffsetX = 4; c.shadowOffsetY = 7;
  const bil = c.createLinearGradient(MX - 75, MY - 75, MX + 75, MY + 75);
  bil.addColorStop(0, '#dcb877'); bil.addColorStop(.35, '#8b6636'); bil.addColorStop(.75, '#3f2b15'); bil.addColorStop(1, '#75552c');
  c.fillStyle = bil; daire(c, MX, MY, GOBEK + 17); c.fill(); c.restore();
  c.fillStyle = '#0a0705'; daire(c, MX, MY, GOBEK + 3); c.fill();

  // Karanlık köşeler
  const kr = c.createRadialGradient(MX - 40, MY - 30, 150, MX, MY, Math.max(720, g0 * .56));
  kr.addColorStop(0, 'rgba(0,0,0,0)'); kr.addColorStop(.5, 'rgba(4,2,1,.55)'); kr.addColorStop(1, 'rgba(20,16,14,.97)');
  c.fillStyle = kr; c.fillRect(sol, ust, g0, y0);
}

function gobekCiz(c, donus) {
  // Işık sabit kalır, çizikler ve anahtar deliği döner
  const p = c.createConicGradient(-2.4, MX, MY);
  [['#d9b778', 0], ['#7b5a30', .14], ['#59401f', .3], ['#a98549', .47], ['#4b3519', .64], ['#6f5129', .82], ['#d9b778', 1]]
    .forEach(([r, d]) => p.addColorStop(d, r));
  c.fillStyle = p; daire(c, MX, MY, GOBEK); c.fill();
  c.save(); c.translate(MX, MY); c.rotate(donus * RAD);
  const r = rastgele(7);
  for (let i = 0; i < 46; i++) {
    const u = 12 + r() * (GOBEK - 16), a = r() * 7;
    c.strokeStyle = r() < .5 ? 'rgba(20,10,3,.24)' : 'rgba(255,230,175,.16)'; c.lineWidth = .5 + r();
    c.beginPath(); c.arc(0, 0, u, a, a + .3 + r() * 1.6); c.stroke();
  }
  c.strokeStyle = 'rgba(25,14,5,.7)'; c.lineWidth = 2; daire(c, 0, 0, GOBEK - 13); c.stroke();
  // Anahtar deliği
  const delik = () => { c.beginPath(); c.arc(0, -17, 18, .62 * Math.PI, .38 * Math.PI); c.lineTo(11, 48); c.lineTo(-11, 48); c.closePath(); };
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(255,226,165,.5)'; c.lineWidth = 6; delik(); c.stroke();
  c.strokeStyle = '#2a190a'; c.lineWidth = 3.5; delik(); c.stroke();
  c.fillStyle = '#050302'; delik(); c.fill();
  c.restore();
}

function metal(c, w) {
  const g = c.createLinearGradient(-w, 0, w, 0);
  g.addColorStop(0, '#2c2d2e'); g.addColorStop(.25, '#8b8d8c'); g.addColorStop(.42, '#ece8de');
  g.addColorStop(.6, '#8a8984'); g.addColorStop(1, '#1f1f20');
  return g;
}

// Alttaki çevirme demiri: göbekle birlikte döner, bakana doğru kalınlaşır
function demirCiz(c, donus) {
  c.save(); c.translate(MX, MY); c.rotate(donus * RAD);
  c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 16; c.shadowOffsetX = 12; c.shadowOffsetY = 14;
  c.fillStyle = metal(c, 21);
  c.beginPath(); c.moveTo(-7, 22); c.lineTo(7, 22); c.lineTo(10, 60); c.lineTo(22, 226); c.quadraticCurveTo(0, 238, -22, 226); c.lineTo(-10, 60); c.closePath(); c.fill();
  c.shadowColor = 'transparent';
  c.strokeStyle = 'rgba(10,10,10,.6)'; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(-1, 64); c.lineTo(-5, 222); c.moveTo(4, 64); c.lineTo(9, 222); c.stroke();
  c.restore();
}

// Tel: yerel eksende ucu (0,0), gövdesi yukarı doğru. bas/son: çizilecek parça (0..1)
function telCiz(c, egilme, bas = 0, son = 1) {
  const N = 22, sol = [], sag = [];
  for (let i = 0; i <= N; i++) {
    const t = bas + (son - bas) * i / N;
    const x = egilme * Math.sin(t * Math.PI) + 5 * Math.sin(t * 5), w = 3.4 + t * 9;
    sol.push([x - w, -t * TEL]); sag.unshift([x + w, -t * TEL]);
  }
  c.save();
  c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 14; c.shadowOffsetX = 14; c.shadowOffsetY = 18;
  c.fillStyle = metal(c, 13);
  c.beginPath(); [...sol, ...sag].forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill();
  c.restore();
  if (bas === 0) {                   // delikteki kanca
    c.strokeStyle = '#a5a39c'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, -4); c.lineTo(1, 7); c.lineTo(8, 11); c.stroke();
  }
}

/* ---------- Oyun ---------- */
export default function baslat({ kap, durum: ortak, iptal, ...ayar }) {
  const s = { ...AYAR, ...ayar };

  return new Promise((bitir) => {
    const kok = document.createElement('div');
    kok.className = 'cilingir'; kok.innerHTML = ICERIK;
    kap.append(kok);
    const el = (q) => kok.querySelector(q);
    const cv = el('canvas'), c = cv.getContext('2d'), yazi = el('.mesaj'), sure = el('.sure');
    const ses = sesKur(s.ses);

    // Doğru açı, telin başlangıç yerine (0) denk gelmesin
    const hedef = s.aci ?? (Math.random() < .5 ? -1 : 1) * (15 + Math.random() * (SINIR - 18));
    let takildi = false;             // tel zorlanırken ipucu bir kez yazılır
    let hak = s.hak, dayanma = 1;    // dayanma: 1 sağlam, 0 kırık
    let aci = 0, istenen = 0, donus = 0;
    let cevir = null;                // basılı tutulan tuşun kodu
    let durum = 'oyun';              // oyun | kirildi | bitti
    let kirikT = 0, girisT = 0, zorlaT = 0, sonTik = 0, sonDon = 0;
    let olcek = 1, kayX = 0, kayY = 0, sabit = null, onceki = performance.now();

    const yaz = (m) => { yazi.textContent = m; };
    const hakYaz = () => { el('.sayi').textContent = hak; };
    hakYaz();
    yaz(ipucuMetni('Teli çevir, sonra A tuşuyla dene. Kilit ne kadar çok dönerse o kadar yakınsın.'));

    // Bu ekran oyunun sayacını örter; süre işlemeye devam ettiği için burada da göster
    function sureYaz() {
      if (!Number.isFinite(ortak?.kalanSure)) return;
      const sn = Math.ceil(ortak.kalanSure), m = `${Math.floor(sn / 60)}:${String(sn % 60).padStart(2, '0')}`;
      if (sure.textContent !== m) sure.textContent = m;
      sure.classList.toggle('az', sn <= 60);
    }

    function boyutla() {
      const b = kok.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (!b.width || !b.height) return;
      cv.width = Math.round(b.width * dpr); cv.height = Math.round(b.height * dpr);
      olcek = Math.min(cv.width / G, cv.height / Y);
      kayX = (cv.width - G * olcek) / 2; kayY = (cv.height - Y * olcek) / 2;
      sabit = tuval(cv.width, cv.height);
      const sc = sabit.getContext('2d');
      sc.setTransform(olcek, 0, 0, olcek, kayX, kayY);
      sabitCiz(sc, -kayX / olcek, (cv.width - kayX) / olcek, -kayY / olcek, (cv.height - kayY) / olcek);
    }

    // Kararan ekranı ve başa dönüşü oyun yapar
    function sonlandir(sonuc, mesaj, bekle) {
      durum = 'bitti'; cevir = null; yaz(mesaj);
      setTimeout(() => {
        if (sonuc === 'basarisiz') return bitir(sonuc);
        kok.classList.remove('acik');
        setTimeout(() => bitir(sonuc), 260);
      }, bekle);
    }

    function kir() {
      hak--; hakYaz(); ses.cal('kir');
      kirikT = 0; cevir = null; durum = 'kirildi';
      if (hak <= 0) yaz('Son maymuncuk da kırıldı.');
      else yaz(`Maymuncuk kırıldı. ${hak} tane kaldı.`);
    }

    function tusBas(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || durum === 'bitti') return;
      if (e.key === 'Escape') { sonlandir('basarisiz', 'Vazgeçtin.', 150); return; }
      if (durum === 'oyun' && girisT >= 1 && (e.code === 'KeyA' || e.key.toLowerCase() === 'a')) cevir = e.code;
    }
    function tusBirak(e) { if (e.code === cevir) cevir = null; }
    function odakGitti() { cevir = null; }
    function fare(e) {
      const b = cv.getBoundingClientRect(), k = cv.width / b.width;
      const x = ((e.clientX - b.left) * k - kayX) / olcek - MX;
      const y = MY - ((e.clientY - b.top) * k - kayY) / olcek;
      // Fare kilidin altındaysa tel kendi tarafının sınırında kalır
      if (Math.hypot(x, y) > 12) istenen = sinirla(Math.atan2(x, y) / RAD, -SINIR, SINIR);
    }

    function guncelle(dt) {
      if (girisT < 1) girisT = Math.min(1, girisT + dt / .35);
      if (durum === 'kirildi') {
        kirikT += dt; donus = Math.max(0, donus - dt * 3);
        if (kirikT > .9) {
          if (hak <= 0) { sonlandir('basarisiz', 'Son maymuncuk da kırıldı.', 500); return; }
          durum = 'oyun'; dayanma = 1; girisT = 0;
        }
        return;
      }
      if (durum !== 'oyun') return;

      if (donus < .02 && !cevir) {   // kilit zorlanırken tel oynamaz
        aci += (istenen - aci) * (1 - Math.exp(-dt * 16));
        if (Math.abs(aci - sonTik) > 6) { sonTik = aci; ses.cal('tik'); }
      }
      zorlaT = 0;
      if (cevir) {
        const fark = Math.abs(aci - hedef);
        const enCok = fark <= s.tolerans ? 1 : .06 + .8 * sinirla(1 - (fark - s.tolerans) / 50, 0, 1);
        donus = Math.min(enCok, donus + dt * 1.25);
        if (donus - sonDon > .09) { sonDon = donus; ses.cal('don'); }
        if (donus >= 1) { ses.cal('ac'); sonlandir('basarili', 'Kilit açıldı.', 900); return; }
        if (donus >= enCok) {
          const once = dayanma;
          if (!takildi) { takildi = true; yaz(ipucuMetni(donus > .7 ? 'Çok yaklaştın! A\'yı bırak, teli azıcık oynat.' : 'Takıldı! A\'yı bırak, teli başka yöne çevirip yine dene.', 'Takıldı!')); }
          dayanma -= dt / s.dayanma; zorlaT = 1;
          if (Math.floor(once * 12) !== Math.floor(dayanma * 12)) ses.cal('zorla');
          if (dayanma <= 0) kir();
        }
      } else {
        donus = Math.max(0, donus - dt * 3.2); sonDon = donus; takildi = false;
      }
    }

    function ciz(simdi) {
      if (!sabit) return;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(sabit, 0, 0);
      const titre = zorlaT * (1 + (1 - dayanma) * 2.4);
      const tx = Math.sin(simdi * .11) * titre, ty = Math.cos(simdi * .137) * titre;
      c.setTransform(olcek, 0, 0, olcek, kayX, kayY);
      const d = donus * TAM_DONUS + tx * .5;
      gobekCiz(c, d);
      demirCiz(c, d);

      const ucA = (d - 90) * RAD, ux = MX + Math.cos(ucA) * 15, uy = MY + Math.sin(ucA) * 15;
      c.save(); c.translate(ux + tx, uy + ty); c.rotate((aci + tx * .4) * RAD);
      if (durum === 'kirildi') {
        telCiz(c, 0, 0, .2);
        c.restore(); c.save();       // kopan parça düşer
        const k = kirikT;
        c.globalAlpha = sinirla(1.6 - k * 2, 0, 1);
        c.translate(ux + (aci >= 0 ? 60 : -60) * k, uy + 1100 * k * k - 90 * k); c.rotate((aci + (aci >= 0 ? 130 : -130) * k) * RAD);
        telCiz(c, 0, .22, 1);
      } else {
        c.translate(0, -260 * (1 - girisT) ** 2); c.globalAlpha = girisT;
        telCiz(c, (aci >= 0 ? 1 : -1) * zorlaT * (8 + (1 - dayanma) * 20));
      }
      c.restore();

      // Meşale ışığı
      const a = .17 + .025 * Math.sin(simdi * .009) + .02 * Math.sin(simdi * .023 + 1);
      const m = c.createRadialGradient(MX - 230, MY - 210, 20, MX - 120, MY - 110, 620);
      m.addColorStop(0, `rgba(255,160,70,${a})`); m.addColorStop(1, 'rgba(255,120,40,0)');
      c.globalCompositeOperation = 'lighter'; c.fillStyle = m;
      c.fillRect(-kayX / olcek, -kayY / olcek, cv.width / olcek, cv.height / olcek);
      c.globalCompositeOperation = 'source-over';
    }

    function kare(simdi) {
      if (iptal.aborted) return;
      requestAnimationFrame(kare);
      const dt = sinirla((simdi - onceki) / 1000, 0, .05); onceki = simdi;
      guncelle(dt); ciz(simdi); sureYaz();
    }

    const gozcu = new ResizeObserver(boyutla);
    gozcu.observe(kok);
    addEventListener('keydown', tusBas, { signal: iptal });
    addEventListener('keyup', tusBirak, { signal: iptal });
    addEventListener('blur', odakGitti, { signal: iptal });
    kok.addEventListener('mousemove', fare, { signal: iptal });
    iptal.addEventListener('abort', () => { gozcu.disconnect(); ses.kapat(); }, { once: true });

    boyutla(); ciz(onceki); sureYaz();
    requestAnimationFrame(kare);
    requestAnimationFrame(() => kok.classList.add('acik'));
  });
}
