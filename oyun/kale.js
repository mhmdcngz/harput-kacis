// Kalenin dışarıdan görünüşü: kaya, surların dış yüzü, burçlar. Yalnız görüntü, çarpışması yok.
import * as THREE from 'three';

const YER = -28;
const KAYA_USTU = -0.3; // kale zeminlerinin hemen altı
const KALE = [[-10, 52, -37, 7], [52, 102, -15.5, -6.5], [100, 122, -22, 2]]; // x0, x1, z0, z1

let tohum = 1122;
function rast(a = 0, b = 1) {
  tohum = (tohum + 0x6d2b79f5) | 0;
  let t = Math.imul(tohum ^ (tohum >>> 15), 1 | tohum);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return a + (b - a) * (((t ^ (t >>> 14)) >>> 0) / 4294967296);
}

export function kaleyeUzaklik(x, z) {
  let enAz = Infinity;
  for (const [x0, x1, z0, z1] of KALE) {
    enAz = Math.min(enAz, Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)));
  }
  return enAz;
}
export function kayaBoyu(x, z) {
  const d = kaleyeUzaklik(x, z);
  if (d < 0.9) return KAYA_USTU;
  const etek = 12 + 3 * Math.sin(x * 0.19) * Math.cos(z * 0.23);
  return KAYA_USTU + (YER - 1 - KAYA_USTU) * Math.min(1, d / etek) ** 0.6;
}


export function kaleKur(sahne) {
  const renk = new THREE.Color();
  // Izgara çizgileri kale kenarlarından geçer; böylece kaya zeminlerin altından taşmaz.
  const cizgiler = (bas, son, kenarlar) => {
    const liste = kenarlar.flatMap((k) => [k - 0.8, k + 0.8]);
    for (let v = bas; v <= son; v += 2.8) if (kenarlar.every((k) => Math.abs(k - v) > 1.8)) liste.push(v);
    return liste.sort((a, b) => a - b);
  };
  const xler = cizgiler(-30, 142, [-10, 52, 102, 122]);
  const zler = cizgiler(-57, 27, [-37, -22, -15.5, -6.5, 2, 7]);
  const kose = [];
  const renkler = [];
  const sira = [];
  for (const z of zler) for (const x of xler) {
    const d = kaleyeUzaklik(x, z);
    const oynama = d > 1.5 ? 1 : 0;
    const y = Math.min(KAYA_USTU, kayaBoyu(x, z) + oynama * rast(-2.6, 2.2));
    kose.push(x + oynama * rast(-0.9, 0.9), y, z + oynama * rast(-0.9, 0.9));
    renk.setHex(0x7d6c58).multiplyScalar(rast(0.7, 1.1)).toArray(renkler, renkler.length);
  }
  const n = xler.length;
  for (let j = 0; j < zler.length - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i;
    sira.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(kose, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(renkler, 3));
  geo.setIndex(sira);
  geo.computeVertexNormals();
  sahne.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));

}
