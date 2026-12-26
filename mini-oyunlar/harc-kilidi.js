// Harç kilidi ("Kaç" yolu): kapağın üstündeki üç halkalı kilit. Süt, kireç ve kum kapları sayılıp sırayla girilir.
// Yanlışta kilit takırdar ve yeniden denenir; yakalanma yoktur. Boşluk odayı gösterir, Esc kilidi bırakır ('vazgec').
import { ipucuMetni } from '../oyun/durum.js';
const SIFRE = [4, 2, 1]; // güğüm, çuval, sepet
const ILK_BEKLEME = 0.4; // başta basılan tuş sayılmaz (sn)
const ILK_BAKIS = 2;     // kilide inmeden önce oda bu kadar görünür (sn)
const DILIM = Math.PI / 5, R = 0.1;
const AN = { ac: 0.55, in: 1.5, karart: 2.6, son: 3.3 }; // doğru şifreden sonra (sn)

export default function baslat({ kap, iptal, THREE, kamera, hedef, oyuncu, herKare }) {
  return new Promise((bitir) => {
    kap.innerHTML = ARAYUZ;
    const al = (ad) => kap.querySelector(`.hk-${ad}`);
    const kanat = hedef.getObjectByName('kanat'), kilit = hedef.getObjectByName('harc-kilidi');
    const { halkalar, cerceve, kol } = kilit.userData;
    const ses = sesKur();
    const hedefAci = halkalar.map((h) => h.rotation.x);
    const sayi = hedefAci.map((a) => ((Math.round(-a / DILIM) % 10) + 10) % 10); // ekranda ne görünüyorsa o
    let t = 0, odaya = true, secili = 0, yanlisAni = -9, acildi = null, bitti = false;
    oyuncu.visible = false;

    hedef.updateWorldMatrix(true, true);
    const orta = kilit.getWorldPosition(new THREE.Vector3());
    const yer = kamera.position.clone();
    const bakis = kamera.getWorldDirection(new THREE.Vector3()).multiplyScalar(3).add(yer);
    const yakin = orta.clone().add(new THREE.Vector3(0, 0.68, 0.46)), yakinBakis = orta.clone().add(new THREE.Vector3(0, 0, 0.09));
    const kuyu = hedef.localToWorld(new THREE.Vector3(0, 0, 0.6));
    const oda = kuyu.clone().add(new THREE.Vector3(0, 2, 1.7)), odaBakis = kuyu.clone().add(new THREE.Vector3(0, 0.72, -2));
    const uzak = kuyu.clone().add(new THREE.Vector3(0.35, 1.95, 2.5)), uzakBakis = kuyu.clone().add(new THREE.Vector3(0, 0.55, 0));

    const yazi = (metin, renk = '') => { al('yazi').textContent = metin; al('yazi').style.color = renk; };
    const hazir = () => !acildi && t >= ILK_BEKLEME;
    const odayaBak = (acik) => { odaya = acik; al('alt').classList.toggle('oda', acik); al('bak').textContent = acik ? 'Kilide bak' : 'Odaya bak'; };
    function sec(i) { if (hazir()) { odayaBak(false); secili = (i + 3) % 3; ses.tik(0.5); } }
    function cevir(yon) {
      if (!hazir()) return;
      odayaBak(false);
      sayi[secili] = (sayi[secili] + yon + 10) % 10;
      hedefAci[secili] -= yon * DILIM;
      yazi('');
      ses.tik(1);
    }
    function dene() {
      if (!hazir() || t - yanlisAni < 0.5) return;
      odayaBak(false);
      if (sayi.every((s, i) => s === SIFRE[i])) {
        acildi = t;
        yazi('Kilit açıldı!', '#b9e58c');
        al('alt').classList.add('bitti');
        ses.acildi();
      } else {
        yanlisAni = t;
        yazi(ipucuMetni('Kilit takırdadı, açılmadı. Kapları yeniden say.', 'Kilit takırdadı, açılmadı.'), '#ffb08f');
        ses.yanlis();
      }
    }
    const vazgec = () => { if (!acildi && !bitti) { bitti = true; bitir('vazgec'); } };

    addEventListener('keydown', (olay) => {
      const is = {
        ArrowLeft: () => sec(secili - 1), KeyA: () => sec(secili - 1), ArrowRight: () => sec(secili + 1), KeyD: () => sec(secili + 1),
        ArrowUp: () => cevir(1), KeyW: () => cevir(1), ArrowDown: () => cevir(-1), KeyS: () => cevir(-1),
        Enter: dene, NumpadEnter: dene, KeyE: dene, Space: () => { if (hazir()) odayaBak(!odaya); }, Escape: vazgec,
      }[olay.code];
      if (!is || olay.ctrlKey || olay.metaKey || olay.altKey) return;
      olay.preventDefault();
      if (!olay.repeat) is();
    }, { signal: iptal });
    kap.querySelectorAll('[data-halka]').forEach((d) => d.addEventListener('pointerdown', () => { sec(+d.dataset.halka); cevir(+d.dataset.yon); }, { signal: iptal }));
    al('dene').addEventListener('pointerdown', dene, { signal: iptal });
    al('bak').addEventListener('pointerdown', () => { if (hazir()) odayaBak(!odaya); }, { signal: iptal });
    al('don').addEventListener('pointerdown', vazgec, { signal: iptal });
    iptal.addEventListener('abort', () => ses.kapat(), { once: true });

    const yumusak = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
    yazi(ipucuMetni('Kapları say, duvardaki sırayla gir.'));
    herKare((dt) => {
      if (t < ILK_BAKIS && t + dt >= ILK_BAKIS && odaya) odayaBak(false);
      t += dt;
      const sars = Math.exp(-(t - yanlisAni) * 6);
      halkalar.forEach((h, i) => { h.rotation.x += (hedefAci[i] - h.rotation.x) * (1 - Math.exp(-22 * dt)) + Math.sin(t * 70 + i * 2) * sars * 0.02; });
      cerceve.visible = !acildi;
      cerceve.position.x += (halkalar[secili].position.x - cerceve.position.x) * (1 - Math.exp(-20 * dt));
      halkalar.forEach(boya);
      const s = acildi === null ? -1 : t - acildi;
      kol.position.x = kol.userData.x + 0.1 * yumusak(0.05, 0.4, s) + Math.sin(t * 90) * sars * 0.012;
      kanat.rotation.x = -1.8 * yumusak(AN.ac, AN.in, s);
      if (s > AN.in) yazi('');
      if (s > AN.ac) { // oyuncu merdivenden iner
        oyuncu.visible = true;
        oyuncu.rotation.y = Math.PI;
        const iner = yumusak(AN.in, AN.son, s);
        oyuncu.position.set(kuyu.x, -2.1 * iner, kuyu.z + 0.95 * (1 - yumusak(AN.in - 0.3, AN.in + 0.35, s)));
      }
      al('karart').style.opacity = yumusak(AN.karart, AN.son, s);
      const k = 1 - Math.exp(-6 * dt), uzakta = s > AN.ac;
      yer.lerp(uzakta ? uzak : odaya ? oda : yakin, k);
      bakis.lerp(uzakta ? uzakBakis : odaya ? odaBakis : yakinBakis, k);
      kamera.position.copy(yer);
      kamera.position.x += Math.sin(t * 73) * sars * 0.006;
      kamera.lookAt(bakis);
      if (s > AN.son + 0.15 && !bitti) { bitti = true; bitir('basarili'); }
    });
  });
}

