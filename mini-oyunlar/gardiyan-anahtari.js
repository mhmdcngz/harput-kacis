// Gardiyanın anahtarı: mahkûm gardiyanı demirliğe yaslamışken E'ye art arda basıp anahtarı çek.
// Gardiyan çırpınınca anahtar geri kayar. Mahkûmun gücü biterse gardiyan kurtulur.
// Kamerayı, gardiyanı (hedef) ve oyuncuyu oyun verir, bitince eski hâline de oyun getirir.

// ---------- Zorluk ayarı ----------
const CEKIS = 0.05;          // her basışta anahtarın geldiği yol (1 = tamamı). Büyürse kolaylaşır.
const KAYMA = 0.05;          // gardiyan sakinken saniyede geri kayan yol
const CIRPINMA_KAYMASI = 0.36; // gardiyan çırpınırken saniyede geri kayan yol
const CIRPINMA = 0.9;        // bir çırpınmanın süresi (sn)
const SAKIN = [1.6, 2.6];    // iki çırpınma arasındaki en kısa ve en uzun süre (sn)
const UYARI = 0.35;          // çırpınmadan önce gardiyanın gerildiği süre (sn)
const MAHKUM_GUCU = 20;      // mahkûm gardiyanı kaç saniye tutabilir. İlk basışta saymaya başlar.

const SONUC_BEKLEME = 1.3;   // sonuç belli olunca sahnenin ekranda kaldığı süre

export default function baslat({ kap, iptal, THREE, kamera, grup, hedef, oyuncu, herKare }) {
  return new Promise((bitir) => {
    kap.innerHTML = ARAYUZ;
    const al = (ad) => kap.querySelector(`.ga-${ad}`);
    const sahne = bogusmaSahnesi({ THREE, kamera, grup, hedef, oyuncu });
    const ses = sesKur();
    const rastgeleSakin = () => SAKIN[0] + Math.random() * (SAKIN[1] - SAKIN[0]);

    let yol = 0;                    // anahtarın geldiği yol, 0..1
    let guc = MAHKUM_GUCU;
    let basladi = false;
    let evre = 'sakin', evreKalan = rastgeleSakin();
    let sonuc = null, sonucSuresi = 0, bitti = false;

    function yazi(metin, renk = '') {
      al('yazi').textContent = metin;
      al('yazi').style.color = renk;
    }

    function cek() {
      if (sonuc) return;
      if (!basladi) { basladi = true; yazi('Çek!'); }
      yol = Math.min(1, yol + CEKIS);
      sahne.cek();
      ses.sakirti();
      if (yol === 1) {
        sonuc = 'basarili';
        yazi('Anahtar sende!', '#b9e58c');
        ses.kopma();
      }
    }

    function evreDegistir() {
      if (evre === 'sakin') {
        evre = 'uyari'; evreKalan = UYARI;
      } else if (evre === 'uyari') {
        evre = 'cirpinma'; evreKalan = CIRPINMA;
        yazi('Gardiyan çırpınıyor, bırakma!', '#ff9b7a');
        ses.homurtu();
      } else {
        evre = 'sakin'; evreKalan = rastgeleSakin();
        yazi('Çek!');
      }
    }

    function ilerle(dt) {
      if (basladi && !sonuc) {
        evreKalan -= dt;
        if (evreKalan <= 0) evreDegistir();
        yol = Math.max(0, yol - (evre === 'cirpinma' ? CIRPINMA_KAYMASI : KAYMA) * dt);
        guc = Math.max(0, guc - dt);
        if (guc === 0) {
          sonuc = 'basarisiz';
          yazi('Mahkûmun gücü bitti, gardiyan kurtuldu!', '#ff9b7a');
          ses.dusme();
        }
      }
      al('dolu').style.width = al('anahtar').style.left = `${yol * 100}%`;
      al('guc').style.width = `${(guc / MAHKUM_GUCU) * 100}%`;
      al('gucu').classList.toggle('az', guc < MAHKUM_GUCU * 0.3);
      al('bar').classList.toggle('sarsil', evre === 'cirpinma' && !sonuc);
      sahne.ilerle(dt, yol, evre, sonuc);

      if (!sonuc) return;
      sonucSuresi += dt;
      if (!bitti && sonucSuresi > SONUC_BEKLEME) { bitti = true; bitir(sonuc); }
    }

    addEventListener('keydown', (olay) => {
      if (olay.code !== 'KeyE' && olay.code !== 'Space') return;
      olay.preventDefault();
      if (!olay.repeat) cek(); // basılı tutmak sayılmaz
    }, { signal: iptal });
    kap.addEventListener('pointerdown', (olay) => { if (olay.button === 0) cek(); }, { signal: iptal });
    iptal.addEventListener('abort', () => { sahne.geriAl(); ses.kapat(); }, { once: true });

    yazi('Anahtar gardiyanın kemerinde. E\'ye art arda bas!');
    herKare(ilerle);
  });
}

