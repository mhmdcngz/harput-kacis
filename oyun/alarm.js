// Sürpriz kural: 3. anahtar (çilingir seti) alınınca davullar çalar, meşaleler yanar, kale uyanır.
// Nöbetçiler hızlanır, kale kapısının parmaklığı iner. Hâli hep durum.anahtar3'ten gelir (ayarla).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { boya, dunyaUV, tasMalzemesi, RENK } from './doku.js';
import { engeller, zeminY } from './dunya.js';
import { kalanSoz } from './konusma.js';

const HIZ = 1.35; // uyanık nöbetçinin hız çarpanı
const KAPI = { x: 46, z: -6.15, en: 2.6, boy: 2.5 }; // avlunun güney duvarındaki kale kapısı
// Alarmla yanan meşaleler: x, z, duvarın baktığı yön (x, z), yükseklik
const MESALELER = [
  [19.75, -19.85, 0, 1, 1.75], [21.3, -19.85, 0, 1, 1.75], // sönük kandilin iki yanı
  [22.15, -14.6, 1, 0], [22.15, -25.4, 1, 0], [32.6, -29.85, 0, 1], [42.4, -29.85, 0, 1], [49.85, -21.5, -1, 0], [49.85, -8.2, -1, 0],
  [44.1, -6.55, 0, -1], [47.9, -6.55, 0, -1], [33.6, -6.15, 0, -1], [24.6, -6.15, 0, -1],
  [52.85, -8.2, -1, 0], [60, -12.1, 0, -1], [68, -9.9, 0, 1], [76.15, -11.5, 1, 0], [74.15, -8.5, -1, 0], [85, -9.9, 0, 1], [93, -12.1, 0, -1], [101.85, -11.5, -1, 0],
].map(([x, z, nx, nz, y = 1.9]) => ({ x: x + nx * 0.16, z: z + nz * 0.16, y: y + (x < 22 ? zeminY(x, z + nz) : 0) }));

export class Alarm {
  constructor(sahne, gokIsigi, nobetciler) {
    Object.assign(this, { gokIsigi, nobetciler });
    this.asilHiz = nobetciler.map((n) => n.hiz);
    this.gok = gokIsigi.color.clone();
    this.yer = gokIsigi.groundColor.clone();
    this.davul = new Davul();
    this.guc = 0; // 0 uykuda, 1 uyanık
    this.t = 0;
    this.mesaleKur(sahne);
    this.kapiKur(sahne);
    this.yazi = document.createElement('div');
    this.yazi.id = 'alarm';
    this.yazi.innerHTML = '<h2>KALE UYANDI</h2><p>Davullar çalıyor. Nöbetçiler artık daha hızlı, kale kapısı kapanıyor.</p>';
    document.getElementById('arayuz').prepend(this.yazi);
    this.ayarla(false);
  }

  // Anahtar yerinden oynadığı an
  baslat() {
    this.ayarla(true);
    this.davul.vur();
    this.yaziyiGoster(true);
    this.sayac = setTimeout(() => this.yaziyiGoster(false), 5000);
  }

  yaziyiGoster(acik) {
    clearTimeout(this.sayac);
    this.yazi.classList.toggle('acik', acik);
  }

  // Kayıt noktasına dönünce ve yeni oyunda çağrılır
  ayarla(acik) {
    if (this.acik === acik) return;
    this.acik = acik;
    this.nobetciler.forEach((n, i) => { n.hiz = this.asilHiz[i] * (acik ? HIZ : 1); });
    this.parmaklik.position.y = KAPI.boy - 0.25;
    this.iniyor = false;
    this.hizY = 0;
    if (!acik) { this.guc = 0; this.yaziyiGoster(false); this.davul.dur(); }
  }

  get isikCarpani() { return 1 + 0.22 * this.guc; }

  // kip: oyunun hâli. Parmaklık inmeye başladığı karede true döner.
  guncelle(dt, kip, { x, z }) {
    this.t += dt;
    const t = this.t;
    if (this.acik) this.guc = Math.min(1, this.guc + dt / 0.9);
    this.davul.duzey(!this.acik || kip === 'ekran' || kip === 'son' ? 0 : kip === 'mini' ? 0.2 : kalanSoz() > 0 ? 0.35 : 1);

    // Ortam kızıllaşır; sarnıç yer altında, oraya az gelir
    const k = this.guc * (x > 102 ? 0.2 : 0.6 + 0.06 * Math.sin(t * 7.3) + 0.04 * Math.sin(t * 17));
    this.gokIsigi.color.copy(this.gok).lerp(KIZIL, k);
    this.gokIsigi.groundColor.copy(this.yer).lerp(KIZIL_YER, k);

    this.alev.visible = this.hale.visible = this.guc > 0;
    if (this.guc) {
      for (let i = 0; i < MESALELER.length; i++) {
        const m = MESALELER[i], s = this.guc * (0.9 + 0.16 * Math.sin(t * 11 + i * 1.9) + 0.09 * Math.sin(t * 23 + i));
        p.set(m.x, m.y + 0.1, m.z);
        for (let j = 0; j < 2; j++) this.alev.setMatrixAt(i * 2 + j, matris.compose(p, donus, olcek.set(j ? 0.05 : 0.09, s * (j ? 0.24 : 0.42), j ? 0.05 : 0.09)));
      }
      this.alev.instanceMatrix.needsUpdate = true;
      this.hale.material.opacity = this.guc * (0.42 + 0.05 * Math.sin(t * 9) + 0.03 * Math.sin(t * 19));
    }

    let basladi = false;
    if (this.acik && !this.iniyor && kip === 'oyna' && x > 40 && x < 50 && Math.hypot(x - KAPI.x, z - KAPI.z) < 14.5) {
      this.iniyor = basladi = true;
      this.davul.zincir();
    }
    if (this.iniyor && this.parmaklik.position.y > 0) {
      this.hizY += 3.4 * dt;
      this.parmaklik.position.y = Math.max(0, this.parmaklik.position.y - this.hizY * dt);
      if (!this.parmaklik.position.y) this.davul.carp();
    }
    return basladi;
  }

