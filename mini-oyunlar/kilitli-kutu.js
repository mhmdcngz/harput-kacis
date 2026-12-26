// Kilitli kutu: çilingir seti, nöbetçi masasındaki üç haneli kilitli kutudadır. Şifre, masanın arkasındaki
// duvara eski bir mahkûmun kazıdığı denemelerden çıkarılır. Yanlışta kilit takırdar, yakalanma yoktur.
// Süre işlemeye devam eder; Kolay'da takılana sırayla ipucu verilir, Zor'da verilmez. Esc kutuyu bırakır ('vazgec').
import { durum, ipucuMetni } from '../oyun/durum.js';

// Kutu oyunda var mı? false: set eskisi gibi masanın üstünde, kandilin arkasında durur.
export const KILITLI_KUTU = true;

const SIFRE = [7, 3, 8];
// Denemeler ve sonuçları. Dördüne birden uyan tek sayı 7-3-8'dir; birini değiştiren hepsini yeniden denesin.
const DENEMELER = [
  ['5 3 9', 'bir rakam doğru, yeri de doğru'],
  ['5 9 8', 'bir rakam doğru, yeri de doğru'],
  ['8 7 5', 'iki rakam doğru, yerleri yanlış'],
  ['9 1 7', 'bir rakam doğru, yeri yanlış'],
];
const IPUCU = 60;            // kutunun başında geçen süre (sn): düşündüren ipucu
const HANELER = [120, 180];  // ilk ve ikinci hanenin kendiliğinden açıldığı süreler (sn)
const ILK_BEKLEME = 0.4;     // başta basılan tuş sayılmaz (sn)
const ACILIS = 1.5;          // doğru şifreden sonra kapağın kalkışı (sn)

const YER = { x: 20.62, y: 0.8, z: -19.42 };          // kutunun masadaki yeri
export const SET_YERI = [YER.x, YER.y + 0.03, YER.z]; // çilingir seti kutunun içinde
const KAZIMA = { x: 20.525, y: 1.5, z: -19.71, en: 1.36, boy: 0.85 }; // alarmın iki duvar meşalesinin arası

export const METIN = {
  ipucu: 'Kilitli kutuyu aç',
  bulundu: 'Kutuda bir çilingir seti!',
};

