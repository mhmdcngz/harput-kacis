// Şifreli kilit: kız kardeşin söylediği sırayı aklında tut, kilidi tık tık çevir.
// Doğru tıkta kilit parlar, bir perçin yanar ve tok bir ses çıkar. Yanlışta başa döner, cümle altyazı olarak yeniden çıkar.
// Kamerayı, kapıyı (hedef) ve oyuncuyu oyun verir, bitince eski hâline de oyun getirir.

import { KONUSMA } from '../oyun/metinler.js';
import { ipucuMetni } from '../oyun/durum.js';
import { soyle, kalanSoz } from '../oyun/konusma.js';

// ---------- Ayar ----------
// 1: sağa bir tık, -1: sola bir tık. Cümleleri oyun/metinler.js'te, sıra durum.sifre'de.
const SIRALAR = [
  [1, 1, -1, 1, 1, 1],    // iki sağa, bir sola, üç sağa
  [-1, 1, 1, 1, -1, -1],  // bir sola, üç sağa, iki sola
  [1, 1, 1, -1, -1, 1],   // üç sağa, iki sola, bir sağa
];
const YANLIS_HAKKI = 3;     // bu kadarıncı yanlışta yakalanırsın
const TIK = Math.PI / 6;    // bir tıkta dönen açı
const ILK_BEKLEME = 0.5;    // kamera yaklaşırken basılan tuş sayılmaz (sn)
const DONUS_SURESI = 0.75;  // yanlıştan sonra kilidin başa dönmesi (sn)
const SONUC_BEKLEME = 1.3;  // sonuçtan sonra sahnenin ekranda kaldığı süre (sn)

const TUSLAR = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 };
const KILIT_ADI = 'sifreli-kilit';
const KILIT_Y = 1.17, KAPI_YUZU = 0.085; // kilidin kapıdaki yeri: yerden yükseklik, kapı ortasından öne

