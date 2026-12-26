// Yürünen yerlerin görünüşü: kayaya oyulmuş zindan, avlu, sur yolu, sarnıç. Çarpışması yok (o dunya.js'te).
import * as THREE from 'three';
import { tasMalzemesi, kayaMalzemesi, RENK, dunyaUV } from './doku.js';

export const ZINDAN_Y = -1.6, SARNIC_Y = -1.5;
const AHSAP = 0x7a5230, AHSAP_KOYU = 0x54361f, DEMIR = 0x30343a, SAMAN = 0xb59a55, SU = 0x1f5f74;
export const HAVUZ = { x: 109.5, z: -13, r: 1.2 };
export const KUCUK_HAVUZLAR = [[-12.75, -3.2, 0.75], [-12.95, -1.5, 0.6], [-12.7, 0.2, 0.75]]; // x, z, yarıçap

// Zindanda oyulmuş boşluklar: x0, z0, x1, z1 (duvar yüzünden duvar yüzüne)
const KAPILAR = [
  [-0.6, -0.15, 0.6, 0.15], [0.6, -0.15, 1.95, 0.15], [6.4, -0.15, 7.6, 0.15], [13.4, -0.15, 14.6, 0.15],
  [10.4, -3.15, 11.6, -2.85], [18.85, -12.6, 19.15, -11.4], [18.85, -7.1, 19.15, -5.9],
];
const BOSLUKLAR = [
  ...KAPILAR,
  [-1.85, 0.15, 1.85, 4.85], [-8.15, -2.85, 21.85, -0.15], [19.15, -19.85, 21.85, -2.85],
  [5.15, 0.15, 8.85, 3.85], [12.15, 0.15, 15.85, 3.85], [9.15, -6.85, 12.85, -3.15],
  [15.15, -8.35, 18.85, -4.65], [15.15, -13.85, 18.85, -10.15],
  [-13.85, -4.35, -8.15, 1.35], [21.85, -19.1, 22.02, -17.9],
];
const BAS_Z = -12.9, BAS_BOY = 0.4, BAS_ADET = 10; // zindan basamakları
const SB_X = 102.4, SB_EN = 1 / 3, SB_ADET = 9; // sarnıç basamakları

export function zeminY(x, z) {
  if (x < 22) {
    if (x < 18.95 || z > BAS_Z) return ZINDAN_Y;
    return ZINDAN_Y * (1 - Math.min(BAS_ADET, Math.floor((BAS_Z - z) / BAS_BOY) + 1) / BAS_ADET);
  }
  if (x > SB_X) return (SARNIC_Y * Math.min(SB_ADET, Math.floor((x - SB_X) / SB_EN) + 1)) / SB_ADET;
  return 0;
}

// Meşaleler: x, z ve duvarın baktığı yön
export const MESALELER = [
  [-4.2, -2.85, 0, 1], [3.4, -2.85, 0, 1], [14.6, -2.85, 0, 1], [21.85, -4.5, -1, 0], [19.15, -9.2, 1, 0],
  [21.85, -13.6, -1, 0], [19.15, -17.6, 1, 0], [-1.85, 2.9, 1, 0], [17, -13.85, 0, 1], [-10.6, -4.35, 0, 1],
  [7, 3.85, 0, -1], [-13.85, -2.3, 1, 0],
].map(([x, z, nx, nz]) => ({ x: x + nx * 0.24, z: z + nz * 0.24, y: zeminY(x + nx * 0.5, z + nz * 0.5) + 2.05, nx, nz }));

// Aynı yer hep aynı sayıyı verir (0..1); böylece komşu yüzler arasında çatlak kalmaz.
function gurultu(x, y, z) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
const dalga = (x, z) => 0.5 + 0.25 * Math.sin(x * 0.9 + 1.7 * Math.sin(z * 0.6)) + 0.25 * Math.sin(z * 1.1 + 1.3 * Math.sin(x * 0.7));

// Zindan tavanı: tabandan 3-3,3 m yukarıda, basamaklarla birlikte yükselir. Avlu kapısının önünde sur üstünü aşmaz.
export function tavanY(x, z) {
  const u = x < 19 ? 0 : Math.min(1, Math.max(0, (-12.4 - z) / 4));
  const ince = gurultu(+x.toFixed(3), 6, +z.toFixed(3));
  return (1 - u) * (ZINDAN_Y + 3.02 + 0.16 * dalga(x * 1.7, z * 1.7) + 0.12 * ince) + u * (2.81 + 0.1 * ince);
}

// Tavanın en alçak hâli, pürüzsüz: kamera altında titremeden kayar
export function zindanTavani(x, z) {
  const u = x < 19 ? 0 : Math.min(1, Math.max(0, (-12.4 - z) / 4));
  return (1 - u) * (ZINDAN_Y + 3.02) + u * 2.81;
}