  mesaleKur(sahne) {
    const n = MESALELER.length;
    const sapGeo = mergeGeometries([
      boya(new THREE.CylinderGeometry(0.035, 0.025, 0.5, 6).translate(0, -0.2, 0), 0x54361f),
      boya(new THREE.CylinderGeometry(0.085, 0.05, 0.13, 7).translate(0, 0.06, 0), 0x30343a),
    ]);
    const sap = new THREE.InstancedMesh(sapGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), n);
    MESALELER.forEach((m, i) => sap.setMatrixAt(i, matris.makeTranslation(m.x, m.y, m.z)));
    const g = new THREE.LatheGeometry([[0, 0], [0.7, 0.08], [1, 0.25], [0.8, 0.5], [0.35, 0.78], [0, 1]].map(([u, v]) => new THREE.Vector2(u, v)), 8);
    this.alev = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false }), n * 2);
    for (let i = 0; i < n * 2; i++) this.alev.setColorAt(i, new THREE.Color(i % 2 ? 0xffc05a : 0xf0641c));
    this.alev.frustumCulled = sap.frustumCulled = false;

    const tuval = document.createElement('canvas');
    tuval.width = tuval.height = 64;
    const c = tuval.getContext('2d'), l = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    l.addColorStop(0, 'rgba(255,255,255,.8)'); l.addColorStop(0.35, 'rgba(255,255,255,.28)'); l.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = l; c.fillRect(0, 0, 64, 64);
    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.Float32BufferAttribute(MESALELER.flatMap((m) => [m.x, m.y + 0.25, m.z]), 3));
    this.hale = new THREE.Points(hg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(tuval), color: 0xff5a1a, size: 2.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.hale.frustumCulled = false;
    sahne.add(sap, this.alev, this.hale);
  }

  // Taş kapı kulesi, karanlık kemer içi ve yukarıdan inen demir parmaklık
  kapiKur(sahne) {
    const { x, z, en, boy } = KAPI, y = en / 2, tas = [];
    const kutu = (x0, y0, z0, x1, y1, z1, renk = RENK.surKoyu) => tas.push(boya(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), renk));
    for (const s of [-1, 1]) kutu(Math.min(x + s * y, x + s * (y + 0.75)), 0, z - 0.4, Math.max(x + s * y, x + s * (y + 0.75)), 4.7, z + 0.5);
    kutu(x - y, boy, z - 0.4, x + y, 4.7, z - 0.2); kutu(x - y, boy, z, x + y, 4.7, z + 0.5);
    kutu(x - y - 0.1, boy - 0.02, z - 0.46, x + y + 0.1, boy + 0.28, z - 0.2, RENK.surAcik);
    for (let i = 0; i < 4; i++) kutu(x - y - 0.7 + i * 1.12, 4.7, z - 0.4, x - y - 0.1 + i * 1.12, 5.2, z + 0.5);
    sahne.add(new THREE.Mesh(dunyaUV(mergeGeometries(tas)), tasMalzemesi));
    const ic = new THREE.Mesh(new THREE.PlaneGeometry(en, boy), new THREE.MeshBasicMaterial({ color: 0x07080c }));
    ic.position.set(x, boy / 2, z - 0.012);
    ic.rotation.y = Math.PI;
    const demir = [], cubuk = (w, h, d, dx, dy) => demir.push(new THREE.BoxGeometry(w, h, d).translate(dx, dy, 0));
    for (let i = 0; i < 9; i++) {
      const dx = -y + 0.13 + (i * (en - 0.26)) / 8;
      cubuk(0.07, boy - 0.1, 0.07, dx, boy / 2 + 0.05);
      demir.push(new THREE.ConeGeometry(0.06, 0.18, 4).rotateX(Math.PI).translate(dx, 0.09, 0));
    }
    for (let i = 0; i < 5; i++) cubuk(en, 0.08, 0.05, 0, 0.4 + i * 0.47);
    this.parmaklik = new THREE.Mesh(mergeGeometries(demir), new THREE.MeshLambertMaterial({ color: 0x565b66 }));
    this.parmaklik.position.set(x, 0, z - 0.1);
    sahne.add(ic, this.parmaklik);
    engeller.push({ x0: x - y - 0.75, x1: x + y + 0.75, z0: z - 0.4, z1: z, h: 3 });
  }
}
const KIZIL = new THREE.Color(0xff9a6a), KIZIL_YER = new THREE.Color(0x9a3a14);
const matris = new THREE.Matrix4(), donus = new THREE.Quaternion(), olcek = new THREE.Vector3(), p = new THREE.Vector3();