export default function baslat({ kap, durum, iptal, THREE, kamera, hedef, oyuncu, herKare }) {
  return new Promise((bitir) => {
    const no = SIRALAR[durum?.sifre] ? durum.sifre : 0;
    const sira = SIRALAR[no], cumle = KONUSMA.sifre[no];
    kap.innerHTML = ARAYUZ;
    const al = (ad) => kap.querySelector(`.sf-${ad}`);
    const kilit = hedef.getObjectByName(KILIT_ADI) ?? kilitTak(THREE, hedef);
    const { kadran, lambalar, hale, kadranMalzemesi, surgu } = kilit.userData;
    const ses = sesKur();
    oyuncu.visible = false; // kilide oyuncunun gözünden bakılır

    let t = 0, adim = 0, yanlis = 0, sonuc = null, sonucAni = 0, bitti = false;
    let aci = 0, hedefAci = 0, hiz = 0; // kadranın açısı, sağa artı
    let donus = null;                   // başa dönerken: { bas, aci }
    let dogruAni = -9, yanlisAni = -9;

    // Kamera kilidin tam karşısına, biraz yukarıdan
    kilit.updateWorldMatrix(true, false);
    const orta = kilit.getWorldPosition(new THREE.Vector3());
    const kameraYeri = kilit.localToWorld(new THREE.Vector3(0.1, 0.1, 0.92));
    const bakisYeri = orta.clone().add(new THREE.Vector3(0, -0.07, 0));
    const yer = kamera.position.clone();
    const bakis = kamera.getWorldDirection(new THREE.Vector3()).multiplyScalar(3).add(yer);
    const kapiAcisi = hedef.rotation.y;

    function yazi(metin, renk = '') {
      al('yazi').textContent = metin;
      al('yazi').style.color = renk;
    }
    function sayac() {
      al('yanlis').innerHTML = Array.from({ length: YANLIS_HAKKI }, (_, i) => `<i${i < yanlis ? ' class="dolu"' : ''}></i>`).join('');
    }

    // Cümleyi sesiyle yeniden söyletir; söz sürerken yeniden başlamaz. Kilit olduğu yerde kalır.
    let sozBitis = -9;
    function dinle() {
      if (sonuc || t < sozBitis || kalanSoz() > 0) return;
      sozBitis = t + 1; // ses başlayana kadar ikinci basış sayılmasın
      soyle(cumle.soz);
      yazi(`${cumle.kim}: “${cumle.soz}”`);
    }

    function cevir(yon) {
      if (sonuc || donus || t < ILK_BEKLEME) return;
      hedefAci += yon * TIK;
      al(yon > 0 ? 'sag' : 'sol').animate([{ transform: 'scale(1.18)' }, { transform: 'none' }], 160);
      if (sira[adim] === yon) {
        adim++;
        dogruAni = t;
        ses.dogru(adim);
        if (yanlis === 0 || adim > 1) yazi('');
        if (adim < sira.length) return;
        sonuc = 'basarili';
        sonucAni = t;
        yazi('Kilit açıldı!', '#b9e58c');
        ses.acildi();
        return;
      }
      yanlis++;
      yanlisAni = t;
      ses.yanlis();
      sayac();
      if (yanlis === YANLIS_HAKKI) {
        sonuc = 'basarisiz';
        sonucAni = t;
        yazi('Gardiyanlar kilidin sesini duydu!', '#ff9b7a');
        ses.kosma();
        return;
      }
      donus = { bas: t + 0.22, aci: hedefAci };
      adim = 0;
      yazi(`${cumle.kim}: “${cumle.soz}”`);
    }

    function ilerle(dt) {
      t += dt;
      if (donus) { // yanlış tık görünsün, sonra zembereği boşalmış gibi başa dönsün
        const k = Math.min(1, Math.max(0, (t - donus.bas) / DONUS_SURESI));
        if (k > 0) { hedefAci = donus.aci * (1 - k) ** 3; aci = hedefAci; hiz = 0; }
        if (k === 1) donus = null;
      }
      // Tık: sert yay, yerine otururken hafif titrer
      for (let i = 0; i < 4; i++) {
        hiz += ((hedefAci - aci) * 1500 - hiz * 48) * (dt / 4);
        hiz = Math.max(-40, Math.min(40, hiz));
        aci += hiz * (dt / 4);
      }
      kadran.rotation.z = -aci;

      const parla = Math.exp(-(t - dogruAni) * 5), kizar = Math.exp(-(t - yanlisAni) * 3.5);
      const acildi = sonuc === 'basarili' ? 1 : 0;
      hale.material.color.setHex(kizar > parla ? 0xff3a14 : 0xffb545);
      hale.material.opacity = Math.max(parla, kizar, acildi * 0.7) * 0.9;
      kadranMalzemesi.emissive.setHex(kizar > parla ? 0xa01c04 : 0xb06a10).multiplyScalar(Math.max(parla, kizar) * 0.7);
      lambalar.forEach((l, i) => l.material.color.setHex(i < adim ? 0xffc24a : LAMBA_SONUK));

      // Açılınca sürgü çekilir, kapı aralanır
      const a = acildi ? Math.min(1, (t - sonucAni) / 0.35) : 0;
      surgu.position.x = surgu.userData.x - 0.1 * a;
      const k = acildi ? Math.min(1, Math.max(0, (t - sonucAni - 0.45) / 0.8)) : 0;
      hedef.rotation.y = kapiAcisi + 0.45 * k * k * (3 - 2 * k);

      const yaklas = 1 - Math.exp(-7 * dt);
      yer.lerp(kameraYeri, yaklas);
      bakis.lerp(bakisYeri, yaklas);
      kamera.position.copy(yer);
      kamera.position.x += Math.sin(t * 73) * kizar * 0.008;
      kamera.position.y += Math.cos(t * 87) * kizar * 0.008;
      kamera.lookAt(bakis);
      if (sonuc && !bitti && t - sonucAni > SONUC_BEKLEME) { bitti = true; bitir(sonuc); }
    }

    addEventListener('keydown', (olay) => {
      if (olay.code === 'KeyR' && !olay.repeat && !olay.ctrlKey && !olay.metaKey && !olay.altKey) return dinle();
      const yon = TUSLAR[olay.code];
      if (!yon) return;
      olay.preventDefault();
      if (!olay.repeat && !olay.ctrlKey && !olay.metaKey && !olay.altKey) cevir(yon);
    }, { signal: iptal });
    al('dinle').addEventListener('pointerdown', dinle, { signal: iptal });
    al('sol').addEventListener('pointerdown', () => cevir(-1), { signal: iptal });
    al('sag').addEventListener('pointerdown', () => cevir(1), { signal: iptal });
    iptal.addEventListener('abort', () => {
      ses.kapat();
      hale.material.opacity = 0;
      kadranMalzemesi.emissive.setHex(0);
      lambalar.forEach((l) => l.material.color.setHex(LAMBA_SONUK));
    }, { once: true });

    sayac();
    yazi(ipucuMetni('Kız kardeşinin söylediği sırayla çevir.'));
    herKare(ilerle);
  });
}