const ARAYUZ = `
<style>
  .ga-alt { position: absolute; left: 50%; bottom: 4%; transform: translateX(-50%); width: min(88%, 34em); text-align: center; pointer-events: none; }
  .ga-yazi { min-height: 1.5em; margin-bottom: .7em; font-size: 1.2em; font-weight: 700; }
  /* Demir çerçeve, içinde anahtarın geldiği yol */
  .ga-bar { padding: .4em; background: linear-gradient(#575149, #2b2723 60%, #35302b); border: 2px solid #171412; border-radius: 6px; box-shadow: inset 0 1px #9a9184, 0 4px 12px #000b; }
  .ga-yuva { position: relative; height: 1.4em; background: #17110c; box-shadow: inset 0 3px 7px #000; }
  .ga-dolu { height: 100%; width: 0; background: linear-gradient(#ffe39a, #dca032 50%, #97651a); }
  .ga-anahtar { position: absolute; top: 50%; left: 0; width: 2.6em; transform: translate(-50%, -50%); filter: drop-shadow(0 2px 2px #000); }
  .ga-bar.sarsil { animation: ga-sars .12s linear infinite; }
  .ga-bar.sarsil .ga-dolu { background: linear-gradient(#ff9d7c, #d9482a 50%, #8c2411); }
  @keyframes ga-sars { 25% { transform: translate(-3px, 1px); } 75% { transform: translate(3px, -1px); } }
  .ga-gucu { display: flex; align-items: center; gap: .7em; margin-top: .6em; white-space: nowrap; }
  .ga-gucyuva { flex: 1; height: .5em; background: #17110c; border: 1px solid #6d665c; border-radius: 3px; overflow: hidden; }
  .ga-guc { height: 100%; background: #b9ad98; }
  .ga-gucu.az { color: #ff9b7a; }
  .ga-gucu.az .ga-guc { background: #ff5a36; }
</style>
<div class="ga-alt">
  <div class="ga-yazi" role="status"></div>
  <div class="ga-bar"><div class="ga-yuva">
    <div class="ga-dolu"></div>
    <svg class="ga-anahtar" viewBox="0 0 52 24" fill="none" stroke="#fff3c4" stroke-width="5"><circle cx="11" cy="12" r="7"/><path d="M18 12h30M36 12v9M45 12v9"/></svg>
  </div></div>
  <div class="ga-gucu">Mahkûmun gücü<div class="ga-gucyuva"><div class="ga-guc"></div></div></div>
</div>`;