const HALKA = [0, 1, 2].map((i) => `<span><button data-halka="${i}" data-yon="1" tabindex="-1">▲</button><button data-halka="${i}" data-yon="-1" tabindex="-1">▼</button></span>`).join('');
const ARAYUZ = `
<style>
  .hk-karart { position: absolute; inset: 0; background: #000; opacity: 0; pointer-events: none; }
  .hk-alt { position: absolute; left: 50%; bottom: 4%; transform: translateX(-50%); width: min(94%, 46em); text-align: center; pointer-events: none; transition: opacity .3s; }
  .hk-yazi { min-height: 1.5em; margin-bottom: .5em; font-size: 1.2em; font-weight: 700; }
  .hk-satir { display: flex; justify-content: center; align-items: stretch; gap: .7em; flex-wrap: wrap; }
  .hk-alt button { padding: .4em .9em; color: inherit; font: inherit; text-shadow: inherit; pointer-events: auto; cursor: pointer; background: linear-gradient(#4a4640, #25221f); border: 2px solid #171412; border-radius: 5px; box-shadow: inset 0 1px #8b8378, 0 3px 8px #000a; }
  .hk-satir span { display: grid; gap: .2em; }
  .hk-tus { margin: .5em 0 0; font-size: .9em; }
  .hk-alt.oda .hk-satir span, .hk-alt.oda .hk-dene, .hk-alt.oda .hk-tus { display: none; }
  .hk-alt.bitti .hk-satir, .hk-alt.bitti .hk-tus { visibility: hidden; }
</style>
<div class="hk-karart"></div>
<div class="hk-alt oda">
  <div class="hk-yazi" role="status"></div>
  <div class="hk-satir">${HALKA}<button class="hk-dene" tabindex="-1">Kilidi dene</button><button class="hk-bak" tabindex="-1">Kilide bak</button><button class="hk-don" tabindex="-1">Bırak</button></div>
  <p class="hk-tus"><b>← →</b> halka seç · <b>↑ ↓</b> sayıyı çevir · <b>Enter</b> dene · <b>Boşluk</b> odaya bak · <b>Esc</b> bırak</p>
</div>`;

