// Final (yalnız kurtarma yolu): 2. anahtar gizli geçide uyar ama kilit paslıdır. Gardiyanlar
// yetişmeden E basılı tutularak anahtar çevrilir. Kilit açılınca biter; kapının açılması, veda
// ve kapanması oyunun kendi sahnesidir (oyun/veda.js).
// Kamerayı, kapıyı (hedef) ve oyuncuyu oyun verir, bitince eski hâline de oyun getirir.
import { zeminY } from '../oyun/dunya.js';
import { kolTut } from './kol.js';
import { anahtarYap } from './anahtar.js';
import { ipucuMetni } from '../oyun/durum.js';

// ---------- Zorluk ayarı ----------
const CEVIRME = 3.4;        // kilidi açmak için E'nin basılı tutulacağı süre (sn). Büyürse zorlaşır.
const GERI_KAYMA = 0.4;     // E bırakılınca anahtar, dönme hızının bu oranıyla geri kayar
const GARDIYAN_HIZI = 3.1;  // m/sn. Büyürse zorlaşır.

const GARDIYAN_GIRIS = 1.2; // gardiyanlar sarnıca girer (sn)
const ANAHTAR_BOYU = 1.05;
const BILEK = [-0.55, 0.9];  // anahtar çevrilirken bileğin başı ve sonu (radyan)
const YAKALAMA = 1.3;       // gardiyan bu kadar yaklaşınca yakalar (m)

