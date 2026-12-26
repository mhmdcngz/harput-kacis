// Kuşatma altındaki avlunun eşyası: demirci ocağı, kuyu, çadırlar, yığınlar, devrik araba, yıkılmış sur, ateş ve duman.
// Durağan her şey ic-mekan.js'teki yığınlara eklenir, ayrı çizim istemez. Işığın yolu ve nöbetçinin yolu boş bırakıldı.
import * as THREE from 'three';
import { nesne } from './varliklar.js';
import { RENK } from './doku.js';
import { tavanlar } from './dunya.js';

const AHSAP = 0x7a5230, KOYU = 0x54361f, DEMIR = 0x3a3d44, BEZ = 0xc4b08a, AL = 0x8a2f26, SAMAN = 0xb59a55, YANIK = 0x2b2420;
const rast = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

// Ateşler: x, z, taban, boy
const ATESLER = [[27.3, -13.4, 0.12, 0.75], [41.6, -7.2, 0.15, 0.6], [48.9, -7.1, 0.92, 0.5], [23.9, -28.95, 0.86, 0.3]];
const DUMANLAR = [[27.3, -13.4, 0.8], [41.6, -7.2, 0.9], [38, -6.6, 0.8], [23.9, -29, 1.7]];

// engel(x0, z0, x1, z1, h): çarpışma kutusu; y: { tas, toprak, esya } yığınları
export function avluKur(sahne, engel, { tas, toprak, esya: e }) {
  const cift = (a, b, c, d, renk, ton = 1) => { // iki yüzlü bez
    const o = [0, 1, 2].map((i) => (a[i] + b[i] + c[i] + d[i]) / 4);
    const u = new THREE.Vector3(...c).sub(new THREE.Vector3(...a)).cross(new THREE.Vector3(...d).sub(new THREE.Vector3(...b))).normalize();
    for (const s of [1, -1]) e.dortgen(a, b, c, d, [o[0] + u.x * s, o[1] + u.y * s, o[2] + u.z * s], renk, s > 0 ? ton : ton * 0.7);
  };
  // İki nokta arasında ince direk
  const direk = (a, b, r, renk, ton = 1) => {
    const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), boy = p.distanceTo(q);
    const g = new THREE.CylinderGeometry(r, r, boy, 6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()));
    g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
    e.geo(g, renk, ton);
  };
  const tasParca = (x, y, z, r, i, renk = RENK.sur) => {
    const g = new THREE.BoxGeometry(r * 1.7, r, r * 1.2);
    g.rotateZ((rast(i, 1) - 0.5) * 1.1); g.rotateX((rast(i, 2) - 0.5) * 1.1); g.rotateY(rast(i, 3) * 6);
    g.translate(x, y, z);
    tas.geo(g, renk, 0.7 + 0.4 * rast(i, 4));
  };
  // Moloz: ortası yüksek taş yığını, yanlarına saçılan parçalar
  function moloz(x0, z0, x1, z1, h, adet, tohum) {
    const kutu = engel(x0, z0, x1, z1, h);
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, rx = (x1 - x0) / 2, rz = (z1 - z0) / 2;
    for (let i = 0; i < adet; i++) {
      const a = rast(tohum, i) * 6.283, k = Math.sqrt(rast(i, tohum, 1)), yuk = h * (1 - k) * (0.4 + 0.6 * rast(i, 5, tohum));
      tasParca(mx + Math.cos(a) * rx * k * 1.12, yuk * 0.9 + 0.06, mz + Math.sin(a) * rz * k * 1.12, 0.16 + 0.24 * rast(i, 6, tohum), i + tohum * 50, i % 4 ? RENK.sur : RENK.surKoyu);
    }
    const g = new THREE.ConeGeometry(1, h * 0.85, 9, 2); g.scale(rx * 1.05, 1, rz * 1.05); g.translate(mx, h * 0.4, mz);
    toprak.geo(g, 0xa58a62, (x, y, z) => 0.7 + 0.35 * rast(+x.toFixed(2), +z.toFixed(2)));
    return kutu;
  }
  function gulle(x, y, z, r) {
    const g = new THREE.IcosahedronGeometry(r, 1); g.rotateX(x * 3); g.translate(x, y, z);
    e.geo(g, 0x8d8880, (a, b, c) => 0.75 + 0.35 * rast(+a.toFixed(2), +b.toFixed(2), +c.toFixed(2)));
  }
  // Sırtlı çadır; sirt: 'x' ya da 'z', onu: açık ucun yönü (-1 / 1)
  function cadir(x0, z0, x1, z1, h, sirt, onu, serit) {
    engel(x0 + 0.15, z0 + 0.15, x1 - 0.15, z1 - 0.15, h * 0.8).kameraH = h;
    const boy = sirt === 'x' ? x1 - x0 : z1 - z0, en = sirt === 'x' ? z1 - z0 : x1 - x0;
    const n = (u, v, y) => (sirt === 'x' ? [(x0 + x1) / 2 + u, y, (z0 + z1) / 2 + v] : [(x0 + x1) / 2 + v, y, (z0 + z1) / 2 + u]);
    const PARCA = 6;
    const kesit = (k) => [[0, 1], [0.34, 0.56], [0.72, 0.24], [1, 0]].map(([v, y]) => [v * en / 2, y * h * (1 - 0.05 * Math.sin(Math.PI * k))]);
    for (let i = 0; i < PARCA; i++) {
      const a = i / PARCA, b = (i + 1) / PARCA, ka = kesit(a), kb = kesit(b), ua = (a - 0.5) * boy, ub = (b - 0.5) * boy;
      for (const s of [1, -1]) for (let j = 0; j < 3; j++) {
        cift(n(ua, s * ka[j][0], ka[j][1]), n(ub, s * kb[j][0], kb[j][1]), n(ub, s * kb[j + 1][0], kb[j + 1][1]), n(ua, s * ka[j + 1][0], ka[j + 1][1]),
          serit && i % 2 ? serit : BEZ, 0.78 + 0.25 * rast(i, j, x0));
      }
    }
    const k = kesit(0);
    for (const uc of [-1, 1]) for (const s of [1, -1]) for (let j = 0; j < 3; j++) {
      const u = (uc * boy) / 2 - uc * 0.05, ac = uc === onu ? 0.45 : 0; // ön ucun kanatları aralık
      const v0 = Math.min(k[j][0], ac * (1 - k[j][1] / h) * en * 0.5), v1 = Math.min(k[j + 1][0], ac * (1 - k[j + 1][1] / h) * en * 0.5);
      cift(n(u, s * v0, k[j][1]), n(u, s * k[j][0], k[j][1]), n(u, s * k[j + 1][0], k[j + 1][1]), n(u, s * v1, k[j + 1][1]), BEZ, 0.7);
    }
    const ic = (onu * boy) / 2 - onu * 0.5; // içi karanlık görünsün
    cift(n(ic, -en * 0.24, 0), n(ic, 0, h * 0.8), n(ic, 0, h * 0.8), n(ic, en * 0.24, 0), 0x1c1512);
    for (const uc of [-1, 1]) {
      direk(n((uc * boy) / 2, 0, 0), n((uc * boy) / 2, 0, h + 0.25), 0.04, KOYU);
      for (const s of [1, -1]) direk(n((uc * boy) / 2, 0, h), n((uc * (boy + 0.9)) / 2, s * en * 0.5, 0), 0.012, SAMAN, 0.8);
    }
  }
  // Direkli gölgelik
  function tente(x0, z0, x1, z1, y0, y1, renk) {
    for (const [x, z, y] of [[x0, z0, y0], [x1, z0, y0], [x0, z1, y1], [x1, z1, y1]]) direk([x, 0, z], [x, y + 0.06, z], 0.045, KOYU);
    const P = 5, nokta = (i, j) => {
      const a = i / P, b = j / P;
      return [x0 + (x1 - x0) * a, y0 + (y1 - y0) * b - 0.22 * Math.sin(Math.PI * a) * Math.sin(Math.PI * b), z0 + (z1 - z0) * b];
    };
    for (let i = 0; i < P; i++) for (let j = 0; j < P; j++) cift(nokta(i, j), nokta(i + 1, j), nokta(i + 1, j + 1), nokta(i, j + 1), i % 2 ? renk : BEZ, 0.8 + 0.2 * rast(i, j));
    for (let i = 0; i < P; i++) { // sarkan saçak
      const a = nokta(i, P), b = nokta(i + 1, P);
      cift(a, b, [b[0], b[1] - 0.22, b[2]], [a[0], a[1] - 0.22, a[2]], i % 2 ? renk : BEZ, 0.8);
    }
  }
  function sancak(x, z, taban, boy, yonX, yonZ, renk = AL) {
    direk([x, taban, z], [x, taban + boy, z], 0.035, KOYU, 1.1);
    const g = new THREE.ConeGeometry(0.06, 0.22, 6); g.translate(x, taban + boy + 0.1, z); e.geo(g, 0xb58a48, 1);
    const N = 7, L = 1.5, n = (i, alt) => {
      const u = i / N, dal = 0.14 * Math.sin(u * 7 + x) * u, uc = alt ? 0.8 - 0.3 * u : 0;
      return [x + yonX * L * u + yonZ * dal, taban + boy - 0.08 - uc - 0.12 * u, z + yonZ * L * u - yonX * dal];
    };
    for (let i = 0; i < N; i++) cift(n(i, 0), n(i + 1, 0), n(i + 1, 1), n(i, 1), renk, (i === N - 1 ? 0.55 : 0.85) + 0.2 * Math.sin(i * 1.7));
  }
  function odun(x0, z0, x1, z1, h) {
    engel(x0, z0, x1, z1, h);
    const r = 0.11, sira = Math.floor((h - 0.1) / (r * 1.75)), adet = Math.floor((x1 - x0) / (2 * r));
    for (let k = 0; k < sira; k++) for (let i = 0; i < adet - (k % 2); i++) {
      if (k === sira - 1 && rast(i, k) < 0.4) continue;
      const g = new THREE.CylinderGeometry(r * 0.95, r, z1 - z0 - 0.12 * rast(i, k, 2), 6); g.rotateX(Math.PI / 2);
      g.translate(x0 + r * (2 * i + 1 + (k % 2)), r + k * r * 1.75, (z0 + z1) / 2 + 0.06 * (rast(i, k, 3) - 0.5));
      e.geo(g, i % 3 ? AHSAP : 0x8a6a44, 0.65 + 0.45 * rast(i, k, 4));
    }
    for (const x of [x0 - 0.03, x1 + 0.03]) for (const z of [z0 + 0.2, z1 - 0.2]) direk([x, 0, z], [x, h + 0.12, z], 0.04, KOYU);
  }
  // Demet demet ok
  function oklar(x, z, adet, tohum) {
    for (let i = 0; i < adet; i++) {
      const bx = x + (i % 3) * 0.34, bz = z + Math.floor(i / 3) * 0.36;
      e.silindir(bx, 0, bz, 0.13, 0.15, 0.5, 9, KOYU, 0.9);
      for (let j = 0; j < 9; j++) {
        const a = j * 2.4, r = 0.03 * Math.sqrt(j) , ex = bx + Math.cos(a) * r, ez = bz + Math.sin(a) * r, ux = ex + 0.08 * (rast(i, j, tohum) - 0.5), uz = ez + 0.08 * (rast(j, i, tohum) - 0.5);
        direk([ex, 0.3, ez], [ux, 0.98, uz], 0.008, SAMAN);
        e.kutu(ux - 0.022, 0.86, uz - 0.004, ux + 0.022, 1, uz + 0.004, j % 3 ? 0xe0d8c4 : AL);
      }
    }
  }
  function mizraklik(x, z, uzun) { // x boyunca dizili mızrak ve kalkanlar
    direk([x, 0, z], [x, 1.2, z], 0.04, KOYU); direk([x + uzun, 0, z], [x + uzun, 1.2, z], 0.04, KOYU); direk([x, 1.1, z], [x + uzun, 1.1, z], 0.035, AHSAP);
    for (let i = 0; i < 5; i++) {
      const a = x + 0.15 + ((uzun - 0.3) * i) / 4;
      direk([a, 0, z + 0.32], [a + 0.05, 2.1, z - 0.1], 0.016, AHSAP);
      const g = new THREE.ConeGeometry(0.04, 0.24, 5); g.translate(a + 0.05, 2.2, z - 0.12); e.geo(g, 0x9aa2a8, 1);
    }
    for (const k of [0.3, 0.75]) {
      const g = new THREE.CylinderGeometry(0.34, 0.34, 0.05, 16); g.rotateX(Math.PI / 2 - 0.2); g.translate(x + uzun * k, 0.36, z + 0.42); e.geo(g, k < 0.5 ? AL : 0x3f5a58, 0.95);
      const b = new THREE.SphereGeometry(0.08, 8, 5); b.translate(x + uzun * k, 0.38, z + 0.46); e.geo(b, 0x9aa2a8, 1);
    }
  }
  function leke(x, z, r, renk, tohum) { // yerde is, saman
    const N = 12, n = (i) => { const a = (i / N) * 6.283, k = r * (0.7 + 0.5 * rast(i % N, tohum)); return [x + Math.cos(a) * k, 0.013, z + Math.sin(a) * k]; };
    for (let i = 0; i < N; i++) e.dortgen([x, 0.013, z], n(i), n(i + 1), n(i + 1), [x, 9, z], renk, 0.9);
  }

  // ---------- Demirci ocağı (kuzeybatı köşe) ----------
  engel(22.9, -29.8, 25, -28.2, 1.4).kameraH = 3.7; // bacası
  tas.kutu(22.9, 0, -29.8, 25, 0.8, -28.2, RENK.surKoyu, (x, y, z) => 0.6 + 0.3 * rast(+x.toFixed(1), +y.toFixed(1), +z.toFixed(1)), 0.5, 0.05);
  for (const [a, b] of [[22.9, 23.15], [24.75, 25]]) tas.kutu(a, 0.8, -29.8, b, 1.5, -28.6, RENK.surKoyu, 0.7);
  tas.kutu(22.9, 1.5, -29.85, 25, 1.75, -28.4, RENK.surKoyu, 0.6);
  tas.kutu(23.45, 1.75, -29.85, 24.45, 3.7, -29.1, RENK.surKoyu, 0.55);
  e.kutu(23.15, 0.8, -29.7, 24.75, 0.84, -28.3, YANIK);
  // Körük
  engel(25.25, -29.5, 26.2, -28.7, 0.9);
  for (const [y, k] of [[0.45, 0.9], [0.62, 0.7], [0.78, 0.95]]) e.kutu(25.3, y, -29.1 - 0.36 * k, 26.15, y + 0.12, -29.1 + 0.36 * k, y > 0.6 && y < 0.7 ? 0x6b3f28 : AHSAP);
  direk([25.35, 0.68, -29.1], [24.9, 0.86, -29.1], 0.04, DEMIR);
  for (const x of [25.4, 26.05]) direk([x, 0, -29.1], [x, 0.5, -29.1], 0.05, KOYU);
  // Örs, su teknesi, yarım kılıçlar
  engel(24.35, -27.35, 24.95, -26.85, 0.9);
  e.silindir(24.65, 0, -27.1, 0.27, 0.24, 0.55, 10, KOYU, 1.1);
  e.kutu(24.55, 0.55, -27.18, 24.75, 0.68, -27.02, DEMIR); e.kutu(24.33, 0.68, -27.22, 24.95, 0.84, -26.98, DEMIR, 1.35);
  { const g = new THREE.ConeGeometry(0.09, 0.3, 7); g.rotateZ(Math.PI / 2); g.translate(24.2, 0.77, -27.1); e.geo(g, DEMIR, 1.3); }
  direk([24.45, 0.88, -27.15], [24.9, 0.9, -27], 0.018, AHSAP); e.kutu(24.84, 0.85, -27.08, 24.98, 0.95, -26.95, 0x5a6068);
  engel(22.3, -27.6, 22.85, -26.4, 0.55);
  e.kutu(22.3, 0, -27.6, 22.85, 0.5, -26.4, AHSAP, 0.7); e.kutu(22.36, 0.44, -27.54, 22.79, 0.51, -26.46, 0x1f4a58);
  tente(22.35, -29.7, 26.6, -26.2, 2.75, 2.3, AL);
  tavanlar.push({ x0: 22.35, x1: 26.6, z0: -29.7, z1: -26.2, y: 2.08 });
  leke(24.2, -27.6, 1.5, 0x4a3b2e, 3);
  const masa = nesne('masa', [1.4, 0.8, 0.7], AHSAP); masa.position.set(27.4, 0, -29.35); sahne.add(masa);
  engel(26.7, -29.7, 28.1, -29, 0.8);
  for (let i = 0; i < 4; i++) { // masada dövülmüş kılıçlar
    const x = 26.95 + i * 0.28;
    direk([x, 0.83, -29.62], [x + 0.04, 0.83, -29.05], 0.016, 0x9aa2a8); direk([x - 0.07, 0.84, -29.2], [x + 0.12, 0.84, -29.2], 0.014, 0xb58a48);
  }

  // ---------- Kuyu ----------
  {
    const x = 30.4, z = -27.7;
    engel(x - 0.8, z - 0.8, x + 0.8, z + 0.8, 0.8);
    tavanlar.push({ x0: x - 1.1, x1: x + 1.1, z0: z - 0.75, z1: z + 0.75, y: 1.68 }); // çatısı ve çıkrığı
    for (let i = 0; i < 14; i++) for (let k = 0; k < 3; k++) {
      const a = ((i + (k % 2) / 2) / 14) * 6.283, g = new THREE.BoxGeometry(0.22, 0.25, 0.36);
      g.rotateY(-a); g.translate(x + Math.cos(a) * 0.75, 0.13 + k * 0.255, z + Math.sin(a) * 0.75); tas.geo(g, RENK.sur, 0.7 + 0.35 * rast(i, k));
    }
    const su = new THREE.CircleGeometry(0.66, 14); su.rotateX(-Math.PI / 2); su.translate(x, 0.3, z); e.geo(su, 0x14303a, 1);
    for (const s of [-1, 1]) direk([x + s * 0.85, 0, z], [x + s * 0.85, 2.1, z], 0.06, KOYU);
    direk([x - 1, 1.75, z], [x + 1, 1.75, z], 0.07, AHSAP);
    direk([x + 0.1, 1.75, z], [x + 0.1, 1, z], 0.012, SAMAN); e.silindir(x + 0.1, 0.74, z, 0.13, 0.17, 0.28, 9, AHSAP);
    for (const s of [-1, 1]) cift([x - 1.1, 2.4, z], [x + 1.1, 2.4, z], [x + 1.1, 1.95, z + s * 0.75], [x - 1.1, 1.95, z + s * 0.75], AHSAP, 0.75);
    e.silindir(x - 1.25, 0, z + 0.6, 0.14, 0.18, 0.3, 9, AHSAP, 0.9);
  }

  // ---------- Işığın yolunu daraltan yığınlar ----------
  odun(27.4, -25.5, 29.8, -24.6, 1.15);
  engel(31.2, -25.5, 32.4, -24.5, 1);
  oklar(31.45, -25.25, 9, 2);
  cadir(27.4, -18.4, 31.4, -15.2, 2.5, 'x', -1, AL);
  // ---------- Güneybatı: askerlerin çadırları ve ocak ateşi ----------
  cadir(22.7, -12.4, 25.7, -8.6, 2.4, 'z', -1);
  cadir(28.6, -11.4, 31.8, -7.4, 2.4, 'z', -1, 0x4d6260);
  engel(26.9, -13.8, 27.7, -13, 0.5).kameraH = 1.2; // kazanı
  for (let i = 0; i < 9; i++) tasParca(27.3 + Math.cos(i * 0.7) * 0.5, 0.08, -13.4 + Math.sin(i * 0.7) * 0.5, 0.17, i + 700, 0x7d7468);
  for (let i = 0; i < 5; i++) direk([27.3 + Math.cos(i * 1.26) * 0.42, 0.06, -13.4 + Math.sin(i * 1.26) * 0.42], [27.3 + Math.cos(i * 1.26 + 3) * 0.08, 0.32, -13.4], 0.05, YANIK);
  for (const s of [-1, 1]) direk([27.3 + s * 0.75, 0, -13.4], [27.3 + s * 0.7, 1.15, -13.4], 0.03, KOYU);
  direk([26.5, 1.12, -13.4], [28.1, 1.12, -13.4], 0.025, DEMIR); direk([27.3, 1.12, -13.4], [27.3, 0.85, -13.4], 0.01, DEMIR);
  e.silindir(27.3, 0.6, -13.4, 0.13, 0.2, 0.26, 10, DEMIR);
  leke(27.3, -13.4, 1.1, 0x3b3028, 5);
  for (const [x, z, r] of [[25.9, -14.2, 0.4], [28.5, -14.2, 1.2]]) { const g = new THREE.CylinderGeometry(0.15, 0.17, 1.1, 8); g.rotateZ(Math.PI / 2); g.rotateY(r); g.translate(x, 0.16, z); e.geo(g, KOYU, 1.1); }
  mizraklik(22.8, -14.6, 1.8); engel(22.7, -14.8, 24.7, -14.1, 1.2).kameraH = 2.3;
  sancak(26.3, -15.4, 0, 3.6, 0.8, -0.6);

  // ---------- Mancınık taşının yıktığı sur (güney) ----------
  for (const [a, b, h] of [[36, 36.8, 2.5], [36.8, 37.6, 1.75], [37.6, 38.7, 1.35], [38.7, 39.5, 2.05], [39.5, 40.3, 2.6]]) tas.kutu(a, -0.05, -6.15, b, h, -5.85, RENK.sur, (x, y) => 0.75 + 0.3 * rast(+x.toFixed(1), +y.toFixed(1)), 0.6, 0.06);
  moloz(36, -8.3, 40.6, -6.15, 1.1, 70, 1).kameraH = 1.8; // üstündeki gülleyle
  gulle(38.3, 1.15, -7.3, 0.62);
  for (let i = 0; i < 26; i++) tasParca(34.8 + 7 * rast(i, 21), 0.06, -9.2 + 2.4 * rast(i, 22), 0.07 + 0.1 * rast(i, 23), i + 300);
  leke(38.2, -8.6, 1.6, 0x5a4a38, 8);
  for (const [x, z, a] of [[41.4, -7.2, 0.3], [41.8, -7, 1.6], [41.6, -7.5, 2.4]]) { const g = new THREE.BoxGeometry(1.3, 0.12, 0.16); g.rotateY(a); g.rotateZ(0.12); g.translate(x, 0.16, z); e.geo(g, YANIK, 1.1); }
  engel(41, -7.8, 42.2, -6.3, 0.5);
  // Ortadaki yıkık yapının dibi ve içine düşmüş taş
  moloz(38.4, -17.5, 41.2, -16.1, 0.85, 34, 2).kameraH = 1.3;
  gulle(39.9, 0.75, -16.7, 0.5);
  moloz(33.2, -17.4, 35, -16.3, 0.7, 22, 3);
  for (let i = 0; i < 14; i++) tasParca(26.4 + 1.1 * rast(i, 31), 0.07, -22 + 0.8 * rast(i, 32), 0.05 + 0.07 * rast(i, 33), i + 400);

  // ---------- Devrik araba ----------
  engel(41.3, -24.3, 43.4, -23, 1.35);
  {
    const d = (x, y, z, X, Y, Z, renk, ton) => { const g = new THREE.BoxGeometry(X - x, Y - y, Z - z); g.translate((x + X) / 2, (y + Y) / 2, (z + Z) / 2); g.rotateX(-1.25); g.translate(42.35, 0.62, -23.75); e.geo(g, renk, ton); };
    d(-1, -0.06, -0.6, 1, 0.06, 0.6, AHSAP, 0.9);
    for (const z of [-0.6, 0.52]) for (const y of [0.1, 0.32]) d(-1, y, z, 1, y + 0.16, z + 0.08, AHSAP, 1);
    for (const x of [-1, 0.94]) d(x, 0.06, -0.6, x + 0.06, 0.48, 0.6, AHSAP, 0.8);
    d(0.9, -0.05, -0.35, 2, 0.03, -0.27, KOYU); d(0.9, -0.05, 0.27, 2, 0.03, 0.35, KOYU);
    for (const [z, x] of [[0.72, -0.35], [-0.72, -0.35]]) {
      const parca = [new THREE.TorusGeometry(0.42, 0.05, 5, 16)];
      for (let i = 0; i < 4; i++) { const c = new THREE.BoxGeometry(0.05, 0.82, 0.05); c.rotateZ((i * Math.PI) / 4); parca.push(c); }
      for (const g of parca) { g.translate(x, -0.2, z); g.rotateX(-1.25); g.translate(42.35, 0.62, -23.75); e.geo(g, KOYU, 1.1); }
    }
    for (let i = 0; i < 40; i++) { const g = new THREE.BoxGeometry(0.45, 0.02, 0.03); g.rotateY(i * 2.1); g.translate(41.2 + 2 * rast(i, 41), 0.03 + 0.06 * rast(i, 43), -22.9 + 0.8 * rast(i, 42)); e.geo(g, SAMAN, 0.7 + 0.4 * rast(i, 44)); }
  }

  // ---------- Doğu: cephane (parlayan duvarın önü alçak kalır) ----------
  engel(47.7, -25, 49.3, -23.6, 0.8);
  for (let i = 0; i < 9; i++) gulle(47.98 + (i % 3) * 0.5, 0.24, -24.75 + Math.floor(i / 3) * 0.48, 0.24);
  for (let i = 0; i < 4; i++) gulle(48.23 + (i % 2) * 0.5, 0.62, -24.5 + Math.floor(i / 2) * 0.48, 0.24);
  engel(48.2, -28.9, 49.4, -27.7, 0.9);
  oklar(48.4, -28.6, 9, 6);
  odun(32.8, -7.7, 35.2, -6.7, 0.95);
  engel(48.5, -7.5, 49.3, -6.7, 1); // mangal
  for (let i = 0; i < 3; i++) direk([48.9 + Math.cos(i * 2.1) * 0.32, 0, -7.1 + Math.sin(i * 2.1) * 0.32], [48.9 + Math.cos(i * 2.1) * 0.16, 0.8, -7.1 + Math.sin(i * 2.1) * 0.16], 0.025, DEMIR);
  e.silindir(48.9, 0.74, -7.1, 0.16, 0.34, 0.22, 10, DEMIR, 1.2);
  engel(43.9, -29.75, 46.1, -29, 1.2).kameraH = 2.3; mizraklik(44, -29.55, 2);

  // Sur başlarındaki sancaklar
  for (const [x, z, a, b, r] of [[29.5, -30, 0.9, 0.3], [43, -30, 0.9, 0.3, 0x4d6260], [50, -12.2, 0.4, -0.9], [50, -8.8, 0.4, -0.9], [33.4, -6, 0.9, -0.3], [22.1, -23, 0.9, -0.3]]) sancak(x, z, 2.9, 1.9, a, b, r);

  return canliKur(sahne);
}