// ---------- 3D sahne ----------
function bogusmaSahnesi({ THREE, kamera, grup, hedef, oyuncu }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ilk = hedef.position.clone(); // gardiyanın ayaklarının altı; demirlik onun +z yanında
  const nokta = (x, y, z) => V(ilk.x + x, ilk.y + y, ilk.z + z);
  oyuncu.visible = false; // hücrenin içinden, kendi gözümüzden bakılır

  // Mahkûm mini oyuna verilmiyor: gardiyanın hemen arkasındaki nesne odur. Bulunamazsa onsuz sürer.
  const mahkum = hedef.parent?.children
    .filter((n) => n !== hedef && n !== oyuncu && n !== grup && n.visible
      && Math.abs(n.position.x - ilk.x) < 0.3 && ilk.z - n.position.z > 0.3 && ilk.z - n.position.z < 1)[0];
  const mahkumIlk = mahkum && { konum: mahkum.position.clone(), donus: mahkum.quaternion.clone() };

  function kutu(ust, [en, boy, derinlik], renk, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(en, boy, derinlik), new THREE.MeshLambertMaterial({ color: renk }));
    m.position.set(x, y, z);
    ust.add(m);
    return m;
  }

  // Gardiyanla birlikte sallanan parçalar
  const ustu = new THREE.Group();
  grup.add(ustu);
  // Yüz, miğfer ve kemer yalnız kutu hâlinde; gerçek model gelince eklenmez.
  if (hedef.children.some((n) => n.geometry?.type === 'BoxGeometry')) {
    kutu(ustu, [0.64, 0.2, 0.64], 0x59606a, 0, 1.74);
    kutu(ustu, [0.46, 0.26, 0.03], 0xd6a077, 0, 1.5, 0.3);
    for (const x of [-0.11, 0.11]) kutu(ustu, [0.07, 0.06, 0.02], 0x1b1210, x, 1.55, 0.32);
    kutu(ustu, [0.2, 0.05, 0.02], 0x4a1410, 0, 1.42, 0.32);
    kutu(ustu, [0.64, 0.1, 0.64], 0x3a2413, 0, 0.95);
  }
  // Mahkûmun gardiyanın boynuna doladığı kol
  const boyunKolu = new THREE.Group();
  grup.add(boyunKolu);
  kutu(boyunKolu, [0.74, 0.12, 0.1], 0xc99a6b, -0.03, 1.3, 0.35);
  kutu(boyunKolu, [0.12, 0.13, 0.85], 0xb08d57, -0.37, 1.3, -0.03);

  // Anahtar: sıfır noktası halkası, dişleri -y yönünde
  const altin = new THREE.MeshLambertMaterial({ color: 0xffd34d, emissive: 0x8a5a08 });
  const anahtar = new THREE.Group();
  const parca = (geo, x, y) => { const m = new THREE.Mesh(geo, altin); m.position.set(x, y, 0); anahtar.add(m); };
  parca(new THREE.TorusGeometry(0.045, 0.014, 8, 20), 0, 0);
  parca(new THREE.CylinderGeometry(0.013, 0.013, 0.2, 8), 0, -0.145);
  parca(new THREE.BoxGeometry(0.06, 0.022, 0.018), 0.035, -0.19);
  parca(new THREE.BoxGeometry(0.05, 0.022, 0.018), 0.03, -0.232);
  grup.add(anahtar);

  // Kemerden anahtara uzanan zincir
  const demir = new THREE.MeshLambertMaterial({ color: 0xaab2bb, emissive: 0x24282c });
  const halkaGeo = new THREE.TorusGeometry(0.02, 0.006, 6, 12);
  const halkalar = Array.from({ length: 16 }, () => {
    const h = new THREE.Mesh(halkaGeo, demir);
    h.scale.y = 1.5;
    grup.add(h);
    return h;
  });

  // Bizim kolumuz: sıfır noktası avuç, kol +z yönünde geriye uzanır
  const kol = new THREE.Group();
  kutu(kol, [0.1, 0.1, 0.13], 0xd49b73, 0, 0, 0.03);
  // Oyuncu modelinin bej keten gömleği: geriye doğru genişleyen kol ve kıvrılmış ağzı
  const keten = new THREE.MeshLambertMaterial({ color: 0xc2ab86 });
  const silindir = (r1, r2, boy, z) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, boy, 14), keten);
    m.rotation.x = -Math.PI / 2; // üst ucu ele bakar
    m.position.z = z;
    kol.add(m);
  };
  silindir(0.062, 0.1, 1.1, 0.64);
  silindir(0.074, 0.074, 0.05, 0.11);
  for (const y of [-0.035, 0, 0.035]) kutu(kol, [0.035, 0.028, 0.09], 0xc48a62, -0.05, y, -0.05);
  grup.add(kol);

  const kameraYeri = nokta(-0.5, 1.72, 1.95), kameraHedefi = nokta(0.02, 1.12, 0.2);
  const yer = kamera.position.clone();
  const bakis = kamera.getWorldDirection(V(0, 0, 0)).multiplyScalar(3).add(yer);
  // El iki demirin arasından geçer: yan yeri (0.1) hep aynı kalır.
  const elUzak = nokta(0.1, 0.94, 0.44), elYakin = nokta(0.1, 1.12, 1.02), elBizde = nokta(-0.12, 1.36, 1.3);
  const dirsek = nokta(0.42, 0.72, 2.1);
  const el = elUzak.clone(), elHedefi = V(0, 0, 0), kemer = V(0, 0, 0), arac = V(0, 0, 0), asagi = V(0, -1, 0);

  let t = 0, asilma = 0, siddet = 0, sonucT = 0;

  function gardiyaniKoy(x, y, z, egimX, egimZ) {
    hedef.position.copy(nokta(x, y, z));
    hedef.rotation.set(egimX, 0, egimZ);
    ustu.position.copy(hedef.position);
    ustu.rotation.copy(hedef.rotation);
  }
  function mahkumuKoy(x, z, egimX, donusY) {
    if (!mahkum) return;
    mahkum.position.set(mahkumIlk.konum.x + x, mahkumIlk.konum.y, mahkumIlk.konum.z + z);
    mahkum.rotation.set(egimX, donusY, 0);
  }

  return {
    cek() { asilma = 1; },
    ilerle(dt, yol, evre, sonuc) {
      t += dt;
      asilma *= Math.exp(-dt * 11);
      const istenen = sonuc ? 0 : { sakin: 0.12, uyari: 0.4, cirpinma: 1 }[evre];
      siddet += (istenen - siddet) * (1 - Math.exp(-dt * 14));
      const salinim = Math.sin(t * 23) * siddet;
      if (sonuc) sonucT += dt;

      if (sonuc === 'basarili') {
        // Gardiyan yana yığılır (oyunun onu bıraktığı yere), mahkûm koridordan kaçar.
        const p = Math.min(1, sonucT / 0.8), k = p * p;
        gardiyaniKoy(1.3 * k, 0.3 * k, 0.05 * k, 0, (Math.PI / 2) * k);
        mahkumuKoy(-0.25 - Math.max(0, sonucT - 0.25) * 5, -0.2 * p, 0, -Math.PI / 2 * p);
      } else if (sonuc === 'basarisiz') {
        // Gardiyan mahkûmu geriye savurur ve demirlikten uzaklaşır.
        const k = 1 - (1 - Math.min(1, sonucT / 0.45)) ** 3;
        gardiyaniKoy(0, 0, -0.45 * k, -0.12 * Math.sin(k * Math.PI), 0);
        mahkumuKoy(-0.25 - 0.5 * k, -1 * k, -0.7 * k, 0);
      } else {
        // Çekince gardiyan demirliğe yapışır, çırpınınca sağa sola savrulur.
        gardiyaniKoy(salinim * 0.045, 0, 0.03 * asilma - 0.05 * siddet * Math.abs(Math.sin(t * 11)), 0, -salinim * 0.05);
        mahkumuKoy(-0.25 + salinim * 0.03, 0.12 + 0.03 * Math.sin(t * 9) * siddet, 0.06, 0);
      }
      boyunKolu.visible = !sonuc;
      boyunKolu.position.copy(ustu.position);
      boyunKolu.rotation.copy(ustu.rotation);

      // El ve anahtar
      if (sonuc === 'basarili') elHedefi.copy(elBizde);
      else {
        elHedefi.lerpVectors(elUzak, elYakin, yol);
        elHedefi.z += 0.07 * asilma;
        elHedefi.y += salinim * 0.02;
      }
      el.lerp(elHedefi, 1 - Math.exp(-dt * (sonuc ? 7 : 20)));
      kol.position.copy(el);
      kol.lookAt(dirsek); // nesnelerde lookAt +z yönünü çevirir
      const birakti = sonuc === 'basarisiz'; // anahtar elden kaçar, gardiyanla gider
      kemer.set(0.1, 0.95, 0.33).applyEuler(hedef.rotation).add(hedef.position);
      if (birakti) {
        anahtar.position.lerp(arac.copy(kemer).add(V(0, -0.1, 0.02)), 1 - Math.exp(-dt * 16));
        anahtar.quaternion.identity();
      } else {
        anahtar.position.copy(el).add(V(-0.05, -0.01, -0.09));
        // Çekilirken dişleri bize bakar, alınınca elde dik ve görünür durur.
        if (sonuc) anahtar.rotation.set(0, 0, Math.min(1, sonucT * 3) * 2.6);
        else anahtar.quaternion.setFromUnitVectors(asagi, arac.set(-0.75, -0.55, 0.35).normalize());
      }

      // Zincir yol uzadıkça gerilir, anahtar kopunca kemerde kalmaz
      halkalar.forEach((h, i) => {
        h.visible = sonuc !== 'basarili';
        const p = i / (halkalar.length - 1);
        h.position.lerpVectors(kemer, anahtar.position, p);
        h.position.y -= Math.sin(p * Math.PI) * 0.1 * (1 - yol) * (1 - 0.6 * asilma);
        h.rotation.set(Math.PI / 2, i % 2 ? Math.PI / 2 : 0, 0);
      });

      const yaklas = 1 - Math.exp(-dt * 6);
      yer.lerp(kameraYeri, yaklas);
      bakis.lerp(kameraHedefi, yaklas);
      kamera.position.copy(yer);
      kamera.position.x += salinim * 0.012;
      kamera.position.z += 0.025 * asilma;
      kamera.lookAt(bakis);
    },
    // Gardiyanı ve oyuncuyu oyun geri koyar, mahkûmu biz oynattığımız için biz.
    geriAl() {
      if (!mahkum) return;
      mahkum.position.copy(mahkumIlk.konum);
      mahkum.quaternion.copy(mahkumIlk.donus);
    },
  };
}

