// Ortak dokular ve malzemeler. Dosya yok, hepsi açılışta küçük tuvallere çizilir.
import * as THREE from 'three';

const KARE = 4; // bir doku karosu dünyada 4 x 4 metre
let tohum = 7;
const rast = (a, b) => { tohum = (tohum * 16807) % 2147483647; return a + (b - a) * (tohum / 2147483647); };

function dokuYap(ciz) {
  const tuval = document.createElement('canvas');
  tuval.width = tuval.height = 256;
  ciz(tuval.getContext('2d'));
  const doku = new THREE.CanvasTexture(tuval);
  doku.wrapS = doku.wrapT = THREE.RepeatWrapping;
  doku.colorSpace = THREE.SRGBColorSpace;
  doku.anisotropy = 4;
  return doku;
}
const gri = (v) => `rgb(${v},${v},${v})`;

// Kesme taş: 0,5 m'lik sıralar, sırası değişen derzler. Rengi köşe rengi verir (doku açık gridir).
const kesmeTas = dokuYap((c) => {
  c.fillStyle = gri(150); c.fillRect(0, 0, 256, 256);
  for (let sira = 0; sira < 8; sira++) {
    const adet = sira % 2 ? 5 : 4, en = 256 / adet, kay = sira % 2 ? 0 : en / 2;
    for (let i = 0; i < adet; i++) {
      const v = rast(196, 255) | 0;
      for (const x of [i * en + kay, i * en + kay - 256]) {
        c.fillStyle = gri(v); c.fillRect(x + 1, sira * 32 + 1, en - 2, 30);
        c.fillStyle = gri(v - 14); c.fillRect(x + 1, sira * 32 + 27, en - 2, 4);
      }
    }
  }
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(90,80,70,${rast(0.04, 0.16)})`; c.fillRect(rast(0, 256), rast(0, 256), rast(1, 4), rast(1, 3)); }
});
// Kaya: düşey çatlaklı, benekli
const kaya = dokuYap((c) => {
  c.fillStyle = gri(215); c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 420; i++) {
    const x = rast(0, 256), y = rast(0, 256), r = rast(4, 26), v = rast(150, 255) | 0;
    c.fillStyle = `rgba(${v},${v},${v},.22)`;
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { c.beginPath(); c.ellipse(x + dx, y + dy, r * 0.6, r, 0.3, 0, 7); c.fill(); }
  }
  c.strokeStyle = 'rgba(70,60,50,.35)';
  for (let i = 0; i < 26; i++) {
    let x = rast(0, 256); c.lineWidth = rast(0.6, 2); c.beginPath(); c.moveTo(x, -5);
    const bas = x; for (let y = 0; y <= 256; y += 32) { x = y === 256 ? bas : x + rast(-9, 9); c.lineTo(x, y); } c.stroke();
  }
});

// Renk köşelerden gelir (geometry.attributes.color); doku yalnız açık-koyu verir.
export const tasMalzemesi = new THREE.MeshLambertMaterial({ map: kesmeTas, vertexColors: true });
export const kayaMalzemesi = new THREE.MeshLambertMaterial({ map: kaya, vertexColors: true, flatShading: true });

export const RENK = { sur: 0xc9a878, surKoyu: 0xb08f62, surAcik: 0xdcc299, kaya: 0x9c8b74, kayaKoyu: 0x6f6355, toprak: 0xa89468 };

export function boya(geo, renk) {
  const c = new THREE.Color(renk), n = geo.attributes.position.count, dizi = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(dizi, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(dizi, 3));
  return geo;
}

// Dokuyu dünya ölçüsüne oturtur: yüzeyin yönüne göre x/y/z'den uv verir. Geometri dünya yerinde olmalı.
// İndeksli geometri verilirse indeksiz kopya döner; her zaman dönen geometriyi kullan.
export function dunyaUV(geo, kare = KARE) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a);
    b.cross(c);
    const nx = Math.abs(b.x), ny = Math.abs(b.y), nz = Math.abs(b.z);
    // Eğik yan yüzler (çokgen burç) için yatay eksen yüzey boyunca alınır
    const yuk = ny > Math.max(nx, nz), boy = Math.hypot(b.x, b.z) || 1, tx = -b.z / boy, tz = b.x / boy;
    for (let k = i; k < i + 3; k++) {
      uv[k * 2] = (yuk ? p.getX(k) : p.getX(k) * tx + p.getZ(k) * tz) / kare;
      uv[k * 2 + 1] = (yuk ? p.getZ(k) : p.getY(k)) / kare;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
