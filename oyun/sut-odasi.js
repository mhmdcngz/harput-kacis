// "Kaç" yolunun ikinci şifresi: gediğin yanındaki küçük oda. Gedik molozla tıkanır, çıkış yerdeki kilitli kapaktır.
// Kapatmak için alttaki satırı false yap: "Kaç" yolu gedikten çıkılan eski hâliyle oynanır.
export const IKINCI_SIFRE = true;

import * as THREE from 'three';
import { engeller, tavanlar } from './dunya.js';
import { tasMalzemesi, RENK, boya, dunyaUV } from './doku.js';
import { kilitYap } from '../mini-oyunlar/harc-kilidi.js';

export const KAPAK_YERI = { x: 100.55, z: -11.95 };
export const METIN = {
  gedik: 'Taş duvarı yıktı ama gedik molozla doldu, buradan inilmez. Yandaki odaya bak!',
  gorev: 'Gediğin yanındaki odada kapağın kilidini aç',
  ipucu: 'Kapağın kilidine bak',
  son: 'Kapaktan inip surun dibinden tek başına çıktın. Kız kardeşin Harput Kalesi\'nde kaldı.',
};
// Oda: x0-x1 iç yüzler, z0 kuzey, z1 güney (kapı gediğe bakar)
const ODA = { x0: 99.25, x1: 101.85, z0: -14.2, z1: -10.35, h: 2.7 };
const KAPI = { x0: 99.6, x1: 101.55, h: 2.3 }; // geniş: kaplar dışarıdan da sayılsın
// Şifre 4-2-1: sayıları değiştirirsen mini-oyunlar/harc-kilidi.js'teki SIFRE de değişmeli
const GUGUMLER = [[99.62, -13.85], [100.14, -13.85], [100.66, -13.85], [101.18, -13.85]];
const CUVALLAR = [[101.54, -12.8], [101.54, -12.05]];
const SEPETLER = [[99.56, -12.6]];

export class SutOdasi {
  constructor(sahne) {
    this.engeller = [];
    this.grup = new THREE.Group();
    this.kapak = kapakYap();
    this.grup.add(this.kapak);
    sahne.add(this.grup);
    if (!IKINCI_SIFRE) { this.grup.visible = false; return; }

    const tas = (x0, x1, y0, y1, z0, z1, renk = RENK.sur) => this.grup.add(new THREE.Mesh(
      dunyaUV(boya(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), renk)), tasMalzemesi));
    const engel = (x0, x1, z0, z1, h, ek) => this.engeller.push({ x0, x1, z0, z1, h, ...ek });
    const { x0, x1, z0, z1, h } = ODA, k = 0.2;
    const duvar = (a, b, c, d) => { tas(a, b, 0, h, c, d); engel(a, b, c, d, h); };
    duvar(x0 - k, x0, z0 - 0.15, z1 + k);     // batı
    duvar(x0, x1, z0 - 0.15, z0);             // kuzey, sur korkuluğunun önünde
    duvar(x0, KAPI.x0, z1, z1 + k);
    duvar(KAPI.x1, x1, z1, z1 + k);
    tas(KAPI.x0, KAPI.x1, KAPI.h, h, z1, z1 + k, RENK.surAcik); // kapı üstü
    const oda = this; // kamera kapı üstünün içinden geçmesin; oda yokken sınır da yok
    tavanlar.push({ x0: KAPI.x0, x1: KAPI.x1, z0: z1, z1: z1 + k, get y() { return oda.grup.visible ? KAPI.h : Infinity; } });
    // Çatısı yıkılmış: içerisi gün ışığı alır, duvar üstleri dişli
    [[x0 - k, 0.7, 0.28], [x0 - k, 2.6, 0.45]].forEach(([x, z, y]) => tas(x, x + k, h, h + y, z0 + z, z0 + z + 0.8, RENK.surKoyu));
    tas(x1 - 0.9, x1, h, h + 0.35, z0 - 0.15, z0, RENK.surKoyu);

