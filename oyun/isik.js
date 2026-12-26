// Zindandan çıkınca kovalanan ışık: ileride köşeyi dönen birinin meşalesi. Kaynak hiç görünmez;
// yalnız duvara ve yere vuran titrek turuncu yansıması ve içindeki belirsiz gölge görünür.
import * as THREE from 'three';
import { SIFRELI_KAPI } from './ortulu-gecit.js';

const DUVARDAN = 3; // görünmez kaynağın duvara uzaklığı
const GUC = 5.2;
const MESALE = { x: 40, y: 1.35, z: -18.55 }; // yolun sonunda duvarda asılı kalan gerçek meşale

// Her durak: oyuncu p noktasındayken yansıma h'ye düşer. n: duvarın baktığı yön; k: yere vururken kaynağın yeri.
const ORTAK = [
  { p: [22.3, -18.5], h: [25.85, 1.3, -18.6], n: [-1, 0] }, // kapının karşısındaki yıkık duvar
  { p: [23.6, -19.4], h: [25.85, 1.3, -19.5], n: [-1, 0] },
  { p: [24.4, -20.8], h: [25.85, 1.25, -20.8], n: [-1, 0] },
  { p: [25, -21.9], h: [28.6, 0, -21.4], k: [26.6, 2.6, -21.9], guc: 1.7 }, // 1. köşe: yere vurur, sonra ileri kayar
  { p: [27, -21.8], h: [36.9, 1, -19.4], n: [-1, 0] }, // ortadaki yıkık yapı
  { p: [32.5, -20.8], h: [37, 1.1, -19.7], n: [-1, 0] },
  { p: [35, -21], h: [37, 1.1, -21.2], n: [-1, 0] },
  { p: [35.8, -22.6], h: [38.6, 0, -22.8], k: [36.9, 2.6, -23.4], guc: 1.7 }, // 2. köşe
  { p: [37.8, -23.1], h: [39, 1.2, -18.4], n: [0, -1] },
  { p: [39.2, -21.6], h: [39.8, 1.4, -18.4], n: [0, -1], guc: 0.4 },
  { p: [40, -19.6], h: [40, 1.4, -18.4], n: [0, -1], guc: 0 }, // yansıma biter, duvardaki meşale kalır
];
export const YOLLAR = {
  secim: ORTAK,
  kurtar: [...ORTAK,
    { p: [40, -19.7], h: [38.6, 1.4, -29.85], n: [0, 1] }, // odanın duvarı, meşalenin yanından görünür
    { p: [39.2, -22.5], h: [38.2, 1.4, -29.85], n: [0, 1] },
    ...(SIFRELI_KAPI ? [
      { p: [37.6, -23.6], h: [37, 1.3, -25.35], n: [0, 1] }, // örtülü geçidin ağzı
      { p: [36, -25.6], h: [36, 1.2, -29.85], n: [0, 1] },   // dipteki kapı
      { p: [36, -28.4], h: [36, 1.2, -29.85], n: [0, 1] },
    ] : [
      { p: [37, -25.5], h: [36.8, 1.3, -29.85], n: [0, 1] },
      { p: [36, -28.4], h: [35, 1.3, -29.85], n: [0, 1] },
    ]),
  ],
  kac: [...ORTAK,
    { p: [40.1, -19.6], h: [49.85, 1.4, -19], n: [-1, 0] }, // doğu duvarı, meşalenin yanından görünür
    { p: [42.5, -20], h: [49.85, 1.4, -18], n: [-1, 0] },
    { p: [45, -16.5], h: [49.85, 1.4, -14], n: [-1, 0] },
    { p: [46.2, -13], h: [49.85, 1.3, -12.6], n: [-1, 0] },
    { p: [47.4, -11.2], h: [52.85, 1.3, -10.2], n: [-1, 0] }, // kapının ardındaki sur duvarı
    { p: [50.5, -10.5], h: [52.85, 1.3, -10.4], n: [-1, 0] },
  ],
};
export const SECIM_YERI = { x: 40, z: -19.6, r: 1.9 };

const kaynak = ({ h, n, k }) => k ?? [h[0] + n[0] * DUVARDAN, h[1] + 0.35, h[2] + n[1] * DUVARDAN];

