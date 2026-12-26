// Gardiyan odasının önündeki üstü örtülü, dar taş geçit. Çarpışması burada, dunya.js çağırır.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { boya, dunyaUV, tasMalzemesi, RENK } from './doku.js';

// Oda kapısı şifreyle mi açılır? false: eski kapı kırma oyunu, geçitsiz avlu ve eski yazılar geri gelir.
export const SIFRELI_KAPI = true;

export const GECIT = { x: 36, z0: -29.85, z1: -25.4, yari: 0.95, tavan: 2.4 }; // iç ölçüler; tavan: kameranın en çok çıktığı yer
const DUVAR = 0.4, OMUZ = 2.3, YUKSELIS = 0.62, UST = 3.35; // duvar kalınlığı, tonozun başladığı yer ve yüksekliği, dam
const MESALELER = [{ x: GECIT.x - GECIT.yari, z: -26.7, yon: 1 }, { x: GECIT.x + GECIT.yari, z: -28.4, yon: -1 }].map((m) => ({ ...m, y: 1.8 }));

export const gecitte = ({ x, z }) => SIFRELI_KAPI && Math.abs(x - GECIT.x) < GECIT.yari + DUVAR && z < GECIT.z1 + 0.05 && z > -30;

// Kameranın çıkabileceği yükseklik; ağızdan uzaklaştıkça yumuşakça yükselir ki görüntü zıplamasın
export const gecitTavani = ({ x, z }) => (SIFRELI_KAPI && z > -30
  ? GECIT.tavan + 1.2 * Math.max(0, z - GECIT.z1 - 0.2, Math.abs(x - GECIT.x) - GECIT.yari - DUVAR - 0.1) : Infinity);

export function ortuluGecitKur(sahne, engel) {
  if (!SIFRELI_KAPI) return;
  const { x, z0, z1, yari } = GECIT, dis = yari + DUVAR;
  engel(x - dis, z0, x - yari, z1, UST);
  engel(x + yari, z0, x + dis, z1, UST);

  // Duvarlar, beşik tonoz ve dam tek parça: ters U kesiti kapıdan avluya doğru uzatılır
  const N = 12, kemer = (k, r = yari, yuk = YUKSELIS) => [r * Math.cos((Math.PI * k) / N), OMUZ + yuk * Math.sin((Math.PI * k) / N)];
  const kesit = [[-dis, -0.05], [-dis, UST], [dis, UST], [dis, -0.05]];
  for (let y = -0.05; y < OMUZ - 0.01; y += 0.47) kesit.push([yari, y]);
  for (let k = 0; k <= N; k++) kesit.push(kemer(k));
  for (let y = OMUZ - 0.47; y > -0.06; y -= 0.47) kesit.push([-yari, y]);
  const govde = new THREE.ExtrudeGeometry(new THREE.Shape(kesit.map(([a, b]) => new THREE.Vector2(a, b))), { depth: z1 - z0, steps: 10, bevelEnabled: false });
  govde.translate(x, 0, z0);

  const parcalar = [boyaIsikli(govde)];
  const kutu = (a0, b0, c0, a1, b1, c1, renk, ton) => parcalar.push(boyaIsikli(new THREE.BoxGeometry(a1 - a0, b1 - b0, c1 - c0).translate((a0 + a1) / 2, (b0 + b1) / 2, (c0 + c1) / 2), renk, ton));
  // Ağızdaki kemer taşları ve kapının iki yanındaki söveler
  for (let k = 0; k < 9; k++) {
    const a = (Math.PI * (k + 0.5)) / 9, buyuk = k === 4 ? 0.05 : 0;
    parcalar.push(boyaIsikli(new THREE.BoxGeometry(0.29, 0.3 + buyuk, 0.16).rotateZ(a - Math.PI / 2)
      .translate(x + (yari + 0.14) * Math.cos(a), OMUZ + (YUKSELIS + 0.14 + buyuk / 2) * Math.sin(a), z1), RENK.surAcik, k % 2 ? 0.92 : 1.05));
  }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const en = i % 2 ? 0.34 : 0.26, a = x + s * (yari + 0.005), b = a + s * en;
    kutu(Math.min(a, b), i * 0.46, z1 - 0.08, Math.max(a, b), i * 0.46 + 0.45, z1 + 0.08, RENK.surAcik, 0.9 + 0.12 * ((i * 7) % 3) / 2);
  }
  // Dam kenarında aşınmış taşlar
  for (let i = 0; i < 5; i++) kutu(x - dis + i * 0.56, UST, z1 - 0.35, x - dis + i * 0.56 + 0.44, UST + 0.16 + 0.07 * ((i * 5) % 3), z1, RENK.sur, 0.95);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
    const a = x + s * dis, b = a - s * 0.3, c = z0 + 0.1 + i * 0.58;
    if ((i * 3 + (s > 0 ? 1 : 0)) % 5) kutu(Math.min(a, b), UST, c, Math.max(a, b), UST + 0.1 + 0.06 * ((i * 4) % 3), c + 0.46, RENK.sur, 0.9);
  }
  // Döşeme
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
    const a = x - yari + (j * 2 * yari) / 3, c = z0 + (i * (z1 - z0)) / 6;
    kutu(a + 0.01, -0.03, c + 0.01, a + (2 * yari) / 3 - 0.01, 0.012, c + (z1 - z0) / 6 - 0.01, RENK.surKoyu, 0.8 + 0.25 * (((i * 5 + j * 7) % 4) / 3));
  }
  sahne.add(new THREE.Mesh(dunyaUV(mergeGeometries(parcalar.map((g) => (g.index ? g.toNonIndexed() : g)))), tasMalzemesi));
  mesaleler(sahne);
}