    tas(101.82, 101.9, 0, 3, z1 + k, -7.4); // sarnıç duvarının buradaki aralığını örter

    this.grup.add(duvarYazisi());
    this.grup.add(mesale(99.33, 1.62, -13.35));
    for (const [x, z] of GUGUMLER) this.koy(gugum(), x, z, 0.6);
    for (const [x, z] of CUVALLAR) this.koy(cuval(), x, z, 1.1 * z);
    for (const [x, z] of SEPETLER) this.koy(sepet(), x, z, 0.5);
    engel(x0, x1, z0, -13.62, 0.5);
    engel(101.3, x1, -13.15, -11.75, 0.5);
    engel(x0, 99.8, -12.85, -12.35, 0.4);

    // Gediği tıkayan iri taşlar; kaçışta geriye bakınca da orada durur
    this.tikac = new THREE.Group();
    const geo = new THREE.IcosahedronGeometry(1, 0);
    [[99.55, 0.2, 0.62], [100.3, 0.25, 0.72], [101.05, 0.2, 0.62], [99.9, 0.8, 0.46], [100.72, 0.85, 0.48], [100.3, 1.25, 0.3]].forEach(([x, y, r], i) => {
      const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: i % 2 ? 0xb39a70 : 0x9a8867, flatShading: true }));
      m.position.set(x, y, -7.45 + 0.1 * (i % 3));
      m.rotation.set(i * 1.3, i * 2.1, i * 0.7);
      m.scale.set(r, r * 0.8, r * 0.75);
      this.tikac.add(m);
    });
    this.grup.add(this.tikac);
    this.tikacEngeli = { x0: 99, x1: 101.6, z0: -7.9, z1: -7.2, h: 1.1, saydam: true, acik: true };
    engeller.push(...this.engeller, this.tikacEngeli);
    this.ayarla(false);
  }

  koy(n, x, z, aci) {
    n.position.set(x, 0, z);
    n.rotation.y = aci;
    this.grup.add(n);
  }

  // Oda yalnız "Kaç" seçilince vardır; kurtarma yolunda ne görünür ne çarpar.
  ayarla(kacis) {
    if (!IKINCI_SIFRE) return;
    this.grup.visible = kacis;
    this.engeller.forEach((e) => { e.acik = !kacis; });
    this.tikaniklik(false);
  }

  // Taş düşünce gedik dolar
  // isik: ışık yolunun o an boşta duran ışığı; odadaki meşaleye verilir (yeni ışık eklenmesin)
  tikaniklik(dolu, isik) {
    if (!IKINCI_SIFRE) return;
    if (isik) { isik.position.set(99.95, 2.15, -12.9); isik.intensity = 4; }
    this.tikac.visible = dolu;
    this.tikacEngeli.acik = !dolu;
  }
}

// ---------- Kapak ----------
// Sıfır noktası menteşedir (kuzey kenarı); kanat güneye uzanır, rotation.x azaldıkça açılır.
function kapakYap() {
  const kok = new THREE.Group();
  kok.position.set(KAPAK_YERI.x, 0, KAPAK_YERI.z - 0.55);
  const kutu = (ust, en, boy, der, x, y, z, renk) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(en, boy, der), new THREE.MeshLambertMaterial({ color: renk }));
    m.position.set(x, y, z);
    ust.add(m);
    return m;
  };
  // Taş çerçeve, karanlık kuyu ve ucu görünen merdiven
  for (const [en, der, x, z] of [[1.3, 0.1, 0, -0.05], [1.3, 0.1, 0, 1.15], [0.1, 1.1, -0.6, 0.55], [0.1, 1.1, 0.6, 0.55]]) kutu(kok, en, 0.08, der, x, 0.04, z, 0x8d7a5a);
  const kuyu = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x050404 }));
  kuyu.position.set(0, 0.015, 0.55);
  kok.add(kuyu);
  const kanat = new THREE.Group();
  kanat.name = 'kanat';
  kanat.position.y = 0.05;
  kok.add(kanat);
  for (let i = 0; i < 5; i++) kutu(kanat, 0.21, 0.06, 1.08, -0.44 + i * 0.22, 0.03, 0.55, i % 2 ? 0x6d4726 : 0x7a5230);
  for (const z of [0.2, 0.92]) kutu(kanat, 1.1, 0.02, 0.1, 0, 0.07, z, 0x35322f);
  const kilit = kilitYap(THREE);
  kilit.position.set(0, 0.075, 0.56);
  kanat.add(kilit);
  return kok;
}