// Üçgenleri malzemeye göre biriktirir, sonunda tek parça çizer.
class Yigin {
  constructor(isik) { this.p = []; this.c = []; this.isik = isik; this.renk = new THREE.Color(); }
  nokta(x, y, z, hex, ton = 1) {
    this.p.push(x, y, z);
    const r = this.renk.setHex(hex).multiplyScalar(ton);
    this.isik?.(r, x, y, z);
    this.c.push(r.r, r.g, r.b);
  }
  // Köşeler [x, y, z]; yüz "bak" noktasına döner.
  dortgen(a, b, c, d, bak, hex, ton = 1) {
    const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];
    const yon = (uy * vz - uz * vy) * (bak[0] - a[0]) + (uz * vx - ux * vz) * (bak[1] - a[1]) + (ux * vy - uy * vx) * (bak[2] - a[2]);
    for (const n of yon > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) this.nokta(n[0], n[1], n[2], hex, ton);
  }
  geo(geo, hex, ton) {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      this.nokta(x, y, z, hex, typeof ton === 'function' ? ton(x, y, z) : ton);
    }
  }
  kutu(x0, y0, z0, x1, y1, z1, hex, ton = 1, adim = 0, oynat = 0) {
    const say = (u) => (adim ? Math.max(1, Math.round(u / adim)) : 1);
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0, say(x1 - x0), say(y1 - y0), say(z1 - z0));
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    if (oynat) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = +p.getX(i).toFixed(3), y = +p.getY(i).toFixed(3), z = +p.getZ(i).toFixed(3);
        p.setXYZ(i, x + oynat * (gurultu(x, y, z) - 0.5), y + oynat * (gurultu(z, x, y) - 0.5), z + oynat * (gurultu(y, z, x) - 0.5));
      }
    }
    this.geo(g, hex, ton);
  }
  silindir(x, y0, z, r0, r1, boy, kenar, hex, ton = 1, acik = false) {
    const g = new THREE.CylinderGeometry(r1, r0, boy, kenar, 1, acik);
    g.translate(x, y0 + boy / 2, z);
    this.geo(g, hex, ton);
  }
  ekle(sahne, malzeme, dokulu = true) {
    if (!this.p.length) return;
    let g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (dokulu) g = dunyaUV(g);
    g.computeVertexNormals();
    sahne.add(new THREE.Mesh(g, malzeme));
  }
}

// Gerçek ışık yok: meşalenin aydınlığı köşe rengine işlenir.
function mesaleIsigi(r, x, y, z) {
  let g = 0;
  for (const m of MESALELER) {
    const u = (x - m.x) ** 2 + (z - m.z) ** 2 + 0.6 * (y - m.y) ** 2;
    if (u < 25) g += (1 - u / 25) ** 2 / (1 + 0.35 * u);
  }
  r.r *= 0.72 + 2.6 * g; r.g *= 0.68 + 1.6 * g; r.b *= 0.68 + 0.75 * g;
}
function suIsigi(r, x, y, z) {
  const u = Math.hypot(x - HAVUZ.x, z - HAVUZ.z, (y + 1) * 0.8);
  const g = Math.max(0, 1 - u / 7) ** 2, d = 0.75 + 0.5 * Math.max(0, Math.sin(x * 2.3 + z * 1.7 + y * 3) * Math.sin(z * 2.9 - x * 1.3 + y));
  r.r *= 0.5 + 0.35 * g * d; r.g *= 0.66 + 1.1 * g * d; r.b *= 0.82 + 1.9 * g * d;
}

const duzMalzeme = new THREE.MeshLambertMaterial({ vertexColors: true });
// Avlu toprağı: ince benekli
const toprakDokusu = (() => {
  const tuval = document.createElement('canvas'); tuval.width = tuval.height = 128;
  const c = tuval.getContext('2d');
  c.fillStyle = '#e4e4e4'; c.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1100; i++) {
    const v = 150 + Math.floor(105 * gurultu(i, 1, 1)), r = 0.5 + 2.2 * gurultu(i, 4, 4) ** 3;
    c.fillStyle = `rgba(${v},${v},${v},.55)`;
    c.beginPath(); c.arc(4 + 120 * gurultu(i, 2, 2), 4 + 120 * gurultu(i, 3, 3), r, 0, 7); c.fill();
  }
  const doku = new THREE.CanvasTexture(tuval);
  doku.wrapS = doku.wrapT = THREE.RepeatWrapping; doku.colorSpace = THREE.SRGBColorSpace; doku.anisotropy = 4;
  return doku;
})();
const toprakMalzemesi = new THREE.MeshLambertMaterial({ map: toprakDokusu, vertexColors: true });
const suMalzemesi = new THREE.MeshPhongMaterial({ vertexColors: true, emissive: 0x0a3442, specular: 0x9fd8e8, shininess: 60 });
const alevMalzemesi = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });

// ---------- Ortak eşya ----------
function fici(y, x, z, taban, r, boy) {
  const orta = r * 0.98, uc = r * 0.8;
  for (const [alt, r0, r1] of [[0, uc, orta], [0.5, orta, uc]]) y.silindir(x, taban + alt * boy, z, r0, r1, boy / 2, 10, AHSAP, 0.8 + 0.4 * gurultu(x, taban, z));
  for (const k of [0.16, 0.72]) y.silindir(x, taban + k * boy, z, r, r, boy * 0.09, 10, DEMIR, 1.2);
}
function ficilar(y, x0, z0, x1, z1, h) {
  const nx = Math.max(1, Math.round((x1 - x0) / 0.66)), nz = Math.max(1, Math.round((z1 - z0) / 0.66));
  const dx = (x1 - x0) / nx, dz = (z1 - z0) / nz, r = Math.min(dx, dz) / 2 - 0.01;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (const k of [0, 1]) fici(y, x0 + dx * (i + 0.5), z0 + dz * (j + 0.5), (k * h) / 2, r, h / 2 - 0.01);
}
function sandik(y, x0, z0, x1, z1, taban, h) {
  y.kutu(x0 + 0.03, taban, z0 + 0.03, x1 - 0.03, taban + h - 0.01, z1 - 0.03, AHSAP, 0.85);
  for (const k of [0.02, 0.45, 0.88]) y.kutu(x0, taban + k * h, z0, x1, taban + (k + 0.12) * h, z1, AHSAP_KOYU, 1.1);
  for (const x of [x0, x1 - 0.08]) for (const z of [z0, z1 - 0.08]) y.kutu(x, taban, z, x + 0.08, taban + h, z + 0.08, AHSAP_KOYU);
}
function araba(y, x0, z0, x1, z1, h) {
  const r = 0.46;
  y.kutu(x0, 0.55, z0 + 0.16, x1, 0.68, z1 - 0.16, AHSAP);
  for (const z of [z0 + 0.16, z1 - 0.22]) for (const k of [0.74, 0.96]) y.kutu(x0, k, z, x1, k + 0.17, z + 0.06, AHSAP, 0.9 + k * 0.2);
  for (const x of [x0, x1 - 0.06]) y.kutu(x, 0.68, z0 + 0.16, x + 0.06, 1.13, z1 - 0.16, AHSAP, 0.85);
  y.kutu(x0 + 0.08, 0.66, z0 + 0.24, x1 - 0.08, h - 0.08, z1 - 0.24, SAMAN, (x, yy, z) => 0.7 + 0.4 * gurultu(x, yy, z), 0.4, 0.14);
  const tekerler = x1 - x0 > 2 ? [x0 + 0.55, x1 - 0.55] : [(x0 + x1) / 2];
  for (const x of tekerler) for (const z of [z0 + 0.07, z1 - 0.07]) {
    const jant = new THREE.TorusGeometry(r - 0.05, 0.05, 5, 16); jant.translate(x, r, z); y.geo(jant, AHSAP_KOYU, 1.1);
    for (let i = 0; i < 4; i++) {
      const c = new THREE.BoxGeometry(0.05, 2 * r - 0.1, 0.05); c.rotateZ((i * Math.PI) / 4); c.translate(x, r, z); y.geo(c, AHSAP, 1);
    }
    y.kutu(x - 0.08, r - 0.08, z - 0.07, x + 0.08, r + 0.08, z + 0.07, AHSAP_KOYU);
  }
}
function halka(y, x, z, r, ic, taban, h, kenar, hex, oynat = 0) {
  const n = (i, rr, yy) => {
    const a = ((i % kenar) / kenar) * Math.PI * 2, k = rr * (1 + oynat * (gurultu(i % kenar, x, z) - 1));
    return [x + Math.cos(a) * k, yy, z + Math.sin(a) * k];
  };
  for (let i = 0; i < kenar; i++) {
    const a = ((i + 0.5) / kenar) * Math.PI * 2, dis = [x + 9 * Math.cos(a), taban, z + 9 * Math.sin(a)], ton = 0.85 + 0.3 * gurultu(i, z, x);
    y.dortgen(n(i, r, taban - 0.08), n(i + 1, r, taban - 0.08), n(i + 1, r, taban + h), n(i, r, taban + h), dis, hex, ton);
    y.dortgen(n(i, r, taban + h), n(i + 1, r, taban + h), n(i + 1, ic, taban + h), n(i, ic, taban + h), [x, 99, z], hex, ton * 1.12);
    y.dortgen(n(i, ic, taban), n(i + 1, ic, taban), n(i + 1, ic, taban + h), n(i, ic, taban + h), [x, taban + h / 2, z], hex, ton * 0.7);
  }
}
function suYuzu(y, x, z, r, taban) {
  const g = new THREE.CircleGeometry(r, 20); g.rotateX(-Math.PI / 2); g.translate(x, taban, z);
  y.geo(g, SU, (px, _, pz) => (Math.hypot(px - x, pz - z) < 0.01 ? 1.5 : 0.75));
}

// Işıma: yumuşak daireler, ekleyerek çizilir. Her biri merkez + iki yarım eksen.
function isimalar(sahne, liste) {
  const tuval = document.createElement('canvas'); tuval.width = tuval.height = 64;
  const c = tuval.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (let i = 0; i <= 8; i++) { const v = Math.round(255 * (1 - i / 8) ** 2.4); g.addColorStop(i / 8, `rgb(${v},${v},${v})`); }
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  const p = [], renkler = [], uv = [], r = new THREE.Color();
  for (const [m, a, b, hex, guc] of liste) {
    r.setHex(hex).multiplyScalar(guc);
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
      for (let i = 0; i < 3; i++) p.push(m[i] + s * a[i] + t * b[i]);
      renkler.push(r.r, r.g, r.b); uv.push((s + 1) / 2, (t + 1) / 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(renkler, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  sahne.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(tuval), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide,
  })));
}