export class IsikYolu {
  constructor(sahne) {
    // Işığın içinden geçirilen resim: kenarı yumuşak leke ve insan gölgesi. Küçük çizilip büyütülür ki bulanık olsun.
    this.kucuk = document.createElement('canvas');
    this.kucuk.width = this.kucuk.height = 72;
    this.buyuk = document.createElement('canvas');
    this.buyuk.width = this.buyuk.height = 128;
    this.doku = new THREE.CanvasTexture(this.buyuk);
    this.doku.colorSpace = THREE.SRGBColorSpace;
    this.doku.generateMipmaps = false;
    this.doku.minFilter = THREE.LinearFilter;
    // decay 0: duvara yakınlık parlaklığı patlatmaz
    this.yansima = new THREE.SpotLight(0xff8434, 0, 9, 0.88, 0.35, 0);
    this.yansima.map = this.doku;
    this.isik = new THREE.PointLight(0xffa04a, 0, 12, 1.4); // son meşalenin ışığı; veda sahnesi de kullanır
    sahne.add(this.yansima, this.yansima.target, this.isik); // sönükken de sahnede kalırlar, gölgelendiriciler yeniden derlenmesin
    this.mesaleKur(sahne);
    this.zaman = this.adim = 0;
    this.resimle(0);
    this.kapat();
  }