export default function baslat({ kap, iptal, THREE, kamera, hedef, oyuncu, herKare }) {
  return new Promise((bitir) => {
    kap.innerHTML = ARAYUZ;
    const al = (ad) => kap.querySelector(`.kk-${ad}`);
    const { haneler, rakamlar, kapak, cerceve, kilit, kayit } = hedef.userData;
    const { sayi } = kayit;
    const kutular = [...kap.querySelectorAll('.kk-hane')];
    const ses = sesKur();
    oyuncu.visible = false; // kutuya oyuncunun gözünden bakılır

    let t = 0, secili = Math.min(kayit.acilan, 2), yanlisAni = -9, acildi = null, bitti = false;
    const donme = [-9, -9, -9]; // hanelerin son değiştiği an
    const yer = kamera.position.clone();
    const bakis = kamera.getWorldDirection(new THREE.Vector3()).multiplyScalar(2).add(yer);
    const hedefYer = new THREE.Vector3(20.55, 1.6, -18.12), hedefBakis = new THREE.Vector3(20.55, 1.26, -19.65);

    const yazi = (metin, renk = '') => { al('yazi').textContent = metin; al('yazi').style.color = renk; };
    const hazir = () => acildi === null && t >= ILK_BEKLEME;
    function goster() {
      sayi.forEach((s, i) => {
        haneler[i].material.map = rakamlar[s];
        kutular[i].querySelector('b').textContent = s;
        kutular[i].classList.toggle('secili', i === secili);
        kutular[i].classList.toggle('bulundu', i < kayit.acilan);
      });
      cerceve.position.x = haneler[secili].position.x;
    }
    // Kendiliğinden açılan haneler artık çevrilmez
    function sec(i) {
      if (!hazir()) return;
      secili = Math.max(kayit.acilan, Math.min(2, i));
      ses.tik(0.5);
      goster();
    }
    function cevir(yon) {
      if (!hazir()) return;
      sayi[secili] = (sayi[secili] + yon + 10) % 10;
      donme[secili] = t;
      ses.tik(1);
      goster();
    }
    function dene() {
      if (!hazir() || t - yanlisAni < 0.5) return;
      if (sayi.every((s, i) => s === SIFRE[i])) {
        acildi = t;
        yazi('Kilit açıldı!', '#b9e58c');
        al('alt').classList.add('bitti');
        ses.acildi();
      } else {
        yanlisAni = t;
        yazi(ipucuMetni('Kilit takırdadı, açılmadı. Duvardaki dört satıra da uymalı.', 'Kilit takırdadı, açılmadı.'), '#ffb08f');
        ses.yanlis();
      }
    }
    // Yanlış uyarısı bir süre görünür, sonra yerini ipucuna bırakır
    function ipucuYaz() {
      if (t - yanlisAni < 3) return;
      if (durum.zor) return yazi('');
      yazi(kayit.acilan ? `İpucu: şifre ${SIFRE.slice(0, kayit.acilan).join('-')} ile başlıyor.`
        : kayit.sure >= IPUCU ? 'İpucu: 5 başta olsaydı son satır tutar mıydı?'
          : 'Bir mahkûm şifreyi denemiş, sonuçları duvara kazımış.', kayit.sure >= IPUCU ? '#ffd98a' : '');
    }
    const vazgec = () => { if (acildi === null && !bitti) { bitti = true; bitir('vazgec'); } };

    addEventListener('keydown', (olay) => {
      const is = {
        ArrowLeft: () => sec(secili - 1), KeyA: () => sec(secili - 1), ArrowRight: () => sec(secili + 1), KeyD: () => sec(secili + 1),
        ArrowUp: () => cevir(1), KeyW: () => cevir(1), ArrowDown: () => cevir(-1), KeyS: () => cevir(-1),
        Enter: dene, NumpadEnter: dene, KeyE: dene, Escape: vazgec,
      }[olay.code];
      if (!is || olay.ctrlKey || olay.metaKey || olay.altKey) return;
      olay.preventDefault();
      if (!olay.repeat) is();
    }, { signal: iptal });
    kutular.forEach((k, i) => k.querySelectorAll('button').forEach((d) => d.addEventListener('pointerdown', () => {
      if (i < kayit.acilan) return;
      sec(i);
      cevir(+d.dataset.yon);
    }, { signal: iptal })));
    al('dene').addEventListener('pointerdown', dene, { signal: iptal });
    al('don').addEventListener('pointerdown', vazgec, { signal: iptal });
    iptal.addEventListener('abort', () => { cerceve.visible = false; ses.kapat(); }, { once: true });

    cerceve.visible = true;
    goster();
    ipucuYaz();

    herKare((dt) => {
      t += dt;
      if (acildi === null) {
        kayit.sure += dt;
        while (!durum.zor && kayit.acilan < HANELER.length && kayit.sure >= HANELER[kayit.acilan]) {
          sayi[kayit.acilan] = SIFRE[kayit.acilan];
          donme[kayit.acilan] = t;
          kayit.acilan++;
          secili = Math.max(secili, kayit.acilan);
          ses.tik(1);
          goster();
        }
        ipucuYaz();
      }
      const sars = Math.exp(-(t - yanlisAni) * 6);
      kilit.position.x = Math.sin(t * 80) * sars * 0.008;
      haneler.forEach((h, i) => { h.scale.y = Math.min(1, 0.2 + (t - donme[i]) * 8); });
      if (acildi !== null) {
        const k = Math.min(1, Math.max(0, (t - acildi - 0.25) / 0.8));
        cerceve.visible = false;
        kapak.rotation.x = KAPAK_ACIK * k * k * (3 - 2 * k);
        if (t - acildi > ACILIS && !bitti) { bitti = true; bitir('basarili'); }
      }
      const k = 1 - Math.exp(-6 * dt);
      yer.lerp(hedefYer, k);
      bakis.lerp(hedefBakis, k);
      kamera.position.copy(yer);
      kamera.lookAt(bakis);
    });
  });
}