// Gerçek ışık yok: meşalenin aydınlığı, zindandaki gibi köşe rengine işlenir. İçerisi bu yüzden hiç kararmaz.
function boyaIsikli(geo, renk = RENK.sur, ton = 1) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal;
  boya(g, renk);
  const c = g.attributes.color, { x, z1, yari } = GECIT;
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
    const icte = Math.abs(px - x) < yari + 0.01 && py < OMUZ + YUKSELIS + 0.01 && n.getZ(i) < 0.9 && pz < z1 + 0.01;
    let k = ton, sicak = 0;
    if (icte) {
      for (const m of MESALELER) {
        const u = (px - m.x) ** 2 + (pz - m.z) ** 2 + 0.6 * (py - m.y) ** 2;
        if (u < 16) sicak += (1 - u / 16) ** 2 / (1 + 0.5 * u);
      }
      k *= n.getY(i) < -0.1 ? 1.5 : 0.85; // tonoz aşağı bakar, gökten ışık almaz
    }
    c.setXYZ(i, c.getX(i) * k * (1 + 1.5 * sicak), c.getY(i) * k * (1 + 0.95 * sicak), c.getZ(i) * k * (1 + 0.4 * sicak));
  }
  return g;
}

function mesaleler(sahne) {
  const demir = new THREE.MeshLambertMaterial({ color: 0x30343a }), ahsap = new THREE.MeshLambertMaterial({ color: 0x54361f });
  const alevGeo = new THREE.LatheGeometry([[0, 0], [0.7, 0.08], [1, 0.25], [0.8, 0.5], [0.35, 0.78], [0, 1]].map(([u, v]) => new THREE.Vector2(u, v)), 10);
  const tuval = document.createElement('canvas');
  tuval.width = tuval.height = 64;
  const c = tuval.getContext('2d'), l = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  l.addColorStop(0, 'rgba(255,255,255,.8)'); l.addColorStop(0.35, 'rgba(255,255,255,.28)'); l.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = l;
  c.fillRect(0, 0, 64, 64);
  const hale = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(tuval), color: 0xff8a30, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending });
  MESALELER.forEach((m, i) => {
    const px = m.x + m.yon * 0.13;
    const koy = (geo, mal, y, dx = 0) => { const a = new THREE.Mesh(geo, mal); a.position.set(px + dx, m.y + y, m.z); sahne.add(a); return a; };
    koy(new THREE.CylinderGeometry(0.032, 0.022, 0.42, 6), ahsap, -0.2);
    koy(new THREE.CylinderGeometry(0.07, 0.045, 0.11, 8), demir, 0.02);
    koy(new THREE.BoxGeometry(0.15, 0.04, 0.06), demir, -0.2, -m.yon * 0.06);
    for (const [r, boy, renk, o] of [[0.075, 0.34, 0xf0641c, 0.9], [0.042, 0.2, 0xffc861, 0.95]]) {
      const alev = koy(alevGeo, new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity: o, depthWrite: false, fog: false }), 0.06);
      alev.scale.set(r, boy, r);
      alev.onBeforeRender = () => { // titreme; bir kare sonra görünür
        const t = performance.now() / 1000;
        alev.scale.y = boy * (1 + 0.14 * Math.sin(t * 11 + i * 2) + 0.08 * Math.sin(t * 23 + i));
      };
    }
    const s = new THREE.Sprite(hale);
    s.position.set(px + m.yon * 0.05, m.y + 0.2, m.z);
    s.scale.setScalar(1.3);
    sahne.add(s);
  });
}