  mesaleKur(sahne) {
    const { x, y, z } = MESALE;
    const kol = new THREE.Group();
    const sap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.03, 0.6, 7), new THREE.MeshLambertMaterial({ color: 0x5a3a20 }));
    const demir = new THREE.MeshLambertMaterial({ color: 0x3a3a40 });
    const canak = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.06, 0.14, 8), demir);
    canak.position.y = 0.32;
    const kelepce = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.2), demir);
    kelepce.position.set(0, -0.1, 0.06);
    kol.add(sap, canak, kelepce);
    kol.position.set(x, y, z);
    kol.rotation.x = -0.3; // duvardan dışarı eğik
    this.alev = new THREE.Group();
    this.alev.position.set(x, y + 0.36, z - 0.11);
    for (const [r, boy, renk] of [[0.1, 0.46, 0xd9480f], [0.07, 0.34, 0xf08a24], [0.04, 0.2, 0xffc861]]) {
      const g = new THREE.LatheGeometry([[0, 0], [0.7, 0.08], [1, 0.25], [0.8, 0.5], [0.35, 0.78], [0, 1]].map(([u, v]) => new THREE.Vector2(u * r, v * boy)), 14);
      this.alev.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity: 0.85, depthWrite: false })));
    }
    sahne.add(kol, this.alev);
  }

  // Yansımanın resmi; adim: gölgenin yürüyüşü
  resimle(adim) {
    const c = this.kucuk.getContext('2d'), t = this.zaman;
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#000';
    c.fillRect(0, 0, 72, 72);
    c.save();
    c.scale(72 / 44, 72 / 44);
    c.globalCompositeOperation = 'lighter';
    // Üst üste kayan lekeler: kenar yuvarlak değil, alev gibi oynak
    for (const [i, x, y, r, g] of [[0, 22, 23, 21, 0.62], [1, 14, 19, 14, 0.36], [2, 30, 21, 14, 0.34], [3, 22, 30, 15, 0.26]]) {
      const kx = x + 1.3 * Math.sin(t * (5 + i) + i * 2), ky = y + 1.2 * Math.sin(t * (6.3 - i) + i);
      const l = c.createRadialGradient(kx, ky, 0, kx, ky, r);
      l.addColorStop(0, `rgba(255,255,255,${g})`);
      l.addColorStop(0.45, `rgba(255,255,255,${g * 0.62})`);
      l.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = l;
      c.fillRect(0, 0, 44, 44);
    }
    c.restore();
    // Uzun, pelerinli, kim olduğu belirsiz gölge; ayakları yere düşer
    c.globalCompositeOperation = 'source-over';
    const s = Math.sin(adim), x = 36 + 1.2 * Math.sin(t * 1.7), ust = 29 + 0.6 * Math.abs(s) + 0.4 * Math.sin(t * 7);
    c.strokeStyle = c.fillStyle = 'rgba(0,0,0,.85)';
    c.lineWidth = 2.1;
    c.beginPath();
    c.moveTo(x - 0.8, 43); c.lineTo(x - 0.8 - 4 * s, 56);
    c.moveTo(x + 0.8, 43); c.lineTo(x + 0.8 + 4 * s, 56);
    c.stroke();
    c.beginPath();
    c.ellipse(x, ust, 1.7, 2.2, 0, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(x - 0.8, ust + 1.6);
    c.quadraticCurveTo(x - 4.2, ust + 3.2, x - 3.4 - 0.8 * s, 46);
    c.lineTo(x + 3.4 - 0.8 * s, 46);
    c.quadraticCurveTo(x + 4.2, ust + 3.2, x + 0.8, ust + 1.6);
    c.fill();
    const b = this.buyuk.getContext('2d');
    b.imageSmoothingQuality = 'high';
    b.drawImage(this.kucuk, 0, 0, 128, 128);
    this.doku.needsUpdate = true;
  }

  // yol: YOLLAR'dan biri. Yansıma oyuncunun yoldaki yerinden başlar.
  ac(yol, oyuncu) {
    if (this.yol === yol) return;
    this.yol = yol;
    this.boylar = [0];
    for (let i = 1; i < yol.length; i++) this.boylar.push(this.boylar[i - 1] + Math.hypot(yol[i].p[0] - yol[i - 1].p[0], yol[i].p[1] - yol[i - 1].p[1]));
    this.gidilen = this.ilerleme(oyuncu);
    // Seçim yeni yapıldıysa ortak yol bitti: yansıma hemen yeni yönde görünsün
    if (yol !== ORTAK && Math.hypot(oyuncu.x - SECIM_YERI.x, oyuncu.z - SECIM_YERI.z) < SECIM_YERI.r + 0.5) this.gidilen = Math.max(this.gidilen, this.boylar[ORTAK.length]);
  }

  kapat() {
    this.yol = null;
    this.yansima.intensity = this.isik.intensity = 0;
  }

  // Oyuncunun yol üzerindeki en yakın yeri
  ilerleme({ x, z }) {
    let en = Infinity, yer = 0;
    for (let i = 1; i < this.yol.length; i++) {
      const [ax, az] = this.yol[i - 1].p, [bx, bz] = this.yol[i].p;
      const l = this.boylar[i] - this.boylar[i - 1];
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (l * l)));
      const u = Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t);
      if (u < en - 1e-6) { en = u; yer = this.boylar[i - 1] + l * t; }
    }
    return yer;
  }

  // sonuk: mini oyunun yakın çekiminde ışık sahneyi patlatmasın
  guncelle(dt, oyuncu, sonuk = false) {
    this.zaman += dt;
    const t = this.zaman;
    const titre = 1 + 0.09 * Math.sin(t * 11) + 0.06 * Math.sin(t * 23.7) + 0.05 * Math.sin(t * 5.1);
    this.alev.children.forEach((a, i) => {
      a.scale.set(1, titre + 0.12 * Math.sin(t * (13 + 4 * i)), 1);
      a.rotation.z = 0.12 * Math.sin(t * (6 + 2 * i) + i);
    });
    if (!this.yol) return;
    if (sonuk) { this.yansima.intensity = this.isik.intensity = 0; return; }
    this.isik.position.set(MESALE.x, MESALE.y + 0.55, MESALE.z - 1);
    this.isik.intensity = 3 * titre;

    // Yalnız ileri gider: oyuncu durur ya da geri dönerse yansıma olduğu yerde bekler
    const fark = Math.max(0, this.ilerleme(oyuncu) - this.gidilen);
    const gidis = Math.min(fark * Math.min(1, 5 * dt), 7 * dt);
    this.gidilen += gidis;
    this.adim += gidis * 3.2 + dt * 0.5;
    let i = 1;
    while (i < this.yol.length - 1 && this.boylar[i] < this.gidilen) i++;
    const a = this.yol[i - 1], b = this.yol[i];
    const k = Math.min(1, (this.gidilen - this.boylar[i - 1]) / (this.boylar[i] - this.boylar[i - 1]));
    const ara = (u, v) => u.map((d, j) => d + (v[j] - d) * k);
    this.yansima.position.set(...ara(kaynak(a), kaynak(b)));
    this.yansima.target.position.set(...ara(a.h, b.h));
    this.yansima.intensity = GUC * titre * ((a.guc ?? 1) + ((b.guc ?? 1) - (a.guc ?? 1)) * k);
    if (this.yansima.intensity) this.resimle(this.adim);
  }
}