export default function baslat({ kap, iptal, THREE, kamera, grup, hedef, oyuncu, herKare, nesne }) {
  return new Promise((bitir) => {
    kap.innerHTML = ARAYUZ;
    const al = (ad) => kap.querySelector(`.fn-${ad}`);
    const ses = sesKur();
    const v = (x, y, z) => new THREE.Vector3(x, y, z);

    // Kapalı kapının ortası. Önü batı (-x).
    const orta = new THREE.Box3().setFromObject(hedef).getCenter(v(0, 0, 0));
    const taban = hedef.position.y; // sarnıcın zemini surlardan alçakta
    const yer = (dogu, guney, y = 0) => v(orta.x + dogu, taban + y, orta.z + guney);
    const kapaliAci = hedef.rotation.y;

    oyuncu.position.copy(yer(-0.74, -0.18)); // kilidin güneyinde, anahtarı kapatmasın
    oyuncu.rotation.set(0, Math.PI / 2, 0);
    const kardes = kardesiBul();
    const kardesYolu = [yer(-1.5, -1.2)];

    const gardiyanSonu = yer(-0.9, 1);
    const gardiyanlar = [0, 1, 2].map((i) => {
      const n = nesne('nobetci', [0.6, 1.8, 0.6], 0xc0392b);
      n.position.copy(yer(-16 - i * 1.2, [2.2, 3, 2.6][i])); // sarnıcın girişi
      n.position.y = zeminY(n.position.x, n.position.z);
      n.rotation.y = Math.PI / 2;
      n.visible = false;
      grup.add(n);
      // Sütunun güneyinden dolanıp önümüzü yarım daire gibi keserler
      return { n, yol: [yer(-3.4, 2.7 + i * 0.6), gardiyanSonu.clone().add(v(-0.3 - i * 0.5, 0, [0.4, 1.2, -0.8][i]))] };
    });
    const uzaklik = () => gardiyanlar[0].n.position.distanceTo(gardiyanSonu);
    const ilkUzaklik = uzaklik();

    // Anahtar başından tutulur, ön kol onunla aynı hizadadır; bilek döndükçe birlikte dönerler.
    const anahtar = anahtarYap(THREE);
    anahtar.scale.setScalar(ANAHTAR_BOYU);
    const kol = kolTut(THREE, oyuncu, 'Sol');
    const kapiYuzu = -0.075, kilitZ = -0.4, kilitY = 1.16;
    // Baş, dişler kapının içine girecek kadar geride (dişlerin gövdedeki yeri 0,2 ile 0,26 arası)
    const basYeri = yer(kapiYuzu - 0.2 * ANAHTAR_BOYU, kilitZ, kilitY), dirsekYonu = v(-0.3, -1, 0);
    const donusEkseni = v(1, 0, 0), elDonusu = new THREE.Quaternion();
    // -y (ön kol, anahtar) kapıya, +z (başparmak) yukarı
    const tutus = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(v(0, 0, -1), v(-1, 0, 0), v(0, 1, 0)));
    iptal.addEventListener('abort', () => kol.birak(), { once: true });
    grup.add(kilitYap());
    grup.add(anahtar);

    const isik = new THREE.PointLight(0xffb066, 12, 12); // sarnıç çok loş
    isik.position.copy(yer(-2.2, 1, 2.2));
    grup.add(isik);

    let t = 0, asama = 'cevir', asamaAni = 0; // cevir, acildi, yakalandi, bitti
    let donme = 0, basili = false, denendi = false, sonAdim = 0, sonTik = 0;
    const kameraYeri = kamera.position.clone();
    const kameraBakisi = kamera.getWorldDirection(v(0, 0, 0)).multiplyScalar(4).add(kameraYeri);

    function gec(yeni) { asama = yeni; asamaAni = t; }
    function yazi(metin, renk = '') {
      al('yazi').textContent = metin;
      al('yazi').style.color = renk;
    }

    // Kapıdaki demir kilit aynası ve anahtar deliği
    function kilitYap() {
      const k = new THREE.Group();
      const demir = new THREE.MeshLambertMaterial({ color: 0x4d4a47 }), koyu = new THREE.MeshBasicMaterial({ color: 0x070504 });
      const ekle = (geo, malzeme, x, y = 0, z = 0) => {
        const m = new THREE.Mesh(geo, malzeme);
        m.position.set(x, y, z);
        k.add(m);
        return m;
      };
      ekle(new THREE.BoxGeometry(0.012, 0.24, 0.17), demir, 0);
      for (const y of [-0.1, 0.1]) for (const z of [-0.065, 0.065]) ekle(new THREE.SphereGeometry(0.011, 10, 8), demir, -0.006, y, z);
      ekle(new THREE.CylinderGeometry(0.024, 0.024, 0.004, 20), koyu, -0.007).rotation.z = Math.PI / 2;
      ekle(new THREE.BoxGeometry(0.004, 0.075, 0.018), koyu, -0.007, -0.037);
      k.position.copy(yer(kapiYuzu - 0.006, kilitZ, kilitY));
      return k;
    }

    // Oyun kız kardeşi mini oyuna vermiyor: oyuncunun yakınındaki tek başka karakter odur.
    function kardesiBul() {
      const yakin = (n) => n.position.distanceTo(oyuncu.position);
      const bulunan = oyuncu.parent.children
        .filter((n) => n.isGroup && n.visible && ![oyuncu, hedef, grup].includes(n) && yakin(n) < 14)
        .sort((a, b) => yakin(a) - yakin(b))[0];
      if (!bulunan) {
        const yeni = nesne('kiz-kardes', [0.55, 1.6, 0.55], 0xe08bb5);
        yeni.position.copy(yer(-2.2, -1));
        grup.add(yeni);
        return yeni;
      }
      const konum = bulunan.position.clone(), donus = bulunan.quaternion.clone();
      iptal.addEventListener('abort', () => {
        bulunan.position.copy(konum);
        bulunan.quaternion.copy(donus);
      }, { once: true });
      return bulunan;
    }

    // Yoldaki sıradaki noktaya yürütür.
    function gotur(n, yol, hiz, dt) {
      if (!yol.length) return;
      const fark = yol[0].clone().sub(n.position).setY(0);
      const u = fark.length();
      if (u > 0.01) {
        n.position.addScaledVector(fark, Math.min(1, (hiz * dt) / u));
        n.position.y = zeminY(n.position.x, n.position.z);
        n.rotation.set(0, Math.atan2(fark.x, fark.z), 0);
      }
      if (u <= hiz * dt) yol.shift();
    }

    function kamerayiSur(dt) {
      // Önce anahtar ve kilit, gardiyanlar girince geniş açı
      const yakin = t < GARDIYAN_GIRIS;
      const k = Math.min(1, (yakin ? 6 : 3) * dt);
      kameraYeri.lerp(yakin ? yer(-0.95, -1.15, 1.6) : yer(-1.2, 5.3, 3.4), k);
      kameraBakisi.lerp(yakin ? yer(-0.27, -0.25, 1.17) : yer(-3.4, 1, 0.6), k);
      kamera.position.copy(kameraYeri);
      kamera.lookAt(kameraBakisi);
    }

    function ilerle(dt) {
      t += dt;
      const gecen = t - asamaAni;
      gotur(kardes, kardesYolu, 3, dt);
      if (!kardesYolu.length) kardes.rotation.set(0, -Math.PI / 2 + 0.4, 0); // gelenlere bakar

      if (asama === 'cevir') {
        if (basili) denendi = true;
        donme = Math.min(1, Math.max(0, donme + (basili ? dt : -dt * GERI_KAYMA) / CEVIRME));
        al('dugme').classList.toggle('basili', basili);
        ses.zorla(basili);
        if (basili && t - sonTik > 0.32) { sonTik = t; ses.tik(); }
        if (donme === 1) {
          ses.zorla(false);
          ses.kilit();
          al('alt').classList.remove('acik');
          yazi('Kilit açıldı!', '#b9e58c');
          gec('acildi');
        } else if (uzaklik() < YAKALAMA) {
          ses.zorla(false);
          al('alt').classList.remove('acik');
          yazi(denendi ? 'Yetişemedin, gardiyanlar geldi!' : ipucuMetni('Gardiyanlar geldi! Kilidi açmak için E\'ye basılı tut.', 'Gardiyanlar geldi!'), '#ff9b7a');
          oyuncu.rotation.set(0, -Math.PI / 2 + 0.5, 0);
          gec('yakalandi');
        }
      } else if (asama === 'acildi' && gecen > 0.6) {
        gec('bitti');
        bitir('basarili');
      } else if (asama === 'yakalandi' && gecen > 1.2) {
        gec('bitti');
        bitir('basarisiz');
      }

      if (asama === 'yakalandi') kol.birak();
      else {
        elDonusu.setFromAxisAngle(donusEkseni, BILEK[0] + (BILEK[1] - BILEK[0]) * donme).multiply(tutus);
        kol.kavra(basYeri, elDonusu, dirsekYonu, anahtar);
      }
      const zorlama = asama === 'cevir' && basili ? 0.012 : 0;
      hedef.rotation.y = kapaliAci + Math.sin(t * 45) * zorlama; // kapı zangırdar

      if (t > GARDIYAN_GIRIS) {
        if (!gardiyanlar[0].n.visible) {
          ses.bagir();
          if (asama === 'cevir') yazi(ipucuMetni('Gardiyanlar geliyor! E\'yi bırakma!', 'Gardiyanlar geliyor!'), '#ffd98a');
        }
        for (const { n, yol } of gardiyanlar) {
          n.visible = true;
          if (asama === 'cevir' || asama === 'acildi') gotur(n, yol, GARDIYAN_HIZI, dt);
        }
        const yakinlik = 1 - Math.min(1, Math.max(0, (uzaklik() - YAKALAMA) / (ilkUzaklik - YAKALAMA)));
        if (asama === 'cevir' && t - sonAdim > 0.14) { sonAdim = t; ses.adim(0.1 + 0.3 * yakinlik); }
        al('gardiyan').style.width = `${yakinlik * 100}%`;
      }
      al('kilit').style.width = `${donme * 100}%`;
      kamerayiSur(dt);
    }

    // Final E ile açıldığı için tuş hâlâ basılı olabilir: tekrar eden basış da sayılır.
    const tusMu = (olay) => olay.code === 'KeyE' || olay.code === 'Space';
    addEventListener('keydown', (olay) => { if (tusMu(olay)) { olay.preventDefault(); basili = true; } }, { signal: iptal });
    addEventListener('keyup', (olay) => { if (tusMu(olay)) basili = false; }, { signal: iptal });
    kap.addEventListener('pointerdown', (olay) => { if (olay.button === 0) basili = true; }, { signal: iptal });
    addEventListener('pointerup', () => { basili = false; }, { signal: iptal });
    addEventListener('blur', () => { basili = false; }, { signal: iptal });
    iptal.addEventListener('abort', () => ses.kapat(), { once: true });

    yazi(ipucuMetni('2. anahtar uydu ama kilit paslı! E\'ye basılı tut.', '2. anahtar uydu ama kilit paslı!'));
    al('alt').classList.add('acik');
    herKare(ilerle);
  });
}

