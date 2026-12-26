// Kapı kırma: mancınık taşının düştüğü anda kapıya vur, gürültün duyulmasın.
// Gösterge yeşile her geldiğinde taş düşmez; ıslık yoksa beklemek gerekir.
// Kamerayı, kapıyı (hedef) ve oyuncuyu oyun verir, bitince eski hâline de oyun getirir.

import { soyle } from '../oyun/konusma.js';
import { ipucuMetni } from '../oyun/durum.js';

// ---------- Zorluk ayarı ----------
const ARALIK = 1.5;     // göstergenin yeşile iki gelişi arasındaki süre (sn). Küçülürse gösterge hızlanır.
const TOLERANS = 0.15;  // taştan bu kadar önce ya da sonra vurmak isabettir (sn). Yeşil alan buna göre çizilir.
const DARALMA = 0.7;     // her isabetten sonra yeşil alan bu oranla küçülür. 1 yazılırsa küçülmez.
const SESSIZ_ORAN = 0.4; // göstergenin yeşile geldiği ama taşın düşmediği geçişlerin oranı. 0 yazılırsa hep düşer.
const EN_COK_SESSIZ = 2; // art arda en çok bu kadar sessiz geçiş olur
const GEREKEN_ISABET = 2;
const ISKA_HAKKI = 2;   // bu kadarıncı ıskada yakalanırsın

const SONUC_BEKLEME = 1.1; // kapı kırılınca ya da yakalanınca sahnenin ekranda kaldığı süre
const ISLIK = 0.7;         // taşın düşmeden önce duyulduğu ve görüldüğü süre

const tasAni = (k) => (k + 0.5) * ARALIK;
// Gösterge (0..1) bir aralıkta barı bir kez geçer, tam taş anında ortadadır.
function gostergeYeri(t) {
  const f = (t / ARALIK) % 2;
  return f <= 1 ? f : 2 - f;
}