// ---------- Zindan ----------
export function zindanKur(sahne) {
  const kaya = new Yigin(mesaleIsigi), esya = new Yigin(mesaleIsigi), su = new Yigin(), alev = new Yigin();
  const SINIR = [-15.6, -32, 22.02, 6.6];
  const cizgiler = (i) => {
    const kenar = [...new Set([SINIR[i], SINIR[i + 2], ...BOSLUKLAR.flatMap((b) => [b[i], b[i + 2]]), ...(i ? [BAS_Z, BAS_Z - BAS_BOY * BAS_ADET] : [])])].sort((a, b) => a - b);
    return kenar.flatMap((k, n) => {
      if (n === kenar.length - 1) return [k];
      const u = kenar[n + 1] - k, adet = Math.ceil(u / 0.62);
      return Array.from({ length: adet }, (_, j) => +(k + (u * j) / adet).toFixed(4));
    });
  };
  const X = cizgiler(0), Z = cizgiler(1);
  const bosta = (x, z) => BOSLUKLAR.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
  const uzaklik = (x, z) => Math.min(...BOSLUKLAR.map(([x0, z0, x1, z1]) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1))));
  const kapida = (x, z) => KAPILAR.some(([x0, z0, x1, z1]) => x > x0 - 0.1 && x < x1 + 0.1 && z > z0 - 0.1 && z < z1 + 0.1);
  // Kaya yüzü en çok 0,11 m oynar
  const oynat = (x, y, z) => {
    if (x > 21.9) return [x, z];
    const k = kapida(x, z) ? 0.05 : 0.22;
    return [x + k * (gurultu(x, y, z) - 0.5), z + k * (gurultu(z, y, x) - 0.5)];
  };
  const ust = (x, z) => {
    const d = uzaklik(x, z), b = Math.min(x - SINIR[0], z - SINIR[1], SINIR[3] - z), g = gurultu(x, 5, z);
    let y = d < 0.8 ? 2.93 + 0.12 * g : 3 + 0.25 * dalga(x, z) + 0.18 * g;
    if (b < 0.01) y = -2.6; else if (b < 0.9) y = Math.min(y, d < 0.8 ? 2.6 : 1.6 + g);
    const [ox, oz] = oynat(x, 99, z);
    return [ox, y, oz];
  };
  const DUZEY = [-1.75, -1.2, -0.65, -0.1, 0.45, 1, 1.55, 2.1, 2.55];
  const yan = (x, z, i) => {
    if (i === DUZEY.length) return ust(x, z);
    const [ox, oz] = oynat(x, i, z);
    return [ox, DUZEY[i], oz];
  };
  const nx = X.length - 1, nz = Z.length - 1;
  const bos = Array.from({ length: nx }, (_, i) => Array.from({ length: nz }, (_, j) => bosta((X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2)));
  const zeminKose = (x, z, taban) => [x, taban - 0.05 * gurultu(x, 3, z), z];
  // Tavan duvarların içine iki göz taşar; oynayan duvar yüzüyle arasında yarık kalmaz.
  const tavanli = (i, j) => {
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (bos[i + a]?.[j + b]) return true;
    return false;
  };
  const is = (x, z) => 1 - 0.55 * Math.max(0, ...MESALELER.map((m) => 1 - Math.hypot(x - m.x, z - m.z) / 0.75));
  const tavan = (x0, z0, x1, z1) => {
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, K = [[x0, z0], [mx, z0], [x1, z0], [x1, mz], [x1, z1], [mx, z1], [x0, z1], [x0, mz]];
    for (let k = 0; k < 8; k++) {
      const ton = 1 + 0.5 * gurultu(mx, k, mz); // keski izleri
      for (const [x, z] of [[mx, mz], K[k], K[(k + 1) % 8]]) kaya.nokta(x, tavanY(x, z), z, 0x98989a, ton * is(x, z));
    }
  };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x0 = X[i], x1 = X[i + 1], z0 = Z[j], z1 = Z[j + 1], mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    const komsular = [[i - 1, j, x0, z0, x0, z1], [i + 1, j, x1, z0, x1, z1], [i, j - 1, x0, z0, x1, z0], [i, j + 1, x0, z1, x1, z1]];
    kaya.dortgen(ust(x0, z0), ust(x1, z0), ust(x1, z1), ust(x0, z1), [mx, 99, mz], RENK.kaya, 0.55 + 0.35 * gurultu(mx, 1, mz));
    if (tavanli(i, j)) tavan(x0, z0, x1, z1);
    if (bos[i][j] || komsular.some(([a, b]) => bos[a]?.[b])) {
      const basamakta = mx > 18.95 && mz < BAS_Z && mz > BAS_Z - BAS_BOY * BAS_ADET;
      const t = zeminY(mx, mz);
      if (!basamakta) kaya.dortgen(zeminKose(x0, z0, t), zeminKose(x1, z0, t), zeminKose(x1, z1, t), zeminKose(x0, z1, t), [mx, 99, mz], RENK.kayaKoyu, 0.75 + 0.4 * gurultu(mx, 2, mz));
    }
    if (!bos[i][j]) continue;
    for (const [a, b, ax, az, bx, bz] of komsular) {
      if (!bos[a] || bos[a][b] !== false) continue;
      for (let k = 0; k < DUZEY.length; k++) {
        const ton = (0.72 + 0.4 * gurultu(ax + bx, k, az + bz)) * (k === 0 ? 0.75 : 1); // keski izleri, dipte rutubet
        kaya.dortgen(yan(ax, az, k), yan(bx, bz, k), yan(bx, bz, k + 1), yan(ax, az, k + 1), [mx, DUZEY[k], mz], RENK.kaya, ton);
      }
    }
  }
  // Kayaya oyulmuş basamaklar
  for (let k = 0; k < BAS_ADET; k++) {
    const z = BAS_Z - k * BAS_BOY, alt = ZINDAN_Y + (k * -ZINDAN_Y) / BAS_ADET, yk = alt - ZINDAN_Y / BAS_ADET;
    for (let n = 0; n < 6; n++) {
      const a = 19 + n * 0.5, b = a + 0.5, asin = (x) => 0.03 * gurultu(x, k, 1);
      const ton = 0.85 + 0.3 * gurultu(n, k, 4);
      kaya.dortgen([a, alt - 0.05, z], [b, alt - 0.05, z], [b, yk - asin(b), z], [a, yk - asin(a), z], [a, alt, z + 5], RENK.kayaKoyu, ton * 0.6);
      kaya.dortgen([a, yk - asin(a), z], [b, yk - asin(b), z], [b, yk, z - BAS_BOY], [a, yk, z - BAS_BOY], [a, 99, z], RENK.kaya, ton);
    }
  }
  // Kapı üstleri tavana kadar kaya
  for (const [x0, z0, x1, z1] of KAPILAR) kaya.kutu(x0 - 0.05, ZINDAN_Y + 2.2, z0, x1 + 0.05, ZINDAN_Y + 3.45, z1, RENK.kaya, 0.85, 0.45, 0.1);

  // Oyuncunun hücresindeki demirlik
  for (let x = 0.7; x < 1.9; x += 0.2) esya.silindir(x, ZINDAN_Y, 0, 0.03, 0.03, 2.2, 6, DEMIR);
  for (const k of [0.35, 1.2, 2]) esya.kutu(0.6, ZINDAN_Y + k, -0.035, 1.9, ZINDAN_Y + k + 0.06, 0.035, DEMIR, 1.2);

  // Hücrelerdeki eşya (kutuların çarpışması dunya.js'te)
  sandik(esya, 8, 3, 8.6, 3.6, ZINDAN_Y, 0.8);
  sandik(esya, 15.3, -13.7, 15.9, -13.1, ZINDAN_Y, 0.8);
  kaya.kutu(12.4, ZINDAN_Y - 0.05, 2.6, 13.4, ZINDAN_Y + 0.48, 3.6, RENK.kaya, (x, y, z) => 0.7 + 0.5 * gurultu(x, y, z), 0.32, 0.18);
  kaya.kutu(15.4, ZINDAN_Y - 0.05, -5.6, 16.2, ZINDAN_Y + 0.58, -4.9, RENK.kaya, (x, y, z) => 0.7 + 0.5 * gurultu(x, y, z), 0.32, 0.18);
  // Sedir
  esya.kutu(9.4, ZINDAN_Y + 0.3, -6.6, 11.4, ZINDAN_Y + 0.4, -6, AHSAP);
  esya.kutu(9.45, ZINDAN_Y + 0.38, -6.57, 11.35, ZINDAN_Y + 0.5, -6.03, SAMAN, (x, y, z) => 0.6 + 0.5 * gurultu(x, y, z), 0.3, 0.05);
  for (const x of [9.42, 11.28]) for (const z of [-6.58, -6.12]) esya.kutu(x, ZINDAN_Y, z, x + 0.1, ZINDAN_Y + 0.3, z + 0.1, AHSAP_KOYU);
  // Saman döküntüsü
  for (const [x, z] of [[-1, 4], [6, 3.1], [14.8, 1.2], [10, -4.3], [17.6, -5.6], [17.8, -11]]) for (let i = 0; i < 26; i++) {
    const g = new THREE.BoxGeometry(0.34, 0.012, 0.025);
    g.rotateY(i * 2.4); g.translate(x + 0.75 * (gurultu(i, x, 1) - 0.5) * 1.8, ZINDAN_Y + 0.012, z + 0.75 * (gurultu(i, z, 2) - 0.5) * 1.6);
    esya.geo(g, SAMAN, 0.6 + 0.6 * gurultu(i, 1, z));
  }
  // Dipteki üç havuz
  const isima = [];
  for (const [x, z, r] of KUCUK_HAVUZLAR) {
    halka(kaya, x, z, r, r - 0.17, ZINDAN_Y, 0.28, 14, RENK.kaya, 0.1);
    suYuzu(su, x, z, r - 0.12, ZINDAN_Y + 0.2);
    isima.push([[x, ZINDAN_Y + 0.32, z], [r * 1.2, 0, 0], [0, 0, r * 1.2], 0x2f90b0, 0.3]);
  }
  for (const { x, z, y, nx: bx, nz: bz } of MESALELER) {
    esya.kutu(x - 0.03 - Math.abs(bx) * 0.12, y - 0.38, z - 0.03 - Math.abs(bz) * 0.12, x + 0.03 + Math.abs(bx) * 0.12, y - 0.32, z + 0.03 + Math.abs(bz) * 0.12, DEMIR);
    esya.silindir(x, y - 0.55, z, 0.025, 0.045, 0.45, 6, AHSAP_KOYU);
    esya.silindir(x, y - 0.18, z, 0.05, 0.07, 0.1, 6, DEMIR);
    for (const [r, boy, hex] of [[0.075, 0.34, 0xff7a1c], [0.045, 0.24, 0xffe08a]]) {
      const g = new THREE.OctahedronGeometry(1); g.scale(r, boy / 2, r); g.translate(x, y + boy / 2 - 0.12, z); alev.geo(g, hex, 1);
    }
    const o = [x - bx * 0.08, y + 0.05, z - bz * 0.08];
    isima.push([o, [bz * 0.8, 0, bx * 0.8], [0, 0.8, 0], 0xff8a30, 0.4]);
    isima.push([[x + bx * 0.5, y - 2.02, z + bz * 0.5], [1.1, 0, 0], [0, 0, 1.1], 0xff7a20, 0.07]);
  }
  kaya.ekle(sahne, kayaMalzemesi);
  esya.ekle(sahne, duzMalzeme, false);
  su.ekle(sahne, suMalzemesi, false);
  alev.ekle(sahne, alevMalzemesi, false);
  isimalar(sahne, isima);
}