const ARAYUZ = `
<style>
  .sf-alt { position: absolute; left: 50%; bottom: 4%; transform: translateX(-50%); width: min(92%, 50em); text-align: center; pointer-events: none; }
  .sf-yazi { min-height: 2.6em; display: grid; align-items: end; margin-bottom: .7em; font-size: 1.2em; font-weight: 700; }
  .sf-satir { display: flex; justify-content: center; align-items: stretch; gap: 1em; }
  .sf-satir > * { padding: .35em .9em .45em; color: inherit; font: inherit; text-shadow: inherit; background: linear-gradient(#4a4640, #25221f); border: 2px solid #171412; border-radius: 5px; box-shadow: inset 0 1px #8b8378, 0 3px 8px #000a; }
  .sf-satir button { min-width: 8.5em; pointer-events: auto; cursor: pointer; }
  .sf-satir button b { color: #f2c66d; }
  .sf-yanlis i { display: inline-block; width: .8em; height: .8em; margin: .1em .2em 0; border-radius: 50%; background: #14110f; box-shadow: inset 0 2px 3px #000, 0 1px #6d665c; }
  .sf-yanlis .dolu { background: radial-gradient(circle at 35% 30%, #ffe0c9, #ff5a36 55%, #96210c); box-shadow: 0 0 .6em #ff6a45; }
</style>
<div class="sf-alt">
  <div class="sf-yazi" role="status"></div>
  <div class="sf-satir">
    <button class="sf-sol" tabindex="-1"><b>←</b> ya da <b>A</b><br>Sola bir tık</button>
    <div>Yanlış<div class="sf-yanlis"></div></div>
    <button class="sf-sag" tabindex="-1"><b>→</b> ya da <b>D</b><br>Sağa bir tık</button>
    <button class="sf-dinle" tabindex="-1"><b>R</b><br>Yeniden dinle</button>
  </div>
</div>`;

// ---------- Kilidin kendisi ----------
const LAMBA_SONUK = 0x1b1512;

// Kilidi kapının ortasına takar; kapıyla birlikte döner. Oyun baştan takar ki kapıya gelirken de görünsün.
export function kilitTak(THREE, kapi) {
  const demir = new THREE.MeshPhongMaterial({ color: 0x4b4640, specular: 0x6b6458, shininess: 22, flatShading: true });
  const koyu = new THREE.MeshPhongMaterial({ color: 0x1d1a18, specular: 0x333333, shininess: 12 });
  const tunc = new THREE.MeshPhongMaterial({ color: 0xa87433, specular: 0xffdf9a, shininess: 48 });
  const parlak = new THREE.MeshPhongMaterial({ color: 0xf2dfa8, specular: 0xfff0c0, shininess: 70, emissive: 0x4a3a18 });

  const kilit = new THREE.Group();
  kilit.name = KILIT_ADI;
  kilit.position.set(0.6, KILIT_Y, KAPI_YUZU);
  const ekle = (ust, geo, malzeme, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, malzeme);
    m.position.set(x, y, z);
    ust.add(m);
    return m;
  };
  const disk = (r0, r1, kalin, kenar) => new THREE.CylinderGeometry(r1, r0, kalin, kenar).rotateX(Math.PI / 2);

  // Sekiz köşeli demir plaka, üstünde sabit ibre
  ekle(kilit, disk(0.262, 0.25, 0.03, 8).rotateZ(Math.PI / 8), demir, 0, 0, 0.015);
  ekle(kilit, disk(0.168, 0.168, 0.02, 40), koyu, 0, 0, 0.032);
  ekle(kilit, new THREE.ConeGeometry(0.018, 0.04, 3).rotateZ(Math.PI).scale(1, 1, 0.5), parlak, 0, 0.187, 0.04);
  // Yan taraftaki sürgü
  ekle(kilit, new THREE.BoxGeometry(0.1, 0.1, 0.05), demir, 0.29, 0, 0.025);
  const surgu = ekle(kilit, new THREE.BoxGeometry(0.22, 0.05, 0.026), koyu, 0.37, 0, 0.03);
  surgu.userData.x = surgu.position.x;
  // Altı lamba perçin: her doğru tıkta biri yanar
  const lambalar = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * (1.18 + 0.64 * (i / 5)), x = Math.cos(a) * 0.206, y = Math.sin(a) * 0.206;
    ekle(kilit, disk(0.019, 0.017, 0.014, 14), tunc, x, y, 0.034);
    lambalar.push(ekle(kilit, new THREE.SphereGeometry(0.013, 12, 8), new THREE.MeshBasicMaterial({ color: LAMBA_SONUK, fog: false }), x, y, 0.041));
  }

  // Dönen tunç kadran: basamaklı gövde, on iki diş, bir parlak çizgi ve tutamak
  const kadran = new THREE.Group();
  kadran.position.z = 0.042;
  kilit.add(kadran);
  const govde = new THREE.LatheGeometry([[0, 0.05], [0.05, 0.05], [0.058, 0.042], [0.105, 0.042], [0.112, 0.034], [0.142, 0.03], [0.15, 0.022], [0.15, 0]].map(([r, z]) => new THREE.Vector2(r, z)), 48).rotateX(Math.PI / 2);
  tunc.side = THREE.DoubleSide;
  ekle(kadran, govde, tunc);
  for (let i = 0; i < 12; i++) {
    const a = i * TIK, s = Math.sin(a), c = Math.cos(a);
    ekle(kadran, new THREE.BoxGeometry(0.03, 0.02, 0.026).translate(0, 0.152, 0.012).rotateZ(-a), tunc);
    if (i) ekle(kadran, new THREE.BoxGeometry(0.005, i % 3 ? 0.018 : 0.028, 0.004), koyu, s * 0.127, c * 0.127, 0.033).rotation.z = -a;
  }
  ekle(kadran, new THREE.BoxGeometry(0.014, 0.05, 0.008), parlak, 0, 0.122, 0.037);
  // Tutamak: ortada iki kollu, ucu yuvarlak demir
  ekle(kadran, new THREE.CapsuleGeometry(0.017, 0.15, 5, 12), demir, 0, 0, 0.07);
  ekle(kadran, new THREE.SphereGeometry(0.024, 14, 10), parlak, 0, 0.082, 0.072);
  ekle(kadran, new THREE.SphereGeometry(0.021, 14, 10), demir, 0, -0.082, 0.072);
  ekle(kadran, disk(0.034, 0.028, 0.03, 20), tunc, 0, 0, 0.075);

  // Parlama: kadranın çevresinde ışıklı halka
  const tuval = document.createElement('canvas');
  tuval.width = tuval.height = 128;
  const c = tuval.getContext('2d'), g = c.createRadialGradient(64, 64, 20, 64, 64, 64);
  for (const [k, v] of [[0, 0], [0.35, 0.25], [0.5, 1], [0.62, 0.45], [1, 0]]) g.addColorStop(k, `rgba(255,255,255,${v})`);
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  const hale = ekle(kilit, new THREE.PlaneGeometry(0.56, 0.56), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(tuval), transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }), 0, 0, 0.066);

  kilit.userData = { kadran, lambalar, hale, kadranMalzemesi: tunc, surgu };
  kapi.add(kilit);
  return kilit;
}

