// Kalenin dışarıdan görünüşü: kaya, surların dış yüzü, burçlar. Yalnız görüntü, çarpışması yok.
import * as THREE from 'three';
import { tasMalzemesi, kayaMalzemesi, dunyaUV, RENK } from './doku.js';

const YER = -28;
// Kayanın oturduğu yerler: a-b çizgisi (ya da kutu), sur dibinde kaya yüksekliği (ayak)
const KUTULAR = [ // x0, x1, z0, z1, ayak
  [-10, 22, -21, 6.5, -8], [22, 50, -30.5, -5.5, -8], [32.5, 39.5, -35.5, -30, -9],
  [50, 102, -14.8, -7.2, -7.5], [102, 120.5, -18.5, -4.5, -8],
  [97, 101.5, -7.2, 0.5, -6], // gedikten inen yamacın altı
  [120, 136, -20, -7, -9], [134, 152, -30, -2, -10],
];
const SIRTLAR = [ // x0, z0, ayak0, x1, z1, ayak1, yarıçap
  [148, -26, -9, 160, -38, -14, 3], [160, -38, -14, 178, -50, -22, 3],
  [148, -4, -9, 157, 16, -15, 3], [157, 16, -15, 164, 34, -22, 3], [164, 34, -23, 143, 45, -25, 2],
  [-9, -20, -9, -18, -27, -13, 4], [30, -6, -9, 30, 5, -13, 4], [50, -30, -9, 55, -39, -14, 4],
];

let tohum = 1122;
function rast(a = 0, b = 1) {
  tohum = (tohum + 0x6d2b79f5) | 0;
  let t = Math.imul(tohum ^ (tohum >>> 15), 1 | tohum);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return a + (b - a) * (((t ^ (t >>> 14)) >>> 0) / 4294967296);
}
// Konuma bağlı, yumuşak gürültü (-1..1)
function kose2(i, j) {
  let t = Math.imul(i, 374761393) + Math.imul(j, 668265263);
  t = Math.imul(t ^ (t >>> 13), 1274126177);
  return ((t ^ (t >>> 16)) >>> 0) / 2147483648 - 1;
}
function gurultu(x, z) {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j;
  const s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  return (kose2(i, j) * (1 - s) + kose2(i + 1, j) * s) * (1 - t) + (kose2(i, j + 1) * (1 - s) + kose2(i + 1, j + 1) * s) * t;
}
const sinirla = (v, a, b) => Math.max(a, Math.min(b, v));

// Her oturma yeri için uzaklık ve ayak yüksekliği verir
function yerler(x, z, yap) {
  for (const [x0, x1, z0, z1, ayak] of KUTULAR) yap(Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)), ayak);
  for (const [x0, z0, a0, x1, z1, a1, r] of SIRTLAR) {
    const dx = x1 - x0, dz = z1 - z0;
    const t = sinirla(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz), 0, 1);
    yap(Math.max(0, Math.hypot(x - x0 - dx * t, z - z0 - dz * t) - r), a0 + (a1 - a0) * t);
  }
}
export function kaleyeUzaklik(x, z) {
  let enAz = Infinity;
  yerler(x, z, (d) => { enAz = Math.min(enAz, d); });
  return enAz;
}
export function kayaBoyu(x, z) {
  const ayakOyna = 2.6 * gurultu(x * 0.11 + 7, z * 0.11);
  const kabarik = 3.2 * gurultu(x * 0.13, z * 0.13 + 40) + 1.2 * gurultu(x * 0.37, z * 0.37);
  let y = YER - 1;
  yerler(x, z, (d, ayak) => {
    const ust = Math.max(ayak + ayakOyna, YER + 0.5);
    const t = Math.max(0, d - 0.8 + Math.min(1, d / 4) * kabarik) / 15;
    // Üstte dik yalpa, altta döküntü eteği
    const p = t < 0.55 ? 0.86 * (t / 0.55) ** 1.25 : 0.86 + 0.14 * Math.min(1, (t - 0.55) / 0.6);
    y = Math.max(y, ust + (YER - 1 - ust) * p);
  });
  return y;
}
// Düşey yarıklar: 0 (yarık yok) .. 1 (yarığın dibi)
const yarik = (x, z) => Math.max(0, 1 - Math.abs(gurultu(x * 0.21 + 3, z * 0.21 + 9)) * 5.5);