// ---------- Avlu ve surlar ----------
const tasTonu = (x, y, z) => (0.86 + 0.24 * dalga(x * 0.7 + y, z * 0.7)) * (0.82 + 0.18 * Math.min(1, Math.max(0, y) / 0.9));

export function disMekan() {
  const tas = new Yigin(), toprak = new Yigin(), esya = new Yigin();
  // Kesme taş duvar; yıkık verilirse üst sırası girintili (en çok +0,25 m)
  function duvar(x0, z0, x1, z1, h, { renk = RENK.sur, taban = 0, yikik = true } = {}) {
    tas.kutu(x0, taban - 0.05, z0, x1, taban + h, z1, renk, tasTonu, 1.3);
    if (!yikik) return;
    const uzunX = x1 - x0 > z1 - z0, a0 = uzunX ? x0 : z0, a1 = uzunX ? x1 : z1, adet = Math.max(1, Math.round((a1 - a0) / 0.55));
    for (let i = 0; i < adet; i++) {
      const g = gurultu(i, x0, z0);
      if (g < 0.45) continue;
      const a = a0 + ((a1 - a0) * i) / adet, b = a0 + ((a1 - a0) * (i + 1)) / adet, y1 = taban + h + 0.06 + 0.19 * gurultu(z0, i, x0), ton = 0.8 + 0.3 * g;
      if (uzunX) tas.kutu(a, taban + h, z0, b, y1, z1, renk, ton); else tas.kutu(x0, taban + h, a, x1, y1, b, renk, ton);
    }
  }
  return {
    yiginlar: { tas, toprak, esya },
    duvar,
    kutu: (x0, y0, z0, x1, y1, z1, renk = RENK.sur) => tas.kutu(x0, y0, z0, x1, y1, z1, renk, tasTonu),
    ficilar: (...a) => ficilar(esya, ...a),
    sandiklar(x0, z0, x1, z1, h) {
      sandik(esya, x0, z0, x1, z1, 0, h * 0.55);
      sandik(esya, x0 + 0.1, z0 + 0.06, x1 - 0.14, z1 - 0.1, h * 0.55, h * 0.45);
    },
    araba: (...a) => araba(esya, ...a),
    bitir(sahne) {
      // Avlu: toprak, aralarında döşeme taşı kalmış yollar
      for (let x = 22; x < 50; x++) for (let z = -30; z < -6; z++) {
        const yol = (z >= -20 && z < -17 && x < 33) || (x >= 42 && z >= -13 && z < -8) || (z >= -28 && z < -25 && x > 26) || (x >= 29 && x < 31);
        const dose = gurultu(x, 8, z) < (yol ? 0.82 : 0.07);
        const kose = (a, b) => [a, 0, b];
        const ton = (a, b) => 0.72 + 0.38 * dalga(a * 0.8, b * 0.8) + 0.12 * gurultu(a, 9, b);
        const y = dose ? tas : toprak, renk = dose ? RENK.surKoyu : 0xb8986a, t = dose ? 0.72 + 0.25 * gurultu(z, 1, x) : 0;
        for (const [a, b] of [[x, z], [x, z + 1], [x + 1, z + 1], [x, z], [x + 1, z + 1], [x + 1, z]]) y.nokta(...kose(a, b), renk, t || ton(a, b));
      }
      // Dökülmüş taşlar (ayağa takılmayacak kadar alçak)
      for (let i = 0; i < 90; i++) {
        const x = 22.6 + 27 * gurultu(i, 1, 7), z = -29.6 + 23.2 * gurultu(i, 2, 9), r = 0.05 + 0.09 * gurultu(i, 3, 3);
        toprak.kutu(x - r, -0.03, z - r, x + r, r * 0.9, z + r * 0.8, RENK.sur, 0.8, 0, r);
      }
      // Sur yolu
      for (let x = 50; x < 102; x += 2) tas.kutu(x, -0.12, -14.5, x + 2, 0, -7.5, RENK.surKoyu, (a, _, b) => 0.75 + 0.3 * dalga(a, b), 1.2);
      // Gardiyan odası: tahta döşeme, köşe direkleri, kuşak, kapı kirişi, silahlık
      for (let i = 0; i < 20; i++) esya.kutu(33 + i * 0.3, -0.1, -35, 33.285 + i * 0.3, 0.005, -30, AHSAP, 0.62 + 0.35 * gurultu(i, 4, 4));
      esya.kutu(33, -0.12, -35, 39, -0.02, -30, AHSAP_KOYU, 0.5);
      for (const x of [33.15, 38.81]) for (const z of [-34.85, -32.6, -30.27]) esya.kutu(x, 0, z, x + 0.04, 2.95, z + 0.12, AHSAP_KOYU);
      for (const k of [1.05, 2.8]) {
        esya.kutu(33.15, k, -34.85, 38.85, k + 0.14, -34.78, AHSAP_KOYU, 1.1);
        for (const x of [33.15, 38.815]) esya.kutu(x, k, -34.85, x + 0.035, k + 0.14, -30.15, AHSAP_KOYU, 1.1);
      }
      for (let i = 0; i < 5; i++) {
        const x = 37 + i * 0.3;
        esya.silindir(x, 0.05, -34.74, 0.018, 0.018, 2.1, 5, AHSAP);
        esya.silindir(x, 2.15, -34.74, 0.045, 0, 0.26, 4, 0x8d959c);
      }
      esya.kutu(35.1, 2.2, -30.19, 36.9, 2.4, -29.81, AHSAP_KOYU, 1.2);
      esya.kutu(35, 0.006, -34.2, 37, 0.018, -32.6, 0x7a2f28, 0.9);
      esya.kutu(35.12, 0.01, -34.08, 36.88, 0.024, -32.72, 0xb58a48, 0.8);
      // Tavanı: kirişler, tahtalar, üstünde sur başlarının ardında kalan toprak dam
      for (let i = 0; i < 6; i++) esya.kutu(33.1, 2.76, -34.5 + i * 0.8, 38.9, 2.9, -34.34 + i * 0.8, AHSAP_KOYU, 0.9 + 0.3 * gurultu(i, 2, 6));
      for (let i = 0; i < 20; i++) esya.kutu(33.1 + i * 0.29, 2.9, -34.9, 33.1 + i * 0.29 + 0.283, 2.94, -30.1, AHSAP, 0.5 + 0.3 * gurultu(i, 6, 2));
      toprak.kutu(33.1, 2.94, -34.9, 38.9, 2.985, -30.1, 0xb8986a, (x, _, z) => 0.75 + 0.35 * dalga(x, z), 1);
      // Zindan kapısının üstü
      tas.kutu(21.87, 2.6, -19.12, 22.15, 3, -17.88, RENK.sur, tasTonu);
      tas.ekle(sahne, tasMalzemesi);
      toprak.ekle(sahne, toprakMalzemesi);
      esya.ekle(sahne, duzMalzeme, false);
    },
  };
}