// ---------- Sesler (dosya istemez, kodla üretilir) ----------
function sesKur() {
  const b = new AudioContext();
  b.resume().catch(() => {});
  const gurultu = b.createBuffer(1, b.sampleRate, b.sampleRate);
  const v = gurultu.getChannelData(0);
  for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1;

  function zarf(an, tepe, giris, sonme) {
    const g = b.createGain();
    g.gain.setValueAtTime(0.0001, an);
    g.gain.exponentialRampToValueAtTime(tepe, an + giris);
    g.gain.exponentialRampToValueAtTime(0.0001, an + giris + sonme);
    g.connect(b.destination);
    return g;
  }
  function ton(an, f1, f2, sure, tepe, tur = 'sine') {
    const o = b.createOscillator();
    o.type = tur;
    o.frequency.setValueAtTime(f1, an);
    o.frequency.exponentialRampToValueAtTime(f2, an + sure);
    o.connect(zarf(an, tepe, 0.004, sure));
    o.start(an); o.stop(an + sure + 0.05);
  }
  function hisirti(an, frekans, q, sure, tepe) {
    const k = b.createBufferSource(), s = b.createBiquadFilter();
    k.buffer = gurultu;
    s.type = 'bandpass'; s.frequency.value = frekans; s.Q.value = q;
    k.connect(s).connect(zarf(an, tepe, 0.003, sure));
    k.start(an, Math.random() * 0.5); k.stop(an + sure + 0.05);
  }

  return {
    sakirti() { // zincir
      for (let i = 0; i < 3; i++) hisirti(b.currentTime + i * 0.028, 3200 + Math.random() * 2600, 9, 0.05, 0.4);
    },
    homurtu() {
      const an = b.currentTime, o = b.createOscillator(), s = b.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(95, an);
      o.frequency.linearRampToValueAtTime(150, an + 0.2);
      o.frequency.linearRampToValueAtTime(80, an + 0.6);
      s.type = 'bandpass'; s.frequency.value = 480; s.Q.value = 2.5;
      o.connect(s).connect(zarf(an, 0.5, 0.06, 0.6));
      o.start(an); o.stop(an + 0.75);
    },
    kopma() {
      const an = b.currentTime;
      hisirti(an, 2400, 1.5, 0.12, 0.7);
      ton(an + 0.05, 1900, 1850, 0.5, 0.18);
      ton(an + 0.12, 2850, 2800, 0.6, 0.12);
      ton(an + 0.55, 110, 45, 0.3, 0.6); // gardiyan yere düşer
    },
    dusme() { ton(b.currentTime + 0.1, 130, 42, 0.35, 0.7); hisirti(b.currentTime + 0.1, 500, 1, 0.2, 0.5); },
    kapat() { b.close().catch(() => {}); },
  };
}