export default function baslat({ kap, iptal, THREE, kamera, grup, hedef, oyuncu, herKare }) {
  return new Promise((bitir) => {
    kap.innerHTML = ARAYUZ;
    const al = (ad) => kap.querySelector(`.kk-${ad}`);
    const tepki = sahneTepkisi({ THREE, kamera, grup, hedef, oyuncu });
    const ses = sesKur();

    let baslangic = performance.now(), gizlendi = null;
    let isabet = 0, iska = 0, sonuc = null, sonucAni = 0, bitti = false;
    let kilit = ARALIK;   // bundan önceki basışlar sayılmaz: ilk taş yalnız dinlemek için
    let sesliTas = -1;    // sesi sıraya konan son taş
    let dusenTas = -1;    // yere düşen son taş
    let yaziBitis = ARALIK;
    // k. geçişte taş düşüyor mu? İlk geçişte hep düşer ki oyuncu ıslığı ve çarpmayı tanısın.
    const taslar = [true];
    function tasVar(k) {
      while (taslar.length <= k) {
        const hepSessiz = taslar.length >= EN_COK_SESSIZ && !taslar.slice(-EN_COK_SESSIZ).includes(true);
        taslar.push(hepSessiz || Math.random() >= SESSIZ_ORAN);
      }
      return taslar[k];
    }
    const tolerans = () => TOLERANS * DARALMA ** isabet;
    const zaman = () => (performance.now() - baslangic) / 1000;

    function yazi(metin, renk, t, sure) {
      al('yazi').textContent = metin;
      al('yazi').style.color = renk;
      yaziBitis = t + sure;
    }
    function sayaclar() {
      const percinler = (dolu, toplam) => Array.from({ length: toplam }, (_, i) => `<i${i < dolu ? ' class="dolu"' : ''}></i>`).join('');
      al('isabet').innerHTML = percinler(isabet, GEREKEN_ISABET);
      al('iska').innerHTML = percinler(iska, ISKA_HAKKI);
    }

    function vur() {
      const t = zaman();
      if (sonuc || gizlendi !== null || t < kilit) return;
      const k = Math.floor(t / ARALIK);
      const isabetli = tasVar(k) && Math.abs(t - tasAni(k)) <= tolerans();
      kilit = Math.max((k + 1) * ARALIK, t + 0.5); // aynı taşta ikinci basış sayılmaz
      if (isabetli) isabet++; else iska++;
      ses.vurus(isabetli);
      tepki.vur(t, isabetli);
      izGoster(gostergeYeri(t), isabetli);
      sayaclar();
      if (isabet < GEREKEN_ISABET) yesiliCiz();

      if (isabet === GEREKEN_ISABET) {
        sonuc = 'basarili';
        yazi('Kapı kırıldı!', '#b9e58c', t, 9);
        tepki.kapiyiKir(t);
      } else if (iska === ISKA_HAKKI) {
        sonuc = 'basarisiz';
        yazi('Gardiyanlar geldi!', '#ff9b7a', t, 9);
        ses.kosma();
      } else if (isabetli) {
        yazi('Kapı gevşedi, sesi kimse duymadı.', '#b9e58c', t, 2);
      } else {
        yazi(tasVar(k) ? 'Gardiyan: “Bu ne?”' : 'Taş düşmedi, sesin duyuldu! Gardiyan: “Bu ne?”', '#ff9b7a', t, 2.5);
        if (!soyle('Bu ne?', 0.35)) ses.gardiyan(); // ses dosyası yoksa kodla üretilen
      }
      if (sonuc) sonucAni = t;
    }

    function yesiliCiz() {
      al('yesil').style.width = `${(2 * tolerans() / ARALIK) * 100}%`;
    }

    function barSars() {
      al('bar').animate([
        { transform: 'translateY(5px)', filter: 'brightness(1.7)' },
        { transform: 'translateY(-3px)', offset: 0.35 },
        { transform: 'none', filter: 'none' },
      ], 260);
    }

    function izGoster(yer, isabetli) {
      const iz = al('iz');
      iz.style.left = `${yer * 100}%`;
      iz.style.background = isabetli ? '#fff' : '#ff5a3c';
      iz.getAnimations().forEach((a) => a.cancel());
      iz.animate([{ opacity: 1 }, { opacity: 0 }], 900);
    }

    function ilerle(dt) {
      if (gizlendi !== null) return;
      const t = zaman();

      if (!sonuc) {
        // Sıradaki taşın sesini önceden, tam düşeceği ana koy
        const k = Math.max(sesliTas + 1, Math.ceil(t / ARALIK - 0.5));
        const kalan = tasAni(k) - t;
        if (kalan <= ISLIK + 0.1) { if (tasVar(k)) ses.tas(kalan); sesliTas = k; }
        const dusmus = Math.floor(t / ARALIK - 0.5);
        if (dusmus > dusenTas) {
          dusenTas = dusmus;
          if (tasVar(dusmus)) { tepki.tasDustu(tasAni(dusmus)); barSars(); }
        }
        tepki.tasiUcur(tasVar(dusmus + 1) ? 1 - (tasAni(dusmus + 1) - t) / ISLIK : 0);
        al('gosterge').style.left = `${gostergeYeri(t) * 100}%`;
        al('gosterge').style.opacity = t < kilit ? 0.45 : 1;
      }
      if (t > yaziBitis) {
        // Islığı duyamayan da ne yapacağını bilsin
        const s = Math.floor(t / ARALIK - 0.5) + 1;
        const yaklasti = !sonuc && t >= kilit && tasAni(s) - t < ISLIK;
        al('yazi').textContent = !yaklasti ? '' : ipucuMetni(tasVar(s) ? 'Taş geliyor! Tam yeşilde vur.' : 'Islık yok, vurma. Bekle.');
        al('yazi').style.color = yaklasti && tasVar(s) ? '#ffd98a' : '';
      }
      tepki.ilerle(t, dt);
      if (sonuc && !bitti && t - sonucAni > SONUC_BEKLEME) { bitti = true; bitir(sonuc); }
    }

    // Sekme arkadayken ana oyun gibi bu da durur.
    function gorunurluk() {
      if (document.hidden) {
        gizlendi ??= performance.now();
        ses.taslariSustur();
      } else if (gizlendi !== null) {
        baslangic += performance.now() - gizlendi;
        gizlendi = null;
        sesliTas = dusenTas;
      }
    }

    addEventListener('keydown', (olay) => {
      if (olay.code !== 'KeyE' && olay.code !== 'Space') return;
      olay.preventDefault();
      if (!olay.repeat) vur();
    }, { signal: iptal });
    kap.addEventListener('pointerdown', (olay) => { if (olay.button === 0) vur(); }, { signal: iptal });
    document.addEventListener('visibilitychange', gorunurluk, { signal: iptal });
    iptal.addEventListener('abort', () => ses.kapat(), { once: true });

    yesiliCiz();
    al('yazi').textContent = ipucuMetni('Islığı dinle: ıslık varsa taş geliyor.');
    sayaclar();
    herKare(ilerle);
  });
}