// ---------- Sarnıç ----------
export function sarnicKur(sahne) {
  const tas = new Yigin((r, x, y, z) => { // dış yüzler sur taşı rengindedir
    if (x < 101.846 || x > 120.16 || z < -18.16 || z > -4.844 || y > 4.75) r.setHex(RENK.sur).multiplyScalar(tasTonu(x, y, z)); else suIsigi(r, x, y, z);
  });
  const su = new Yigin(), TAS = 0xa8a293, KOYU = 0x7d7b72;
  const TABAN = SARNIC_Y, OMUZ = 2.4, XB = 102.15, XS = 116.85;
  const ton = (x, y, z) => (0.8 + 0.28 * dalga(x + y, z)) * (y < TABAN + 0.5 ? 0.72 : 1);
  const kutu = (x0, z0, x1, z1, y1 = 3, y0 = TABAN - 0.1) => tas.kutu(x0, y0, z0, x1, y1, z1, TAS, ton, 0.9);
  kutu(101.85, -18.15, 102.15, -9.5); kutu(101.85, -7.5, 102.15, -4.85);
  kutu(101.85, -9.5, 102.15, -7.5, -0.02); kutu(101.85, -9.5, 102.15, -7.5, 3, 2.6);
  kutu(101.85, -18.15, 120.15, -17.85); kutu(101.85, -5.15, 120.15, -4.85);
  kutu(116.85, -18.15, 117.15, -11.6); kutu(116.85, -10.4, 117.15, -4.85); kutu(116.85, -11.6, 117.15, -10.4, 3, TABAN + 2.2);
  kutu(119.85, -18.15, 120.15, -4.85);
  // Zemin ve bütün en boyunca inen basamaklar
  const kare = (x0, z0, x1, z1, y, t) => tas.dortgen([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [x0, 99, z0], KOYU, t);
  for (let z = -18; z < -5; z++) {
    kare(102, z, SB_X, z + 1, 0, 0.9);
    for (let k = 0; k < SB_ADET; k++) {
      const x = SB_X + k * SB_EN, ust = (TABAN * k) / SB_ADET, alt = (TABAN * (k + 1)) / SB_ADET, t = 0.85 + 0.35 * gurultu(z, k, 6);
      tas.dortgen([x, alt, z], [x, alt, z + 1], [x, ust, z + 1], [x, ust, z], [x + 5, alt, z], KOYU, t * 0.6);
      kare(x, z, x + SB_EN, z + 1, alt, t);
      kare(x, z, x + 0.05, z + 1, alt + 0.004, t * 0.6); // basamak dibindeki gölge
    }
    for (let x = SB_X + SB_ADET * SB_EN; x < 120; x += 0.8) kare(x, z, Math.min(120, x + 0.8), z + 1, TABAN, 0.8 + 0.4 * gurultu(x, 1, z));
  }
  // Ayaklar: gövde, taban, üzengi taşı
  const AYAK_X = [105, 109.2, 113.4];
  for (const x of AYAK_X) for (const z of [-9.3, -16.7]) {
    kutu(x - 0.3, z - 0.3, x + 0.3, z + 0.3, OMUZ + 0.3);
    kutu(x - 0.38, z - 0.38, x + 0.38, z + 0.38, TABAN + 0.25);
    kutu(x - 0.36, z - 0.36, x + 0.36, z + 0.36, OMUZ, OMUZ - 0.13); kutu(x - 0.42, z - 0.42, x + 0.42, z + 0.42, OMUZ + 0.1, OMUZ);
  }
  // Taş dam: yalnız dış yüzleri vardır, içeriden görünmez
  const D = [101.7, -18.3, 120.3, -4.7], SACAK = 4.8, SIRT = 5.5, ORTA_Z = (D[1] + D[3]) / 2, ic = [111, 3, ORTA_Z];
  const dis = (a, b, c, d) => { // yüz binanın ortasından dışarı bakar
    const o = [0, 1, 2].map((i) => (a[i] + b[i] + c[i] + d[i]) / 4);
    tas.dortgen(a, b, c, d, o.map((v, i) => 2 * v - ic[i]), RENK.sur);
  };
  for (const x of [D[0], D[2]]) {
    for (let z = D[1]; z < D[3] - 0.01; z += 1.7) dis([x, 3, z], [x, 3, z + 1.7], [x, SACAK, z + 1.7], [x, SACAK, z]);
    dis([x, SACAK, D[1]], [x, SACAK, D[3]], [x, SIRT, ORTA_Z], [x, SIRT, ORTA_Z]);
  }
  for (let x = D[0]; x < D[2] - 0.01; x += 1.55) for (const z of [D[1], D[3]]) {
    dis([x, 3, z], [x + 1.55, 3, z], [x + 1.55, SACAK, z], [x, SACAK, z]);
    dis([x, SACAK, z], [x + 1.55, SACAK, z], [x + 1.55, SIRT, ORTA_Z], [x, SIRT, ORTA_Z]);
  }
  for (const [x0, z0, x1, z1] of [[D[0], D[1], 101.85, D[3]], [120.15, D[1], D[2], D[3]], [D[0], D[1], D[2], -18.15], [D[0], -4.85, D[2], D[3]]]) {
    tas.dortgen([x0, 3, z0], [x1, 3, z0], [x1, 3, z1], [x0, 3, z1], [x0, -9, z0], RENK.sur); // saçak altı
  }
  // Sur yolundan ve gedikten görünen dış yüzler
  for (const [z0, z1, y0] of [[-18.15, -9.5, -0.1], [-9.5, -7.5, 2.6], [-7.5, -4.85, -0.1]]) dis([101.845, y0, z0], [101.845, y0, z1], [101.845, 3, z1], [101.845, 3, z0]);
  dis([101.85, TABAN, -4.843], [120.15, TABAN, -4.843], [120.15, 3, -4.843], [101.85, 3, -4.843]);
  // Sur korkuluklarının batı duvarının iç yüzüne denk gelen uçlarını örter
  for (const [z0, z1] of [[-14.7, -14.3], [-7.5, -7.3]]) tas.dortgen([102.157, 0, z0], [102.157, 0, z1], [102.157, 1.2, z1], [102.157, 1.2, z0], [105, 0, z0], TAS, 0.9);
  // Geçidin beşik tonozu
  for (let i = 0; i < 8; i++) {
    const n = (k, z) => [118.5 - 1.38 * Math.cos((Math.PI * k) / 8), TABAN + 2.3 + 0.95 * Math.sin((Math.PI * k) / 8), z];
    for (let z = -17.9; z < -5.2; z += 1.28) tas.dortgen(n(i, z), n(i + 1, z), n(i + 1, z + 1.28), n(i, z + 1.28), [118.5, -9, z], TAS, 0.7 + 0.25 * gurultu(i, 2, z));
  }
  // Tonozlar tek yüzlüdür
  for (const [z0, z1, yuk] of [[-17.85, -16.7, 0.45], [-16.7, -9.3, 2.3], [-9.3, -5.15, 1.6]]) {
    const N = 14, orta = (z0 + z1) / 2, yari = (z1 - z0) / 2, r = (yari * yari + yuk * yuk) / (2 * yuk), acik = Math.asin(yari / r) * (yuk > yari ? -1 : 1);
    const nokta = (i, x, dus = 0) => {
      const a = -acik + (2 * acik * i) / N;
      return [x, OMUZ + yuk - r + (r - dus) * Math.cos(a), orta + (r - dus) * Math.sin(a)];
    };
    for (let i = 0; i < N; i++) {
      for (let x = XB; x < XS - 0.01; x += 1.05) {
        const s = Math.min(XS, x + 1.05);
        tas.dortgen(nokta(i, x), nokta(i + 1, x), nokta(i + 1, s), nokta(i, s), [x, -9, orta], TAS, ton(x, 1, i) * 0.85);
      }
      // Alın duvarı (yarım ay)
      for (const [x, yon] of [[XB + 0.005, 1], [XS - 0.005, -1]]) {
        const a = nokta(i, x), b = nokta(i + 1, x);
        if (Math.max(a[1], b[1]) > 3) tas.dortgen([x, 2.95, a[2]], [x, 2.95, b[2]], [x, Math.max(3, b[1]), b[2]], [x, Math.max(3, a[1]), a[2]], [x + yon, 3, orta], TAS, 0.9);
      }
      // İnce kaburga kemerler
      if (yari < 1) continue;
      for (const x of AYAK_X) {
        const t = 0.95 + 0.35 * gurultu(i, x, z0);
        const a0 = nokta(i, x - 0.17, 0.24), b0 = nokta(i + 1, x - 0.17, 0.24), a1 = nokta(i, x + 0.17, 0.24), b1 = nokta(i + 1, x + 0.17, 0.24);
        tas.dortgen(a0, b0, b1, a1, [x, -9, orta], TAS, t);
        tas.dortgen(a0, b0, nokta(i + 1, x - 0.17), nokta(i, x - 0.17), [x - 9, a0[1], a0[2]], TAS, t * 0.85);
        tas.dortgen(a1, b1, nokta(i + 1, x + 0.17), nokta(i, x + 0.17), [x + 9, a0[1], a0[2]], TAS, t * 0.85);
      }
    }
  }
  // Geçit kapısının taş çerçevesi ve sivri kemeri
  for (const z of [-11.86, -10.4]) kutu(116.82, z, 116.9, z + 0.26, TABAN + 2.2);
  for (let i = 0; i < 9; i++) {
    const a = (Math.PI * (i + 0.5)) / 9, g = new THREE.BoxGeometry(0.16, 0.34, 0.29);
    g.rotateX(a - Math.PI / 2); g.translate(116.9, TABAN + 2.2 + 0.78 * Math.sin(a), -11 - 0.73 * Math.cos(a));
    tas.geo(g, TAS, 1.35 + 0.35 * gurultu(i, 7, 7));
  }
  // Yuvarlak havuz
  halka(tas, HAVUZ.x, HAVUZ.z, HAVUZ.r, HAVUZ.r - 0.24, TABAN, 0.4, 20, TAS);
  suYuzu(su, HAVUZ.x, HAVUZ.z, HAVUZ.r - 0.2, TABAN + 0.3);
  tas.ekle(sahne, tasMalzemesi);
  su.ekle(sahne, suMalzemesi, false);
  const isima = [[[HAVUZ.x, TABAN + 0.43, HAVUZ.z], [1.5, 0, 0], [0, 0, 1.5], 0x3aa8cc, 0.22]];
  for (let i = 0; i < 22; i++) { // ıslak zeminde ve suda parıltı
    const x = 106 + 10.4 * gurultu(i, 1, 1), z = -17.4 + 11.8 * gurultu(i, 2, 2), b = 0.25 + 0.55 * gurultu(i, 3, 3);
    if (Math.hypot(x - HAVUZ.x, z - HAVUZ.z) > 2) isima.push([[x, TABAN + 0.015, z], [b * 1.5, 0, 0], [0, 0, b * 0.22], 0x5fb4cc, 0.1]);
  }
  for (let i = 0; i < 5; i++) isima.push([[HAVUZ.x - 0.6 + 0.3 * i, TABAN + 0.31, HAVUZ.z + 0.9 * (gurultu(i, 5, 5) - 0.5)], [0.22, 0, 0.05], [-0.01, 0, 0.04], 0xa8dcec, 0.45]);
  isimalar(sahne, isima);
}