// Oynayan parçalar: alevler, duman ve surun ardında koşan askerler (toplam birkaç çizim)
function canliKur(sahne) {
  const grup = new THREE.Group();
  sahne.add(grup);
  const g = new THREE.LatheGeometry([[0, 0], [0.7, 0.08], [1, 0.25], [0.8, 0.5], [0.35, 0.78], [0, 1]].map(([u, v]) => new THREE.Vector2(u, v)), 8);
  const alev = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }), ATESLER.length * 4);
  alev.frustumCulled = false;
  const renk = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), o = new THREE.Vector3(), don = new THREE.Euler();
  for (let i = 0; i < alev.count; i++) alev.setColorAt(i, renk.setHex(i % 4 === 3 ? 0xffb347 : i % 4 === 2 ? 0xf0781e : 0xd4490f));

  const tuval = document.createElement('canvas');
  tuval.width = tuval.height = 64;
  const c = tuval.getContext('2d'), l = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  l.addColorStop(0, 'rgba(255,255,255,.75)'); l.addColorStop(0.5, 'rgba(255,255,255,.28)'); l.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = l; c.fillRect(0, 0, 64, 64);
  const doku = new THREE.CanvasTexture(tuval);
  const ADET = 9;
  const yer = new Float32Array(DUMANLAR.length * ADET * 3), ton = new Float32Array(DUMANLAR.length * ADET * 4);
  const dg = new THREE.BufferGeometry();
  dg.setAttribute('position', new THREE.BufferAttribute(yer, 3));
  dg.setAttribute('color', new THREE.BufferAttribute(ton, 4));
  const duman = new THREE.Points(dg, new THREE.PointsMaterial({ map: doku, size: 2.1, vertexColors: true, transparent: true, depthWrite: false }));
  duman.frustumCulled = false;
  // Ateşlerin yere vuran kızıllığı
  const hg = new THREE.BufferGeometry();
  hg.setAttribute('position', new THREE.Float32BufferAttribute(ATESLER.flatMap(([x, z, y, b]) => [x, y + b * 0.4, z]), 3));
  const hale = new THREE.Points(hg, new THREE.PointsMaterial({ map: doku, color: 0xff6a1e, size: 2.6, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
  grup.add(alev, duman, hale);

  const askerler = [[24, 4.4], [41, 3.9]].map(([x, hiz], i) => {
    const n = nesne('nobetci', [0.6, 1.8, 0.6], 0x3a3030);
    n.position.set(x, 2.45, -31.2 - i * 0.7);
    n.rotation.y = i ? -Math.PI / 2 : Math.PI / 2;
    grup.add(n);
    return { n, hiz: i ? -hiz : hiz };
  });

  let t = 0;
  return {
    guncelle(dt, x) {
      grup.visible = x > 19 && x < 50;
      if (!grup.visible) return;
      t += dt;
      for (let i = 0; i < alev.count; i++) {
        const [ax, az, ay, boy] = ATESLER[i >> 2], j = i % 4, a = j * 2.1 + i;
        const s = boy * (j === 3 ? 0.6 : 1) * (0.8 + 0.25 * Math.sin(t * (9 + j * 2) + i * 1.7) + 0.12 * Math.sin(t * 21 + i));
        p.set(ax + Math.cos(a) * boy * 0.16, ay, az + Math.sin(a) * boy * 0.16);
        q.setFromEuler(don.set(0.12 * Math.sin(t * 5 + i), 0, 0.12 * Math.cos(t * 6 + i)));
        alev.setMatrixAt(i, m.compose(p, q, o.set(boy * 0.2, s, boy * 0.2)));
      }
      alev.instanceMatrix.needsUpdate = true;
      hale.material.opacity = 0.33 + 0.05 * Math.sin(t * 9) + 0.03 * Math.sin(t * 17);
      DUMANLAR.forEach(([dx, dz, dy], k) => {
        for (let i = 0; i < ADET; i++) {
          const u = (t * 0.11 + i / ADET + k * 0.37) % 1, n = k * ADET + i;
          yer.set([dx + u * u * 2.6 + 0.3 * Math.sin(i * 2.4 + t * 0.6), dy + u * 6.5, dz - u * 0.8 + 0.3 * Math.cos(i * 3.1 + t * 0.5)], n * 3);
          const v = 0.24 + 0.12 * u;
          ton.set([v, v * 0.96, v * 0.94, 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.05)) * (1 - u * 0.4)], n * 4);
        }
      });
      dg.attributes.position.needsUpdate = dg.attributes.color.needsUpdate = true;
      for (const a of askerler) { // surun ardında bir uçtan öbürüne koşar, arada görünmez
        a.n.position.x += a.hiz * dt;
        if (a.n.position.x > 66) a.n.position.x = 8;
        if (a.n.position.x < 8) a.n.position.x = 66;
        a.n.visible = a.n.position.x > 21 && a.n.position.x < 51;
      }
    },
  };
}