// ---------- Sesler (dosya istemez, kodla üretilir) ----------
// Tarayıcı ses bağlamı açamazsa oyun sessiz sürer
function sesKur() {
  try { return sesleriKur(); } catch { return new Proxy({}, { get: () => () => {} }); }
}
function sesleriKur() {
  const b = new AudioContext();
  b.resume().catch(() => {});
  const gurultu = b.createBuffer(1, b.sampleRate, b.sampleRate);
  const v = gurultu.getChannelData(0);
  for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1;

  function zarf(an, tepe, sure) {
    const g = b.createGain();
    g.gain.setValueAtTime(0.0001, an);
    g.gain.exponentialRampToValueAtTime(tepe, an + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, an + sure);
    g.connect(b.destination);
    return g;
  }
  function ton(gecikme, f1, f2, sure, tepe, tur = 'sine') {
    const an = b.currentTime + gecikme, o = b.createOscillator();
    o.type = tur;
    o.frequency.setValueAtTime(f1, an);
    o.frequency.exponentialRampToValueAtTime(f2, an + sure);
    o.connect(zarf(an, tepe, sure));
    o.start(an); o.stop(an + sure + 0.02);
  }
  function hisirti(gecikme, frekans, q, sure, tepe) {
    const an = b.currentTime + gecikme, k = b.createBufferSource(), s = b.createBiquadFilter();
    k.buffer = gurultu;
    s.type = 'bandpass'; s.frequency.value = frekans; s.Q.value = q;
    k.connect(s).connect(zarf(an, tepe, sure));
    k.start(an, Math.random() * 0.5, sure + 0.02);
  }

  return {
    // Tok bir tık ve ince bir çınlama; ilerledikçe hafif tizleşir
    dogru(kacinci) {
      hisirti(0, 2600, 3, 0.05, 0.7);
      ton(0.01, 230, 120, 0.12, 0.45);
      ton(0.03, 620 * 1.06 ** kacinci, 600 * 1.06 ** kacinci, 0.4, 0.16, 'triangle');
    },
    // Boğuk demir çarpması, ardından boşalan zemberek
    yanlis() {
      hisirti(0, 700, 1.5, 0.16, 1);
      ton(0, 130, 55, 0.35, 0.6, 'sawtooth');
      for (let i = 0; i < 9; i++) hisirti(0.24 + i * i * 0.0085, 3000, 5, 0.03, 0.3);
    },
    acildi() {
      hisirti(0.12, 500, 1.5, 0.3, 1);
      ton(0.12, 110, 60, 0.4, 0.7, 'triangle');
      hisirti(0.34, 1500, 2, 0.09, 0.8);
      ton(0.36, 85, 45, 0.4, 0.7, 'triangle');
    },
    kosma() { for (let i = 0; i < 9; i++) hisirti(0.35 + i * 0.12, 300, 1.5, 0.09, 0.25 + i * 0.07); },
    kapat() { b.close().catch(() => {}); },
  };
}