function mesale(x, y, z) {
  const g = new THREE.Group();
  const sap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, 0.5, 7), new THREE.MeshLambertMaterial({ color: 0x5a3a20 }));
  g.add(sap);
  for (const [r, boy, renk] of [[0.08, 0.34, 0xd9480f], [0.055, 0.25, 0xf08a24], [0.03, 0.15, 0xffc861]]) {
    const alev = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.7, 0.08], [1, 0.25], [0.8, 0.5], [0.35, 0.78], [0, 1]].map(([u, v]) => new THREE.Vector2(u * r, v * boy)), 12),
      new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity: 0.85, depthWrite: false }));
    alev.position.y = 0.23;
    g.add(alev);
  }
  g.position.set(x, y, z);
  g.rotation.z = -0.25;
  return g;
}

// ---------- Kaplar ----------
const torna = (nokta, renk, kenar = 20) => new THREE.Mesh(
  new THREE.LatheGeometry(nokta.map(([r, y]) => new THREE.Vector2(r, y)), kenar),
  new THREE.MeshPhongMaterial({ color: renk, specular: 0x222222, shininess: 12, side: THREE.DoubleSide }));

function gugum() {
  const g = new THREE.Group();
  const govde = torna([[0, 0], [0.13, 0], [0.14, 0.03], [0.2, 0.16], [0.19, 0.27], [0.1, 0.4], [0.075, 0.47], [0.1, 0.56], [0.09, 0.56], [0.06, 0.48]], 0xb8642e);
  govde.material.specular.setHex(0xffc890);
  govde.material.shininess = 40;
  const sut = new THREE.Mesh(new THREE.CircleGeometry(0.085, 18).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xfffdf4 }));
  sut.position.y = 0.545;
  const kulp = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.016, 8, 18, Math.PI), new THREE.MeshPhongMaterial({ color: 0x8c4a20 }));
  kulp.rotation.z = -Math.PI / 2;
  kulp.position.set(0.11, 0.4, 0);
  g.add(govde, sut, kulp);
  return g;
}

function cuval() {
  const g = new THREE.Group();
  const govde = torna([[0, 0], [0.24, 0], [0.29, 0.08], [0.28, 0.3], [0.23, 0.46], [0.25, 0.54], [0.21, 0.55], [0.2, 0.46]], 0xb59a68, 14);
  const p = govde.geometry.attributes.position;
  for (let i = 0; i < p.count; i++) { // kumaş dökümü
    const a = Math.atan2(p.getZ(i), p.getX(i)), s = 1 + 0.05 * Math.sin(a * 5 + p.getY(i) * 9);
    p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s);
  }
  govde.geometry.computeVertexNormals();
  const kirec = new THREE.Mesh(new THREE.SphereGeometry(0.215, 16, 8, 0, 7, 0, Math.PI / 2).scale(1, 0.5, 1), new THREE.MeshLambertMaterial({ color: 0xf7f6f0 }));
  kirec.position.y = 0.48;
  g.add(govde, kirec);
  return g;
}

function sepet() {
  const g = new THREE.Group();
  g.add(torna([[0, 0], [0.19, 0], [0.26, 0.3], [0.24, 0.3], [0.2, 0.2]], 0x8a5e2c));
  for (let i = 0; i < 6; i++) { // örgü
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.196 + i * 0.0125, 0.017, 6, 24).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: i % 2 ? 0xa97a3e : 0x74491f }));
    h.position.y = 0.025 + i * 0.053;
    g.add(h);
  }
  const kum = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 8, 0, 7, 0, Math.PI / 2).scale(1, 0.4, 1), new THREE.MeshLambertMaterial({ color: 0xe0b562 }));
  kum.position.y = 0.27;
  const kulp = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.016, 6, 20, Math.PI), new THREE.MeshLambertMaterial({ color: 0x74491f }));
  kulp.position.y = 0.29;
  g.add(kum, kulp);
  return g;
}