// ---------- Davul: ses dosyası yok, vuruşlar burada hesaplanır ----------
class Davul {
  // Bağlam ancak oyuncunun tuşuna basınca açılabilir; açılamazsa oyun sessiz sürer.
  hazirla() {
    if (this.ac) return true;
    try { this.ac = new AudioContext(); } catch { return false; }
    this.ana = this.ac.createGain();
    this.ana.gain.value = 0;
    this.ana.connect(this.ac.destination);
    return true;
  }

  ornek(sure, yaz) {
    const h = this.ac.sampleRate, tampon = this.ac.createBuffer(1, Math.round(h * sure), h);
    yaz(tampon.getChannelData(0), h);
    return tampon;
  }

  // Kös (güm) ve tek (tak) vuruşlarından 2,4 saniyelik mehter benzeri döngü
  dongu() {
    return this.ornek(2.4, (d, h) => {
      const vurus = (an, siddet, tiz) => {
        const bas = Math.round(an * h), sure = tiz ? 0.16 : 0.7;
        let faz = 0;
        for (let i = 0; i < sure * h; i++) {
          const t = i / h, f = tiz ? 210 + 90 * Math.exp(-t * 60) : 54 + 62 * Math.exp(-t * 26);
          faz += (2 * Math.PI * f) / h;
          const zarf = Math.exp(-t * (tiz ? 26 : 6.5)) * Math.min(1, t * 900);
          const deri = (Math.random() * 2 - 1) * Math.exp(-t * (tiz ? 70 : 110)) * (tiz ? 0.5 : 0.35);
          d[(bas + i) % d.length] += siddet * ((Math.sin(faz) + 0.35 * Math.sin(faz * 1.59)) * zarf * 0.62 + deri);
        }
      };
      for (const [an, s] of [[0, 1], [0.6, 0.72], [1.2, 1], [1.5, 0.6]]) vurus(an, s);
      for (const [an, s] of [[0.3, 0.26], [0.9, 0.34], [1.05, 0.22], [1.8, 0.4], [2.1, 0.34], [2.25, 0.26]]) vurus(an, s, true);
      for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * 1.2);
    });
  }

  vur() {
    if (!this.hazirla()) return;
    this.ac.resume().catch(() => {});
    this.dur();
    this.kaynak = this.ac.createBufferSource();
    this.kaynak.buffer = this.tampon ??= this.dongu();
    this.kaynak.loop = true;
    this.kaynak.connect(this.ana);
    this.kaynak.start();
    this.basladi = this.ac.currentTime;
  }

  // oran 0..1: ilk 5 saniye güçlü, sonra arkada
  duzey(oran) {
    if (!this.kaynak) return;
    const hedef = oran * (this.ac.currentTime - this.basladi < 5 ? 0.75 : 0.2);
    if (hedef === this.hedef) return;
    this.hedef = hedef;
    this.ana.gain.setTargetAtTime(hedef, this.ac.currentTime, hedef > 0.5 ? 0.02 : 0.25);
  }

  dur() {
    this.kaynak?.stop();
    this.kaynak = null;
    this.hedef = undefined;
    if (this.ac) { this.ana.gain.cancelScheduledValues(0); this.ana.gain.value = 0; }
  }

  tekSes(tampon, siddet) {
    const k = this.ac.createBufferSource(), g = this.ac.createGain();
    k.buffer = tampon; g.gain.value = siddet;
    k.connect(g).connect(this.ac.destination);
    k.start();
  }

  zincir() {
    if (!this.kaynak) return;
    this.tekSes(this.ornek(1, (d, h) => {
      for (let v = 0; v < 13; v++) for (let i = 0, b = Math.round(v * 0.075 * h); i < 0.05 * h && b + i < d.length; i++) {
        const t = i / h;
        d[b + i] += Math.exp(-t * 90) * (0.5 * Math.sin(t * 6.283 * (1900 + 240 * (v % 3))) + 0.5 * (Math.random() * 2 - 1));
      }
    }), 0.22);
  }

  carp() {
    if (!this.kaynak) return;
    this.tekSes(this.ornek(1.3, (d, h) => {
      for (let i = 0; i < d.length; i++) {
        const t = i / h;
        d[i] = 0.55 * Math.sin(6.283 * 62 * t) * Math.exp(-t * 7) + (Math.random() * 2 - 1) * 0.5 * Math.exp(-t * 35);
        for (const [f, s] of [[331, 5], [547, 6], [911, 8], [1430, 11]]) d[i] += 0.13 * Math.sin(6.283 * f * t) * Math.exp(-t * s);
      }
    }), 0.55);
  }
}