const ARAYUZ = `
<style>
  .kk-alt { position: absolute; left: 50%; bottom: 4%; transform: translateX(-50%); width: min(90%, 48em); text-align: center; pointer-events: none; }
  .kk-yazi { min-height: 1.5em; margin-bottom: .6em; font-size: 1.2em; font-weight: 700; }
  .kk-satir { display: grid; grid-template-columns: 5em 1fr 5em; gap: 1em; align-items: center; }
  .kk-sayac { padding: .35em 0 .45em; background: linear-gradient(#4a4640, #25221f); border: 2px solid #171412; border-radius: 5px; box-shadow: inset 0 1px #8b8378, 0 3px 8px #000a; }
  .kk-sayac i { display: inline-block; width: .8em; height: .8em; margin: .25em .2em 0; border-radius: 50%; background: #14110f; box-shadow: inset 0 2px 3px #000, 0 1px #6d665c; }
  .kk-isabet .dolu { background: radial-gradient(circle at 35% 30%, #e6ffc2, #7cc043 55%, #3f7a1c); box-shadow: 0 0 .6em #8fd052; }
  .kk-iska .dolu { background: radial-gradient(circle at 35% 30%, #ffe0c9, #ff5a36 55%, #96210c); box-shadow: 0 0 .6em #ff6a45; }

  /* Demir çerçeve ve iki ucundaki perçinler */
  .kk-bar { position: relative; padding: .5em 1.7em; border: 2px solid #171412; border-radius: 6px; box-shadow: inset 0 1px #9a9184, inset 0 -2px 3px #000a, 0 4px 12px #000b;
    background: radial-gradient(circle at .85em 50%, #b5ab9c 0 .14em, #57504a .3em, #191614 .36em, #0000 .4em), radial-gradient(circle at calc(100% - .85em) 50%, #b5ab9c 0 .14em, #57504a .3em, #191614 .36em, #0000 .4em), linear-gradient(#575149, #2b2723 60%, #35302b); }
  /* Ahşap yuva: tahta ekleri ve damarlar */
  .kk-yuva { position: relative; height: 1.7em; box-shadow: inset 0 3px 7px #000c, 0 0 0 2px #14100d;
    background: repeating-linear-gradient(90deg, #0000 0 calc(12.5% - 2px), #1d0f06 calc(12.5% - 2px) 12.5%), repeating-linear-gradient(1deg, #0000 0 4px, #2a150855 4px 5px, #0000 5px 9px), linear-gradient(#7d4f29, #5b3619); }
  .kk-yesil { position: absolute; top: 0; bottom: 0; left: 50%; transform: translateX(-50%); transition: width .3s; background: linear-gradient(#a5dc62, #62a62e 45%, #437d1c); border: solid #e4ffb8; border-width: 0 2px; box-shadow: 0 0 .8em #8fd05299; box-sizing: border-box; }
  .kk-yesil::after { content: ''; position: absolute; top: 0; bottom: 0; left: 50%; width: 2px; margin-left: -1px; background: #f4ffe0; opacity: .75; }
  /* Gösterge: iki ucu sivri demir çubuk */
  .kk-gosterge { position: absolute; top: -.55em; bottom: -.55em; width: 1em; margin-left: -.5em; filter: drop-shadow(0 2px 2px #000); }
  .kk-gosterge::before { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, #fffbe9, #e9d6a6 50%, #9b8250); clip-path: polygon(0 0, 100% 0, 62% 24%, 62% 76%, 100% 100%, 0 100%, 38% 76%, 38% 24%); }
  .kk-iz { position: absolute; top: -.3em; bottom: -.3em; width: 6px; margin-left: -3px; opacity: 0; }
</style>
<div class="kk-alt">
  <div class="kk-yazi"></div>
  <div class="kk-satir">
    <div class="kk-sayac">Kapı<div class="kk-isabet"></div></div>
    <div class="kk-bar"><div class="kk-yuva"><div class="kk-yesil"></div><div class="kk-iz"></div><div class="kk-gosterge"></div></div></div>
    <div class="kk-sayac">Gürültü<div class="kk-iska"></div></div>
  </div>
  <div style="margin-top:.6em">Islık duyunca, taş tam düşerken vur: sol tık ya da E</div>
</div>`;