const ARAYUZ = `
<style>
  .fn-yazi { position: absolute; left: 0; right: 0; bottom: 24%; text-align: center; font-size: 1.3em; font-weight: 700; }
  .fn-alt { position: absolute; left: 50%; bottom: 4%; transform: translateX(-50%); width: min(90%, 34em); opacity: 0; transition: opacity .2s; }
  .fn-alt.acik { opacity: 1; }
  .fn-satir { display: grid; grid-template-columns: 6em 1fr; gap: .8em; align-items: center; margin-top: .4em; }
  .fn-satir > span { text-align: right; }
  .fn-bar { height: .9em; padding: 3px; background: #14100d; border: 2px solid #575149; border-radius: 5px; box-shadow: 0 3px 8px #000a; }
  .fn-bar > div { width: 0; height: 100%; border-radius: 2px; }
  .fn-kilit { background: linear-gradient(#a5dc62, #437d1c); }
  .fn-gardiyan { background: linear-gradient(#ff8a5c, #96210c); }
  .fn-tus { text-align: center; }
  .fn-dugme { display: inline-block; min-width: 1.7em; margin-right: .3em; padding: .15em 0; font-weight: 700; color: #20160a; background: #f2c66d; border-radius: 6px; box-shadow: 0 4px #8a6420; text-shadow: none; }
  .fn-dugme.basili { transform: translateY(3px); box-shadow: 0 1px #8a6420; background: #b9e58c; }
</style>
<div class="fn-yazi" role="status"></div>
<div class="fn-alt">
  <div class="fn-tus"><b class="fn-dugme">E</b> basılı tut (ya da sol tık)</div>
  <div class="fn-satir"><span>Kilit</span><div class="fn-bar"><div class="fn-kilit"></div></div></div>
  <div class="fn-satir"><span>Gardiyanlar</span><div class="fn-bar"><div class="fn-gardiyan"></div></div></div>
</div>`;