// ---------- Duvardaki yazı ve çizimler ----------
function duvarYazisi() {
  const t = document.createElement('canvas');
  t.width = 1024; t.height = 540;
  const c = t.getContext('2d');
  c.fillStyle = '#e6d6b4';
  c.beginPath(); // kenarı dökülmüş sıva
  for (let i = 0; i <= 80; i++) {
    const a = (i / 80) * Math.PI * 2, s = 1 + 0.025 * Math.sin(i * 2.3) + 0.018 * Math.sin(i * 5.1);
    const kx = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.28, ky = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.28;
    c.lineTo(512 + 490 * kx * s, 270 + 252 * ky * s);
  }
  c.fill();
  c.fillStyle = c.strokeStyle = '#4a2413';
  c.textAlign = 'center';
  c.font = 'bold 82px Georgia, "Times New Roman", serif';
  c.fillText('Harput harcı sütle tutar', 512, 142, 900);
  c.lineWidth = 9;
  c.lineJoin = c.lineCap = 'round';
  const ciz = (x, yap) => { c.save(); c.translate(x, 330); yap(); c.restore(); };
  const yol = (nokta, dolgu) => { c.beginPath(); nokta(); if (dolgu) { c.fillStyle = dolgu; c.fill(); } c.stroke(); };
  ciz(230, () => { // süt güğümü
    yol(() => { c.moveTo(28, -62); c.bezierCurveTo(105, -70, 100, 10, 62, 22); });
    yol(() => { c.moveTo(-34, -100); c.lineTo(34, -100); c.lineTo(24, -62); c.bezierCurveTo(90, -10, 75, 60, 46, 105); c.lineTo(-46, 105); c.bezierCurveTo(-75, 60, -90, -10, -24, -62); c.closePath(); }, '#c87a42');
    yol(() => { c.ellipse(0, -100, 34, 9, 0, 0, 7); }, '#fffdf4');
  });
  ciz(512, () => { // kireç çuvalı
    yol(() => { c.moveTo(-52, -62); c.bezierCurveTo(-120, 0, -100, 105, -70, 105); c.lineTo(70, 105); c.bezierCurveTo(100, 105, 120, 0, 52, -62); c.closePath(); }, '#c4a873');
    yol(() => { c.moveTo(-58, -62); c.bezierCurveTo(-40, -115, 40, -115, 58, -62); c.closePath(); }, '#ffffff');
  });
  ciz(794, () => { // kum sepeti
    yol(() => { c.ellipse(0, -8, 92, 92, 0, Math.PI, 0); });
    yol(() => { c.moveTo(-98, -8); c.bezierCurveTo(-50, -58, 50, -58, 98, -8); c.closePath(); }, '#e8bd66');
    yol(() => { c.moveTo(-98, -8); c.lineTo(98, -8); c.lineTo(70, 105); c.lineTo(-70, 105); c.closePath(); }, '#a87a42');
    c.lineWidth = 5;
    for (const y of [22, 50, 78]) yol(() => { c.moveTo(-92 + y * 0.25, y); c.lineTo(92 - y * 0.25, y); });
    for (const x of [-56, -28, 0, 28, 56]) yol(() => { c.moveTo(x, -8); c.lineTo(x * 0.74, 105); });
  });
  const doku = new THREE.CanvasTexture(t);
  doku.colorSpace = THREE.SRGBColorSpace;
  doku.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.265), new THREE.MeshLambertMaterial({ map: doku, transparent: true, emissive: 0xffffff, emissiveMap: doku, emissiveIntensity: 0.18 }));
  m.position.set((ODA.x0 + ODA.x1) / 2, 1.72, ODA.z0 + 0.012);
  return m;
}