// ---------- Oyunun sahnesindeki tepkiler ----------
function sahneTepkisi({ THREE, kamera, grup, hedef, oyuncu }) {
  let sonVurus = -9, vurusGucu = 0, sonDusus = -9, isabet = 0, kirilma = null;

  // Kapının ortası ve oyuncunun durduğu yana bakan yönü (hedefin sıfır noktası menteşededir)
  const orta = new THREE.Box3().setFromObject(hedef).getCenter(new THREE.Vector3());
  const on = new THREE.Vector3(0, 0, 1).applyQuaternion(hedef.getWorldQuaternion(new THREE.Quaternion()));
  if (oyuncu.position.clone().sub(orta).dot(on) < 0) on.negate();
  const sag = new THREE.Vector3(0, 1, 0).cross(on);
  const nokta = (sagda, yukarida, onde) => new THREE.Vector3(orta.x, yukarida, orta.z).addScaledVector(sag, sagda).addScaledVector(on, onde);

  const kapiAcisi = hedef.rotation.y;
  const kameraYeri = nokta(2.5, 2.6, 3.5), kameraHedefi = nokta(0.1, 0.75, 0);
  const oyuncuYeri = nokta(0, oyuncu.position.y, 1.15);
  const yer = kamera.position.clone(); // sarsıntısız kamera yeri, kapının önüne kayar
  const bakis = kamera.getWorldDirection(new THREE.Vector3()).multiplyScalar(5).add(yer);
  oyuncu.rotation.y = Math.atan2(-on.x, -on.z);

  const tas = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55), new THREE.MeshLambertMaterial({ color: 0x5c554b }));
  tas.visible = false;
  grup.add(tas);

  return {
    vur(t, isabetli) {
      sonVurus = t;
      vurusGucu = isabetli ? 1 : 0.35;
      if (isabetli) isabet++;
    },
    kapiyiKir(t) { kirilma = t; },
    tasDustu(t) { sonDusus = t; },
    // oran: 0 taş göründü, 1 kapının ardında yere düştü
    tasiUcur(oran) {
      tas.visible = oran > 0 && oran < 1;
      tas.position.copy(nokta(-16 + 12 * oran, 9 - 8 * oran * oran, -34 + 26 * oran));
      tas.rotation.set(oran * 7, oran * 4, 0);
    },
    ilerle(t, dt) {
      const s = t - sonVurus;
      const titreme = Math.exp(-s * 9) * vurusGucu;
      const atilma = s < 0.07 ? s / 0.07 : Math.max(0, 1 - (s - 0.07) / 0.35); // hızlı ileri, yavaş geri

      // Her isabetten sonra kapı biraz aralık kalır, son isabette savrulup açılır.
      const acik = kirilma === null ? 0 : 1 - (1 - Math.min(1, (t - kirilma) / 0.35)) ** 3;
      const aralik = isabet * 0.2 + titreme * 0.15 * Math.abs(Math.cos(s * 40));
      hedef.rotation.y = kapiAcisi + THREE.MathUtils.lerp(aralik, Math.PI / 2.1, acik);

      oyuncu.position.copy(oyuncuYeri).addScaledVector(on, -0.7 * atilma);

      const yaklas = Math.min(1, 6 * dt);
      yer.lerp(kameraYeri, yaklas);
      bakis.lerp(kameraHedefi, yaklas);
      const sars = (Math.exp(-(t - sonDusus) * 5) + titreme) * 0.05;
      kamera.position.copy(yer).addScaledVector(on, -0.2 * atilma);
      kamera.position.x += Math.sin(t * 71) * sars;
      kamera.position.y += Math.cos(t * 83) * sars;
      kamera.lookAt(bakis);
    },
  };
}