const ARAYUZ = `
<style>
  .kk-alt { position: absolute; left: 50%; bottom: 3%; transform: translateX(-50%); width: min(94%, 48em); text-align: center; pointer-events: none; }
  .kk-yazi { position: absolute; top: calc(18px + 2.3em); left: 0; right: 0; padding: 0 1em; text-align: center; font-size: 1.1em; font-weight: 700; pointer-events: none; }
  .kk-satir { display: flex; justify-content: center; align-items: center; gap: .7em; }
  .kk-alt button { padding: .3em .9em; color: inherit; font: inherit; text-shadow: inherit; pointer-events: auto; cursor: pointer; background: linear-gradient(#4a4640, #25221f); border: 2px solid #171412; border-radius: 5px; box-shadow: inset 0 1px #8b8378, 0 3px 8px #000a; }
  .kk-hane { display: flex; align-items: center; gap: .3em; padding: .2em .35em; background: #000a; border: 2px solid transparent; border-radius: 6px; }
  .kk-hane span { display: grid; gap: .15em; }
  .kk-hane button { padding: 0 .5em; }
  .kk-hane b { min-width: .8em; font-size: 1.9em; line-height: 1; font-variant-numeric: tabular-nums; }
  .kk-hane.secili { border-color: #ffb52e; }
  .kk-hane.bulundu b { color: #b9e58c; }
  .kk-hane.bulundu span { visibility: hidden; }
  .kk-tus { margin: .4em 0 0; font-size: .9em; }
  .kk-alt.bitti .kk-satir, .kk-alt.bitti .kk-tus { visibility: hidden; }
</style>
<div class="kk-yazi" role="status"></div>
<div class="kk-alt">
  <div class="kk-satir">${'<div class="kk-hane"><b></b><span><button data-yon="1" tabindex="-1">▲</button><button data-yon="-1" tabindex="-1">▼</button></span></div>'.repeat(3)}
    <button class="kk-dene" tabindex="-1">Kilidi dene</button><button class="kk-don" tabindex="-1">Bırak</button></div>
  <p class="kk-tus"><b>← →</b> hane seç · <b>↑ ↓</b> sayıyı çevir · <b>Enter</b> dene · <b>Esc</b> bırak</p>
</div>`;

// ---------- Kutu ve duvardaki kazımalar ----------
const KAPAK_ACIK = -1.75;