export function kaleKur(sahne) {
  tohum = 1122;
  const renk = new THREE.Color(), renk2 = new THREE.Color();
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();

  const yigin = () => ({ kose: [], renk: [] });
  const tas = yigin(), kaya = yigin();
  const ucgen = (y, a, b, c, ra, rb = ra, rc = ra) => {
    y.kose.push(...a, ...b, ...c); y.renk.push(...ra, ...rb, ...rc);
  };
  // Dört köşe; dis: yüzün bakması gereken yön
  function dortgen(y, a, b, c, d, dis, ra, rb = ra, rc = ra, rd = ra) {
    va.set(...a); vb.set(...b).sub(va); vc.set(...c).sub(va);
    if (vb.lengthSq() < 1e-8) { vb.set(...c).sub(va); vc.set(...d).sub(va); }
    vb.cross(vc);
    if (vb.x * dis[0] + vb.y * dis[1] + vb.z * dis[2] >= 0) { ucgen(y, a, b, c, ra, rb, rc); ucgen(y, a, c, d, ra, rc, rd); }
    else { ucgen(y, a, c, b, ra, rc, rb); ucgen(y, a, d, c, ra, rd, rc); }
  }
  const bagla = (y, malzeme) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(y.kose, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(y.renk, 3));
    geo.computeVertexNormals();
    const ag = new THREE.Mesh(dunyaUV(geo), malzeme);
    sahne.add(ag);
    return ag;
  };

  // ---------- Kaya ----------
  const ADIM = 1.45, X0 = -42, Z0 = -78, NX = 164, NZ = 106;
  const izgara = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const x = X0 + i * ADIM + rast(-0.42, 0.42), z = Z0 + j * ADIM + rast(-0.42, 0.42);
    const d = kaleyeUzaklik(x, z);
    let y = kayaBoyu(x, z), koyu = 0;
    if (d > 0.7 && y > YER - 0.5) {
      koyu = yarik(x, z) * Math.min(1, d / 2);
      y -= koyu * 3.4;
      y += Math.min(1, d / 3) * (rast(-0.5, 0.5) + 0.9 * Math.sin(y * 1.15 + gurultu(x * 0.1, z * 0.1) * 4)); // raflar
    } else if (x > -9 && x < 21 && z > -20 && z < 5.5) y = -3; // zindanın altı
    izgara.push([x, y, z, koyu]);
  }
  const kayaRengi = (a, b, c) => {
    va.set(a[0], a[1], a[2]); vb.set(b[0], b[1], b[2]).sub(va); vc.set(c[0], c[1], c[2]).sub(va); vb.cross(vc).normalize();
    const x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3, z = (a[2] + b[2] + c[2]) / 3;
    const duz = sinirla((vb.y - 0.55) / 0.3, 0, 1), koyu = (a[3] + b[3] + c[3]) / 3;
    renk.setHex(0xbba78a).lerp(renk2.setHex(0x9f917e), sinirla(0.5 + gurultu(x * 0.09, z * 0.09 + y * 0.1), 0, 1));
    renk.lerp(renk2.setHex(0xb98a62), 0.45 * Math.max(0, gurultu(x * 0.06 + 20, z * 0.06 + y * 0.05))); // demirli, kızıl lekeler
    renk.lerp(renk2.setHex(RENK.kayaKoyu), koyu * 0.85);
    renk.lerp(renk2.setHex(0xb59a5c), duz * sinirla(0.55 + gurultu(x * 0.2, z * 0.2), 0, 1) * (1 - koyu)); // kuru ot
    renk.multiplyScalar(1.32 * rast(0.9, 1.07) * (0.8 + 0.25 * sinirla((y - YER) / 16, 0, 1)));
    return renk.toArray();
  };
  const n = NX + 1;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a = izgara[j * n + i], b = izgara[(j + 1) * n + i], c = izgara[(j + 1) * n + i + 1], d = izgara[j * n + i + 1];
    if (Math.max(a[1], b[1], c[1], d[1]) < YER - 0.05) continue;
    const u = (i + j) % 2 ? [[a, b, d], [d, b, c]] : [[a, b, c], [a, c, d]];
    for (const [p, q, r] of u) ucgen(kaya, p.slice(0, 3), q.slice(0, 3), r.slice(0, 3), kayaRengi(p, q, r));
  }
  // Yuvarlanmış iri kaya blokları
  const top = new THREE.IcosahedronGeometry(1, 1).attributes.position;
  for (let k = 0, dene = 0; k < 170 && dene < 9000; dene++) {
    const x = rast(-26, 190), z = rast(-60, 56), d = kaleyeUzaklik(x, z);
    if (d < 1.5 || d > 10) continue;
    k++;
    const r = rast(1.8, 4.4), sx = r * rast(0.8, 1.3), sy = r * rast(0.8, 1.3), sz = r * rast(0.8, 1.3);
    const enAlt = Math.min(...[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([u, v]) => kayaBoyu(x + u * sx * 0.8, z + v * sz * 0.8)));
    const y0 = Math.min(enAlt, -4 - sy) - 0.1 * sy, don = rast(0, 6.3), fark = rast(0, 90);
    const nokta = (i) => {
      const px = top.getX(i), py = top.getY(i), pz = top.getZ(i);
      const s = 1 + 0.24 * gurultu(px * 1.7 + fark, pz * 1.7 + py * 2.1);
      const qx = px * sx * s, qz = pz * sz * s;
      return [x + qx * Math.cos(don) - qz * Math.sin(don), y0 + py * sy * s * (py < 0 ? 2.4 : 1), z + qx * Math.sin(don) + qz * Math.cos(don), py < -0.3 ? 0.4 : 0];
    };
    for (let i = 0; i < top.count; i += 3) {
      const p = nokta(i), q = nokta(i + 1), w = nokta(i + 2);
      ucgen(kaya, p.slice(0, 3), q.slice(0, 3), w.slice(0, 3), kayaRengi(p, q, w));
    }
  }
  // Gedikten (x 99-101, z -7,5) güneye inen yamaç; sarnıcın içine taşmasın diye ızgarası ayrı
  const yx = [92.5, 94, 95.3, 96.3, 97.2, 98.1, 99, 99.9, 100.8, 101.75, 102.6, 103.4, 104.4, 105.8, 107.5];
  const yz = [-7.3, -6.5, -5.7, -4.75, -3.9, -3, -2.1, -1.2, -0.3, 0.6, 1.7, 3, 4.6, 6.4];
  const yamac = yz.map((z) => yx.map((x) => {
    const dis = Math.hypot(Math.max(97.2 - x, 0, x - 103.4), Math.max(0, z - 0.6));
    const y = -0.6 - 0.4 * (Math.min(z, 0.6) + 7) - 1.7 * dis ** 1.3 + rast(-0.13, 0.13) * (1 + dis * 2);
    return [x, Math.min(y, -0.45), z, dis > 0 ? yarik(x, z) : 0];
  }));
  for (let j = 0; j < yz.length - 1; j++) for (let i = 0; i < yx.length - 1; i++) {
    if (yx[i] > 101.7 && yz[j] < -4.8) continue;
    const a = yamac[j][i], b = yamac[j + 1][i], c = yamac[j + 1][i + 1], d = yamac[j][i + 1];
    for (const [p, q, w] of [[a, b, c], [a, c, d]]) ucgen(kaya, p.slice(0, 3), q.slice(0, 3), w.slice(0, 3), kayaRengi(p, q, w));
  }
  bagla(kaya, kayaMalzemesi);

  // ---------- Duvar yüzleri ----------
  // Taşın rengi: ton farkı, tepeden inen koyu izler, açık onarım yamaları
  function tasRengi(x, y, z, ust, taban, ton) {
    const s = x + z * 1.31;
    renk.setHex(taban).lerp(renk2.setHex(RENK.surKoyu), sinirla(0.35 + 0.6 * gurultu(s * 0.14 + 50, y * 0.17), 0, 1));
    const iz = Math.max(0, gurultu(s * 0.45, 3 + ust)) * sinirla(1 - (ust - y) / 9, 0, 1);
    renk.lerp(renk2.setHex(0x7a6247), iz * 0.7);
    if (gurultu(s * 0.1 + 11, y * 0.13 + 30) > 0.42) renk.lerp(renk2.setHex(RENK.surAcik), 0.55);
    return renk.multiplyScalar(ton * 1.22).toArray();
  }
  // p-q arasında dış yüz. ust: sayı ya da (oran)=>yükseklik. yat: aşağı indikçe dışa açılma (m/m)
  function yuz(p, q, dis, ust, alt, { renk: taban = RENK.sur, yat = 0.05, ton = 1, hucre = 2.6 } = {}) {
    const boy = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = Math.max(1, Math.round(boy / hucre));
    const ustY = typeof ust === 'function' ? ust : () => ust, altY = typeof alt === 'function' ? alt : () => alt;
    const enUst = Math.max(ustY(0), ustY(0.5), ustY(1));
    const ny = Math.max(1, Math.round((enUst - Math.min(altY(0), altY(1))) / hucre));
    const nk = (i, k) => {
      const t = i / nx, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t;
      const u = ustY(t), y = u + (altY(t) - u) * (k / ny), a = (enUst - y) * yat;
      // Köşelerde de tutsun diye yatıklık köşe yönünden gelir
      const kx = dis.p[0] + (dis.q[0] - dis.p[0]) * t, kz = dis.p[1] + (dis.q[1] - dis.p[1]) * t;
      return [x + kx * a, y, z + kz * a];
    };
    const yon = [(dis.p[0] + dis.q[0]) / 2, 0, (dis.p[1] + dis.q[1]) / 2];
    for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) {
      const c = [nk(i, k), nk(i, k + 1), nk(i + 1, k + 1), nk(i + 1, k)];
      dortgen(tas, ...c, yon, ...c.map((v) => tasRengi(...v, enUst, taban, ton)));
    }
  }
  const dibi = (x, z) => Math.min(-4, kayaBoyu(x, z)) - 3;

  // Oyun alanlarının dış yüzü: noktalar sırayla, dış yön (dx,dz) ile
  function disYuz(x0, z0, x1, z1, dx, dz, ust, secenek) {
    const kapak = 0.14, tx = Math.sign(x1 - x0), tz = Math.sign(z1 - z0); // uçlar yana da açılır, köşede yarık kalmaz
    const p = [x0 + (dx - tx) * 0.06, z0 + (dz - tz) * 0.06], q = [x1 + (dx + tx) * 0.06, z1 + (dz + tz) * 0.06];
    yuz(p, q, { p: [dx - tx, dz - tz], q: [dx + tx, dz + tz] }, ust, (t) => dibi(p[0] + (q[0] - p[0]) * t + dx * 1.2, p[1] + (q[1] - p[1]) * t + dz * 1.2), secenek);
    dortgen(tas, [p[0], ust, p[1]], [q[0], ust, q[1]], [q[0] - dx * kapak, ust, q[1] - dz * kapak], [p[0] - dx * kapak, ust, p[1] - dz * kapak], [0, 1, 0], renk.setHex(RENK.surAcik).toArray());
  }

  // ---------- Burçlar ----------
  const burcYonleri = (nokta) => {
    const mx = nokta.reduce((t, p) => t + p[0], 0) / nokta.length, mz = nokta.reduce((t, p) => t + p[1], 0) / nokta.length;
    return { mx, mz, yon: nokta.map(([x, z]) => { const b = Math.hypot(x - mx, z - mz); return [(x - mx) / b, (z - mz) / b]; }) };
  };
  // Çokgen burç. dis: siper boyu; mazgal: dişli mi; ust kenar başına yükseklik olabilir
  function burc(nokta, ust, alt, s = {}) {
    const { yon, mx, mz } = burcYonleri(nokta), m = nokta.length;
    const siper = s.siper ?? 0.9, doseme = ust - siper;
    nokta.forEach((p, i) => {
      const j = (i + 1) % m, q = nokta[j];
      yuz(p, q, { p: yon[i], q: yon[j] }, ust, alt, { ...s, ton: (s.ton ?? 1) * (0.93 + 0.12 * Math.abs(kose2(i + (mx | 0), mz | 0))) });
      const ic = (v, k, e) => [v[0] - yon[k][0] * e, v[1] - yon[k][1] * e];
      const a = ic(p, i, 0.6), b = ic(q, j, 0.6), acik = renk.setHex(s.renk ?? RENK.surAcik).multiplyScalar(1.05).toArray();
      dortgen(tas, [p[0], ust, p[1]], [q[0], ust, q[1]], [b[0], ust, b[1]], [a[0], ust, a[1]], [0, 1, 0], acik);
      if (siper > 0) dortgen(tas, [a[0], ust, a[1]], [b[0], ust, b[1]], [b[0], doseme, b[1]], [a[0], doseme, a[1]], [-yon[i][0] - yon[j][0], 0, -yon[i][1] - yon[j][1]], renk.setHex(RENK.surKoyu).toArray());
      ucgen2(a, b, [mx, mz], doseme);
      if (s.mazgal) {
        const boy = Math.hypot(q[0] - p[0], q[1] - p[1]), adet = Math.max(1, Math.floor(boy / 2));
        for (let k = 0; k < adet; k++) {
          const t0 = (k + 0.22) / adet, t1 = (k + 0.78) / adet, ar = (u, v, t) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
          prizma([ar(p, q, t0), ar(p, q, t1), ar(a, b, t1), ar(a, b, t0)], ust + s.mazgal, ust, s.renk);
        }
      }
    });
  }
  function ucgen2(a, b, c, y) {
    dortgen(tas, [a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [c[0], y, c[1]], [0, 1, 0], renk.setHex(0xa8946c).toArray());
  }
  function prizma(nokta, ust, alt, taban = RENK.sur) {
    const { yon } = burcYonleri(nokta), r = renk.setHex(taban).toArray();
    nokta.forEach((p, i) => {
      const j = (i + 1) % nokta.length, q = nokta[j];
      dortgen(tas, [p[0], ust, p[1]], [q[0], ust, q[1]], [q[0], alt, q[1]], [p[0], alt, p[1]], [yon[i][0] + yon[j][0], 0, yon[i][1] + yon[j][1]], r);
    });
    dortgen(tas, ...nokta.map(([x, z]) => [x, ust, z]), [0, 1, 0], r);
  }
  // Yıkık üst kısım: dışı moloz, tepesi dişli, içi boş
  function yikikTac(nokta, alt, boyF, kalin) {
    const { yon } = burcYonleri(nokta), dis = [], ic = [], tepe = [];
    nokta.forEach((p, i) => {
      const j = (i + 1) % nokta.length, q = nokta[j], adet = Math.max(2, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.1));
      for (let k = 0; k < adet; k++) {
        const t = k / adet, x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t;
        const nx = yon[i][0] + (yon[j][0] - yon[i][0]) * t, nz = yon[i][1] + (yon[j][1] - yon[i][1]) * t;
        dis.push([x, z, nx, nz]); ic.push([x - nx * kalin, z - nz * kalin]);
        tepe.push(Math.max(0.3, boyF(x, z) + rast(-0.45, 0.45)));
      }
    });
    const K = 5, m = dis.length;
    const nokta3 = dis.map(([x, z, nx, nz], i) => Array.from({ length: K + 1 }, (_, k) => {
      const e = k === 0 ? 0 : rast(-0.45, 0.2) - (k === K ? 0.6 : 0);
      return [x + nx * e, alt + tepe[i] * (k / K), z + nz * e];
    }));
    const moloz = (v) => renk.setHex(0xb89a70).lerp(renk2.setHex(0x8c6f50), sinirla(0.5 + gurultu(v[0] * 0.5 + v[1], v[2] * 0.5 + v[1] * 0.6), 0, 1)).multiplyScalar(1.15 * rast(0.85, 1.1)).toArray();
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % m, yonu = [dis[i][2] + dis[j][2], 0, dis[i][3] + dis[j][3]], ters = [-yonu[0], 0, -yonu[2]];
      for (let k = 0; k < K; k++) {
        const c = [nokta3[i][k], nokta3[j][k], nokta3[j][k + 1], nokta3[i][k + 1]];
        dortgen(tas, ...c, yonu, ...c.map(moloz));
      }
      const a = nokta3[i][K], b = nokta3[j][K], ia = [ic[i][0], a[1] - 0.5, ic[i][1]], ib = [ic[j][0], b[1] - 0.5, ic[j][1]];
      dortgen(tas, a, b, ib, ia, [0, 1, 0], ...[a, b, ib, ia].map(moloz));
      dortgen(tas, ia, ib, [ib[0], alt, ib[2]], [ia[0], alt, ia[2]], ters, moloz(ia), moloz(ib));
    }
  }
  // Serbest duran sur parçası: iki yüz, üst ve uçlar; basamak basamak iner
  function sur(p, q, ust0, ust1, basamak, s = {}) {
    const boy = Math.hypot(q[0] - p[0], q[1] - p[1]), tx = (q[0] - p[0]) / boy, tz = (q[1] - p[1]) / boy, k = s.kalin ?? 0.9;
    for (let i = 0; i < basamak; i++) {
      const t0 = i / basamak, t1 = (i + 1) / basamak, ust = basamak > 1 ? ust0 + (ust1 - ust0) * (i / (basamak - 1)) : ust0;
      const a = [p[0] + tx * boy * t0, p[1] + tz * boy * t0], b = [p[0] + tx * boy * t1, p[1] + tz * boy * t1];
      for (const y of [1, -1]) {
        const d = [-tz * y, tx * y], a1 = [a[0] + d[0] * k, a[1] + d[1] * k], b1 = [b[0] + d[0] * k, b[1] + d[1] * k];
        yuz(a1, b1, { p: d, q: d }, ust, (t) => Math.min(ust - 2, dibi(a1[0] + (b1[0] - a1[0]) * t, a1[1] + (b1[1] - a1[1]) * t)), { yat: 0.03, ...s });
      }
      const kose = [[a, 1], [b, 1], [b, -1], [a, -1]].map(([v, y]) => [v[0] - tz * y * k, v[1] + tx * y * k]);
      dortgen(tas, ...kose.map(([x, z]) => [x, ust, z]), [0, 1, 0], renk.setHex(RENK.surAcik).toArray());
      for (const [u, w, y] of [[kose[0], kose[3], -1], [kose[1], kose[2], 1]]) dortgen(tas, [u[0], ust, u[1]], [w[0], ust, w[1]], [w[0], ust - 9, w[1]], [u[0], ust - 9, u[1]], [tx * y, 0, tz * y], renk.setHex(RENK.surKoyu).toArray());
      if (s.mazgal) for (let m = 0.4; m < boy / basamak - 0.9; m += 2) {
        const ic = 0.35, f = (o, e) => [a[0] + tx * o - tz * e, a[1] + tz * o + tx * e];
        prizma([f(m, k), f(m + 1, k), f(m + 1, k - ic), f(m, k - ic)], ust + 0.7, ust);
        prizma([f(m, -k), f(m + 1, -k), f(m + 1, -k + ic), f(m, -k + ic)], ust + 0.7, ust);
      }
    }
  }
  const cokgen = (x, z, r, kenar, aci = 0) => Array.from({ length: kenar }, (_, i) => {
    const a = aci + (i / kenar) * Math.PI * 2; return [x + Math.cos(a) * r, z + Math.sin(a) * r];
  });

  // Seyir yolu, avlu, gardiyan odası, sarnıç ve zindan bloğunun dış yüzleri.
  // İç köşelerde yüz biraz erken biter; uçlar yana açıldığı için odaların içine girmesin.
  disYuz(50.2, -14.65, 101.9, -14.65, 0, -1, 1.08); disYuz(50.2, -7.35, 97.2, -7.35, 0, 1, 1.08);
  disYuz(97.2, -7.35, 101.85, -7.35, 0, 1, -0.06); // gedik: güney korkuluğu burada yıkılır
  disYuz(22, -30.15, 32.65, -30.15, 0, -1, 2.96); disYuz(39.35, -30.15, 50.2, -30.15, 0, -1, 2.96);
  disYuz(22.3, -5.85, 50.2, -5.85, 0, 1, 2.96);
  disYuz(50.15, -30.2, 50.15, -14.9, 1, 0, 2.96); disYuz(50.15, -7.1, 50.15, -5.8, 1, 0, 2.96);
  disYuz(21.85, -30.2, 21.85, -20.7, -1, 0, 2.96);
  disYuz(32.85, -35.15, 39.15, -35.15, 0, -1, 2.96); disYuz(32.85, -35.2, 32.85, -30.1, -1, 0, 2.96); disYuz(39.15, -35.2, 39.15, -30.1, 1, 0, 2.96);
  disYuz(101.85, -18.15, 120.2, -18.15, 0, -1, 2.96); disYuz(103.3, -4.85, 120.2, -4.85, 0, 1, 2.96); disYuz(101.85, -4.85, 103.2, -4.85, 0, 1, -0.06);
  disYuz(120.15, -18.2, 120.15, -4.8, 1, 0, 2.96);
  disYuz(101.85, -18.2, 101.85, -14.9, -1, 0, 2.96); disYuz(101.85, -7.4, 101.85, -4.8, -1, 0, -0.06);
  disYuz(-9, -20.5, 21.9, -20.5, 0, -1, 0.9); disYuz(-9, 6, 21.9, 6, 0, 1, 0.9); disYuz(-9, -20.5, -9, 6, -1, 0, 0.9);

  // Seyir yolundan taşan alçak burçlar (tepeleri korkuluğu geçmez)
  const tasma = (x, en, cikis, yon, tip) => {
    const z = yon < 0 ? -14.72 : -7.28, u = (dx, dz) => [x + dx, z + yon * dz];
    const plan = tip === 'burun' ? [u(-en, 0), u(-en, cikis * 0.45), u(0, cikis), u(en, cikis * 0.45), u(en, 0)]
      : tip === 'cokgen' ? [u(-en, 0), u(-en, cikis * 0.5), u(-en * 0.45, cikis), u(en * 0.45, cikis), u(en, cikis * 0.5), u(en, 0)]
        : [u(-en, 0), u(-en, cikis), u(en, cikis), u(en, 0)];
    burc(plan, 0.55, -18, { siper: 0.8, mazgal: 0.42, yat: 0.045, ton: tip === 'burun' ? 1.06 : 0.96 });
  };
  tasma(60, 3.2, 5.5, -1, 'burun'); tasma(74, 3, 4.2, -1, 'kare'); tasma(88, 3.6, 5.6, -1, 'cokgen');
  tasma(66, 3.4, 5, 1, 'cokgen'); tasma(80, 3, 5.8, 1, 'burun'); tasma(92, 3, 4, 1, 'kare');
  // Avlu ve sarnıç köşeleri
  // Avluya taşmasınlar diye tabanları duvar çizgisinin dışında kalır
  const alcak = (nokta) => burc(nokta, 0.9, -19);
  alcak([[46.8, -30.4], [47.4, -34.6], [51, -36.6], [54.6, -34.4], [54.2, -30.4]]);
  alcak([[17.6, -30.4], [17, -34], [20.6, -36.8], [25, -34.6], [25.2, -30.4]]);
  alcak([[31.5, -35.4], [32.4, -39.4], [36, -41.8], [39.6, -39.4], [40.5, -35.4]]);
  alcak([[39.6, -5.6], [39.8, -2.4], [43, 0.2], [46.2, -2.4], [46.4, -5.6]]);
  alcak([[104, -18.4], [103.4, -21.4], [106, -24.2], [110, -24.2], [112.6, -21.4], [112, -18.4]]);
  alcak([[108, -4.6], [108.4, -1.6], [112, 1.4], [115.6, -1.6], [116, -4.6]]);

  // Uzakta duran daha yüksek burçlar
  burc(cokgen(55.5, -41, 4.4, 6, 0.2), 2.6, -22, { mazgal: 0.8 }); sur([51, -33], [54, -38], 0.9, 0.9, 1);
  burc([[25.5, 3], [25.5, 8.5], [30, 12], [34.5, 8.5], [34.5, 3]], 4, -22, { mazgal: 0.8 }); sur([30, -5], [30, 4], 0.9, 0.9, 1);
  burc([[-26, -31], [-25, -23], [-18, -20.5], [-13, -25], [-15, -33], [-21, -36]], 8.5, -22, { siper: 0.6 });
  yikikTac([[-25, -30.5], [-24, -23.5], [-18, -21.5], [-14, -25.5], [-16, -32], [-21, -35]], 8, (x, z) => 2.4 + 2 * gurultu(x * 0.25, z * 0.25), 1.6);
  sur([-14, -26], [-9.8, -21.6], 0.9, 0.9, 1);

  // ---------- Belek Burcu ----------
  burc([[137.5, -23.5], [149, -25], [152, -14], [148.5, -6.5], [138.5, -7.5], [135.2, -15]], 15, -17, { siper: 0, yat: 0.035, ton: 0.92, hucre: 2.1 });
  yikikTac([[140, -20.5], [148.5, -23.6], [151, -14], [148, -7.4], [139.4, -8.6], [137, -14.5]], 14.9, (x, z) => 6 + 1.7 * gurultu(x * 0.16 + 4, z * 0.16) - (z < -18 ? 2 : 0) - (x > 147 ? 1.2 : 0), 2.8);
  burc([[133.2, -21], [139, -26], [142, -20], [138, -13.5], [133.4, -15.5]], 14.9, -17, { renk: 0xf0dcb6, siper: 0.8, yat: 0.02, ton: 1.04 }); // onarılmış açık renkli köşe
  burc([[137, -31.5], [146, -32], [149, -24], [139, -22]], 8.6, -18, { siper: 0.9, ton: 0.98 });
  burc(cokgen(141.5, -4.5, 4.6, 7, 0.2), 10.2, -18, { siper: 0.9, ton: 1.02 });
  burc([[131.6, -15], [133, -9], [138, -5.5], [142, -8], [140, -17], [134, -18]], -1.6, -20, { siper: 0, yat: 0.1, ton: 0.9 }); // dip pahı
  sur([120.6, -17], [128, -19], 0.9, 0.9, 1, { kalin: 1.1 }); sur([128, -19], [135, -21.5], 5.6, 5.6, 1, { kalin: 1.1 });
  sur([120.6, -6], [128, -6], 0.9, 0.9, 1, { kalin: 1.1 }); sur([128, -6], [138, -5], 7, 7, 1, { kalin: 1.1 });

  // Yamaçtan basamak basamak inen surlar ve küçük burçlar
  sur([147, -28], [160, -39], 6.4, -3.2, 5, { kalin: 1.1 }); burc(cokgen(160.6, -39.4, 3.4, 6), -1.5, -26, { mazgal: 0.7 });
  sur([162, -40], [178, -50], -6, -14.5, 5, { kalin: 1.1 }); burc(cokgen(179, -51, 3.8, 5, 0.5), -12, -30, { mazgal: 0.7 });
  sur([147, -4], [156, 15], 7.4, -4.4, 6, { kalin: 1.1 }); burc([[153, 13], [153.5, 19], [158, 21], [161, 17], [158.5, 12.5]], -2.6, -26, { mazgal: 0.7 });
  sur([158, 19], [164, 33], -8, -15.5, 4, { kalin: 1.1 }); burc(cokgen(164.4, 35, 4.2, 6, 0.4), -13, -30, { mazgal: 0.7 });
  // Aşağı kapının duvarı ve iki burcu (açıklığı henüz yok)
  sur([161, 36.5], [154, 40], -17, -17, 1, { kalin: 1.2, mazgal: 1 }); sur([150, 42], [143, 45.4], -17.4, -18.6, 2, { kalin: 1.2, mazgal: 1 });
  burc([[151.8, 37.6], [155.6, 36], [157, 41], [152.6, 43.4]], -14.4, -30, { mazgal: 0.7 }); burc([[146.5, 39.8], [149.6, 38.6], [152, 43.8], [148, 45.6]], -14.4, -30, { mazgal: 0.7 });
  burc(cokgen(142, 46, 3.4, 5), -16, -30, { mazgal: 0.7 });

  bagla(tas, tasMalzemesi);
}