// ---------- Sesler (dosya istemez, kodla üretilir) ----------
function sesKur() {
  const b = new AudioContext();
  b.resume().catch(() => {});
  const ana = b.createGain();
  ana.gain.value = 0.9;
  ana.connect(b.destination);
  let tasCikisi = null;

  const gurultu = b.createBuffer(1, b.sampleRate * 2, b.sampleRate);
  const v = gurultu.getChannelData(0);
  for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1;

  function zarf(an, tepe, giris, sonme, cikis) {
    const g = b.createGain();
    g.gain.setValueAtTime(0.0001, an);
    g.gain.exponentialRampToValueAtTime(tepe, an + giris);
    g.gain.exponentialRampToValueAtTime(0.0001, an + giris + sonme);
    g.connect(cikis);
    return g;
  }
  function ton(an, f1, f2, sure, tepe, cikis = ana) {
    const o = b.createOscillator();
    o.frequency.setValueAtTime(f1, an);
    o.frequency.exponentialRampToValueAtTime(f2, an + sure * 0.6);
    o.connect(zarf(an, tepe, 0.004, sure, cikis));
    o.start(an); o.stop(an + sure + 0.05);
  }
  function hisirti(an, tur, f1, f2, q, giris, sonme, tepe, cikis = ana) {
    const k = b.createBufferSource(), s = b.createBiquadFilter();
    k.buffer = gurultu; k.loop = true;
    s.type = tur; s.Q.value = q;
    s.frequency.setValueAtTime(f1, an);
    s.frequency.exponentialRampToValueAtTime(f2, an + giris + sonme);
    k.connect(s).connect(zarf(an, tepe, giris, sonme, cikis));
    k.start(an, Math.random()); k.stop(an + giris + sonme + 0.05);
  }

  return {
    // kalan: taşın düşmesine kaç saniye var. Hoparlör gecikmesi düşülür ki ses göstergeyle aynı anda duyulsun.
    tas(kalan) {
      const gecikme = Math.min(0.25, (b.outputLatency || 0) + b.baseLatency);
      const an = b.currentTime + Math.max(0, kalan - gecikme);
      tasCikisi = b.createGain();
      tasCikisi.connect(ana);
      const islik = Math.min(ISLIK, an - b.currentTime);
      if (islik > 0.1) hisirti(an - islik, 'bandpass', 1500, 380, 5, islik * 0.9, islik * 0.1, 0.35, tasCikisi);
      ton(an, 105, 34, 1.0, 0.9, tasCikisi);
      hisirti(an, 'lowpass', 900, 90, 0.7, 0.004, 0.75, 0.8, tasCikisi);
      hisirti(an + 0.12, 'bandpass', 2200, 700, 1, 0.05, 0.6, 0.07, tasCikisi);
    },
    taslariSustur() { tasCikisi?.disconnect(); },
    vurus(isabetli) {
      const an = b.currentTime;
      ton(an, 170, 58, 0.28, 0.6);
      hisirti(an, 'bandpass', 900, 350, 1.2, 0.003, 0.16, 0.6);
      if (isabetli) for (const g of [0.03, 0.08, 0.15]) hisirti(an + g, 'highpass', 2400, 1500, 1, 0.002, 0.05, 0.22);
      else for (let i = 1; i < 4; i++) ton(an + i * 0.17, 210, 120, 0.25, 0.3 / i); // boşlukta yankılanır
    },
    gardiyan() { // uzaktan, boğuk iki hece: "Bu ne?"
      const an = b.currentTime + 0.35;
      for (const [g, sure, p1, p2, f1, f2] of [[0, 0.2, 135, 115, 300, 800], [0.26, 0.42, 125, 190, 500, 1750]]) {
        const o = b.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(p1, an + g);
        o.frequency.linearRampToValueAtTime(p2, an + g + sure);
        for (const [f, guc] of [[f1, 1.1], [f2, 0.5]]) {
          const s = b.createBiquadFilter();
          s.type = 'bandpass'; s.frequency.value = f; s.Q.value = 5;
          o.connect(s).connect(zarf(an + g, guc, 0.05, sure, ana));
        }
        o.start(an + g); o.stop(an + g + sure + 0.1);
      }
    },
    kosma() {
      for (let i = 0; i < 9; i++) hisirti(b.currentTime + 0.1 + i * 0.13, 'bandpass', 420, 180, 1.5, 0.004, 0.09, 0.15 + i * 0.05);
    },
    kapat() { b.close().catch(() => {}); },
  };
}