// Oyun baştan kurar ki masaya gelirken de görünsün.
export function kutuKur(THREE, sahne) {
  const EN = 0.46, BOY = 0.17, DERIN = 0.28, K = 0.02;
  const ahsap = new THREE.MeshLambertMaterial({ color: 0x6b4526 });
  const demir = new THREE.MeshPhongMaterial({ color: 0x45413c, specular: 0x6b6458, shininess: 22 });
  const tunc = new THREE.MeshPhongMaterial({ color: 0xa87433, specular: 0xffdf9a, shininess: 40 });
  const kutu = new THREE.Group();
  kutu.name = 'kilitli-kutu';
  kutu.position.set(YER.x, YER.y, YER.z);
  const ekle = (ust, en, boy, derin, malzeme, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(en, boy, derin), malzeme);
    m.position.set(x, y, z);
    ust.add(m);
    return m;
  };
  ekle(kutu, EN, K, DERIN, ahsap, 0, K / 2, 0);
  for (const s of [-1, 1]) {
    ekle(kutu, EN, BOY, K, ahsap, 0, BOY / 2, s * (DERIN - K) / 2);
    ekle(kutu, K, BOY, DERIN - 2 * K, ahsap, s * (EN - K) / 2, BOY / 2, 0);
  }
  const kapak = new THREE.Group(); // menteşesi arkada
  kapak.position.set(0, BOY, -DERIN / 2);
  ekle(kapak, EN + 0.02, 0.035, DERIN + 0.02, ahsap, 0, 0.0175, DERIN / 2);
  for (const x of [-0.19, 0.19]) ekle(kapak, 0.035, 0.042, DERIN + 0.028, demir, x, 0.0175, DERIN / 2);
  kutu.add(kapak);

  // Önündeki kilit: demir plaka, üç tunç hane
  const kilit = new THREE.Group();
  kutu.add(kilit);
  ekle(kilit, 0.31, 0.125, 0.02, demir, 0, 0.09, DERIN / 2 + 0.01);
  const rakamlar = Array.from({ length: 10 }, (_, i) => rakam(THREE, i));
  const haneler = [-0.095, 0, 0.095].map((x) => {
    ekle(kilit, 0.086, 0.1, 0.012, tunc, x, 0.09, DERIN / 2 + 0.024);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.072, 0.086), new THREE.MeshBasicMaterial({ map: rakamlar[0] }));
    m.position.set(x, 0.09, DERIN / 2 + 0.032);
    kilit.add(m);
    return m;
  });
  const cerceve = new THREE.Mesh(new THREE.PlaneGeometry(0.092, 0.106), new THREE.MeshBasicMaterial({ color: 0xffb52e }));
  cerceve.position.set(0, 0.09, DERIN / 2 + 0.031);
  cerceve.visible = false;
  kilit.add(cerceve);

  const kazima = new THREE.Mesh(
    new THREE.PlaneGeometry(KAZIMA.en, KAZIMA.boy),
    new THREE.MeshBasicMaterial({ map: kazimaDokusu(THREE), transparent: true, depthWrite: false }),
  );
  kazima.position.set(KAZIMA.x, KAZIMA.y, KAZIMA.z);
  sahne.add(kutu, kazima);

  const kayit = { sayi: [0, 0, 0], sure: 0, acilan: 0 }; // bırakıp dönünce kaldığı yerden sürer
  kutu.userData = { haneler, rakamlar, kapak, cerceve, kilit, kayit };
  return {
    kutu,
    // acik: set alındı. Kapalıyken baştan başlar.
    ayarla(acik) {
      kapak.rotation.x = acik ? KAPAK_ACIK : 0;
      if (acik) return;
      Object.assign(kayit, { sayi: [0, 0, 0], sure: 0, acilan: 0 });
      haneler.forEach((h) => { h.material.map = rakamlar[0]; });
    },
  };
}

function doku(THREE, tuval) {
  const d = new THREE.CanvasTexture(tuval);
  d.colorSpace = THREE.SRGBColorSpace;
  d.anisotropy = 4;
  return d;
}

function rakam(THREE, i) {
  const t = document.createElement('canvas');
  t.width = 108; t.height = 128;
  const c = t.getContext('2d');
  c.fillStyle = '#f0dfb6'; c.fillRect(0, 0, 108, 128);
  c.fillStyle = '#2b160b'; c.font = 'bold 112px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(i, 54, 70);
  return doku(THREE, t);
}

// Taşa kazınmış yazı: koyu oyuk, altında ışık vuran kenar
function kazimaDokusu(THREE) {
  const t = document.createElement('canvas');
  t.width = 1280; t.height = 800;
  const c = t.getContext('2d');
  const g = c.createRadialGradient(640, 400, 120, 640, 400, 640);
  g.addColorStop(0, 'rgba(18,13,9,.62)'); g.addColorStop(.7, 'rgba(18,13,9,.45)'); g.addColorStop(1, 'rgba(18,13,9,0)');
  c.fillStyle = g; c.fillRect(0, 0, 1280, 800);
  c.textBaseline = 'middle';
  const kazi = (metin, x, y, yazi, renk) => {
    c.font = yazi;
    c.fillStyle = '#000'; c.fillText(metin, x - 3, y - 3);
    c.fillStyle = renk; c.fillText(metin, x, y);
  };
  DENEMELER.forEach(([sayilar, sonuc], i) => {
    const y = 130 + i * 180;
    kazi(sayilar, 40, y, 'bold 128px Georgia, serif', '#f0dcb4');
    kazi(sonuc, 390, y, 'bold 54px Georgia, serif', '#dcc8a2');
  });
  return doku(THREE, t);
}

// Sesler kodla üretilir, dosya istemez
function sesKur() {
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
    acildi() { vur(0.05, 200, 80, 0.25, 0.6); vur(0.3, 700, 650, 0.4, 0.2); },
    kapat() { b.close().catch(() => {}); },
  };
}