// ---------- Sesler (dosya istemez, kodla üretilir) ----------
function sesKur() {
  const b = new AudioContext();
  b.resume().catch(() => {});
  const ana = b.createGain();
  ana.gain.value = 0.8;
  ana.connect(b.destination);

  const gurultu = b.createBuffer(1, b.sampleRate * 2, b.sampleRate);
  const ornek = gurultu.getChannelData(0);
  for (let i = 0; i < ornek.length; i++) ornek[i] = Math.random() * 2 - 1;

  function zarf(an, tepe, giris, sonme) {
    const g = b.createGain();
    g.gain.setValueAtTime(0.0001, an);
    g.gain.exponentialRampToValueAtTime(tepe, an + giris);
    g.gain.exponentialRampToValueAtTime(0.0001, an + giris + sonme);
    g.connect(ana);
    return g;
  }
  function ton(an, tur, f1, f2, giris, sonme, tepe) {
    const o = b.createOscillator();
    o.type = tur;
    o.frequency.setValueAtTime(f1, an);
    o.frequency.exponentialRampToValueAtTime(f2, an + giris + sonme);
    o.connect(zarf(an, tepe, giris, sonme));
    o.start(an); o.stop(an + giris + sonme + 0.05);
  }
  function hisirti(an, tur, f, sonme, tepe) {
    const k = b.createBufferSource(), s = b.createBiquadFilter();
    k.buffer = gurultu;
    s.type = tur; s.frequency.value = f;
    k.connect(s).connect(zarf(an, tepe, 0.004, sonme));
    k.start(an, Math.random()); k.stop(an + sonme + 0.05);
  }

  // Anahtar zorlanırken süren sürtünme
  const surtunme = b.createBufferSource(), suzgec = b.createBiquadFilter(), surtunmeSesi = b.createGain();
  surtunme.buffer = gurultu; surtunme.loop = true;
  suzgec.type = 'lowpass'; suzgec.frequency.value = 260;
  surtunmeSesi.gain.value = 0;
  surtunme.connect(suzgec).connect(surtunmeSesi).connect(ana);
  surtunme.start();

  return {
    kilit() {
      for (const g of [0, 0.18, 0.4]) { hisirti(b.currentTime + g, 'highpass', 2600, 0.05, 0.35); ton(b.currentTime + g, 'square', 900, 500, 0.002, 0.04, 0.06); }
    },
    tik() { hisirti(b.currentTime, 'highpass', 2200, 0.04, 0.2); ton(b.currentTime, 'square', 620, 380, 0.002, 0.03, 0.04); },
    zorla(acik) { surtunmeSesi.gain.setTargetAtTime(acik ? 0.7 : 0, b.currentTime, 0.05); },
    bagir() { // uzaktan iki hece: "Orada!"
      for (const [g, f1, f2, sure] of [[0, 150, 190, 0.18], [0.24, 210, 140, 0.4]]) ton(b.currentTime + g, 'sawtooth', f1, f2, 0.04, sure, 0.16);
    },
    adim(siddet) { hisirti(b.currentTime, 'bandpass', 380, 0.09, siddet); },
    kapat() { b.close().catch(() => {}); },
  };
}