// Kapağın üstüne yatık duran kilit: üç sayı halkası, yandan çekilen sürgü. Oda baştan takar.
export function kilitYap(THREE) {
  const demir = new THREE.MeshPhongMaterial({ color: 0x45413c, specular: 0x6b6458, shininess: 22, flatShading: true });
  const tunc = new THREE.MeshPhongMaterial({ color: 0xa87433, specular: 0xffdf9a, shininess: 40, flatShading: true });
  const kilit = new THREE.Group();
  kilit.name = 'harc-kilidi';
  const ekle = (ust, geo, malzeme, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, malzeme);
    m.position.set(x, y, z);
    ust.add(m);
    return m;
  };
  ekle(kilit, new THREE.BoxGeometry(0.6, 0.03, 0.32), demir, 0, 0.015, 0);
  for (const x of [-0.27, 0.27]) ekle(kilit, new THREE.BoxGeometry(0.05, 0.16, 0.26), demir, x, 0.08, 0);
  const kol = ekle(kilit, new THREE.BoxGeometry(0.26, 0.04, 0.05), tunc, 0.36, 0.05, 0);
  kol.userData.x = kol.position.x;

  const halkalar = [-0.16, 0, 0.16].map((x) => {
    const h = new THREE.Group();
    h.position.set(x, 0.1, 0);
    // Silindirin düz yüzleri sayı karolarıyla aynı yöne baksın
    ekle(h, new THREE.CylinderGeometry(R, R, 0.14, 10).rotateY(Math.PI / 10).rotateZ(Math.PI / 2).rotateX(-ONE), tunc);
    h.userData = { yuzler: [] };
    for (let i = 0; i < 10; i++) {
      const yuz = new THREE.Mesh(new THREE.PlaneGeometry(0.128, 0.058).translate(0, 0, R * Math.cos(Math.PI / 10) + 0.002), new THREE.MeshBasicMaterial({ map: rakam(THREE, i) }));
      yuz.rotation.x = -ONE + i * DILIM;
      h.userData.yuzler.push(yuz);
      h.add(yuz);
    }
    boya(h);
    kilit.add(h);
    return h;
  });
  // Okunan sıradaki seçili sayının çerçevesi
  const cerceve = new THREE.Group(), parlak = new THREE.MeshBasicMaterial({ color: 0xffb52e });
  for (const y of [-0.034, 0.034]) ekle(cerceve, new THREE.BoxGeometry(0.146, 0.007, 0.012), parlak, 0, y, R + 0.002);
  for (const x of [-0.07, 0.07]) ekle(cerceve, new THREE.BoxGeometry(0.007, 0.075, 0.012), parlak, x, 0, R + 0.002);
  cerceve.rotation.x = -ONE;
  cerceve.position.set(-0.16, 0.1, 0);
  cerceve.visible = false;
  kilit.add(cerceve);
  kilit.userData = { halkalar, cerceve, kol };
  return kilit;
}
const ONE = 0.95; // okunan sayı, kilide eğilen oyuncuya bakar (yataydan yukarı, radyan)

// Okunan sıradaki sayı parlak, öbürleri sönük
function boya(h) {
  h.userData.yuzler.forEach((yuz, i) => {
    const a = h.rotation.x + i * DILIM, uzak = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) / DILIM;
    yuz.material.color.setScalar(0.16 + 0.84 * Math.max(0, 1 - uzak));
  });
}

function rakam(THREE, i) {
  const t = document.createElement('canvas');
  t.width = 128; t.height = 58;
  const c = t.getContext('2d');
  c.fillStyle = '#f0dfb6'; c.fillRect(0, 0, 128, 58);
  c.fillStyle = '#2b160b'; c.font = 'bold 54px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(i, 64, 31);
  const d = new THREE.CanvasTexture(t);
  d.colorSpace = THREE.SRGBColorSpace;
  d.anisotropy = 4;
  return d;
}

// Sesler kodla üretilir, dosya istemez
// Tarayıcı ses bağlamı açamazsa oyun sessiz sürer
function sesKur() {
  try { return sesleriKur(); } catch { return new Proxy({}, { get: () => () => {} }); }
}
function sesleriKur() {
  const b = new AudioContext();
  b.resume().catch(() => {});
  function vur(gecikme, f1, f2, sure, tepe, tur = 'triangle') {
    const an = b.currentTime + gecikme, o = b.createOscillator(), g = b.createGain();
    o.type = tur;
    o.frequency.setValueAtTime(f1, an);
    o.frequency.exponentialRampToValueAtTime(f2, an + sure);
    g.gain.setValueAtTime(tepe, an);
    g.gain.exponentialRampToValueAtTime(0.0001, an + sure);
    o.connect(g).connect(b.destination);
    o.start(an); o.stop(an + sure);
  }
  return {
    tik(guc) { vur(0, 1500, 500, 0.04, 0.25 * guc, 'square'); },
    yanlis() { for (let i = 0; i < 6; i++) vur(i * 0.065, 260 - 20 * (i % 2), 90, 0.06, 0.4, 'sawtooth'); },
    acildi() { vur(0.05, 200, 80, 0.25, 0.6); vur(0.3, 700, 650, 0.4, 0.2); vur(0.6, 90, 45, 0.7, 0.6, 'sawtooth'); },
    kapat() { b.close().catch(() => {}); },
  };
}
