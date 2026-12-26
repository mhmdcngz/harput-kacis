// Surlardan görünen manzara: kale kayası, şehir, Eğri Minare, kuşatma ordugâhı ve gök.
// Yalnızca görüntü; çarpışması yok. Işıkları ve sisi main.js yönetir.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { modelAl, nesne, varlikYolu } from './varliklar.js';

const YER = -28;
const KAYA_USTU = -0.3; // kale zeminlerinin hemen altı
const KALE = [[-10, 52, -37, 7], [52, 102, -15.5, -6.5], [100, 122, -22, 2]]; // x0, x1, z0, z1
const MINARE = new THREE.Vector3(130, YER, -70);
const EN_COK_UCGEN = 700000; // ev/çadır modelleri ağırsa uzaktakiler kutu kalır

let tohum = 1122;
function rast(a = 0, b = 1) {
  tohum = (tohum + 0x6d2b79f5) | 0;
  let t = Math.imul(tohum ^ (tohum >>> 15), 1 | tohum);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return a + (b - a) * (((t ^ (t >>> 14)) >>> 0) / 4294967296);
}

function kaleyeUzaklik(x, z) {
  let enAz = Infinity;
  for (const [x0, x1, z0, z1] of KALE) {
    enAz = Math.min(enAz, Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)));
  }
  return enAz;
}
function kayaBoyu(x, z) {
  const d = kaleyeUzaklik(x, z);
  if (d < 0.9) return KAYA_USTU;
  const etek = 12 + 3 * Math.sin(x * 0.19) * Math.cos(z * 0.23);
  return KAYA_USTU + (YER - 1 - KAYA_USTU) * Math.min(1, d / etek) ** 0.6;
}

// Parçaları tek çizimde toplamak için köşeleri boyar.
function boya(geo, renk) {
  const c = new THREE.Color(renk);
  const n = geo.attributes.position.count;
  const dizi = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(dizi, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(dizi, 3));
  return geo;
}
const kutuGeo = (en, boy, der, x, y, z, renk) => boya(new THREE.BoxGeometry(en, boy, der).translate(x, y, z), renk);

export function manzaraKur(sahne) {
  tohum = 1122;
  const m4 = new THREE.Matrix4();
  const yer = new THREE.Vector3();
  const donus = new THREE.Quaternion();
  const olcek = new THREE.Vector3();
  const aci = new THREE.Euler();
  const renk = new THREE.Color();
  const koy = (x, y, z, ry, ox, oy, oz, rx = 0) => m4.compose(
    yer.set(x, y, z), donus.setFromEuler(aci.set(rx, ry, 0, 'YXZ')), olcek.set(ox, oy, oz),
  );
  const boyali = new THREE.MeshLambertMaterial({ vertexColors: true });

  function cogalt(geo, mat, adet, hareketli = false) {
    const ag = new THREE.InstancedMesh(geo, mat, adet);
    if (hareketli) {
      ag.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      ag.frustumCulled = false;
    }
    sahne.add(ag);
    return ag;
  }

  let damOdalari;
  kayaVeOva();
  const evler = evleriDiz();
  const evKutulari = evKutusuKur();
  const pencereler = pencereKur();
  minareKur();
  const cadirlar = cadirlariDiz();
  const cadirKutulari = cadirKur();
  const atesler = atesKur();
  const mancinik = mancinikKur();
  const gok = gokKur();

  modeleGec('ev', evler, evKutulari, 5, 10, (en, boy, der, ilk) => {
    damOdalari.count = ilk;
    damOdalari.visible = ilk > 0;
    pencereleriDiz(en, boy, der, ilk);
  });
  modeleGec('cadir', cadirlar, cadirKutulari, 3.4, 7);

  function kayaVeOva() {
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

    const ova = new THREE.PlaneGeometry(1000, 1000, 50, 50).rotateX(-Math.PI / 2).translate(80, YER, 0);
    boya(ova, 0x776d52);
    const r = ova.attributes.color;
    for (let i = 0; i < r.count; i++) {
      const k = rast(0.75, 1.15);
      r.setXYZ(i, r.getX(i) * k, r.getY(i) * k, r.getZ(i) * k);
    }

    // Ufuktaki dağlar
    const dag = new THREE.CylinderGeometry(400, 330, 1, 90, 1, true);
    const p = dag.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const ust = p.getY(i) > 0;
      const boy = 55 + 10 * Math.sin(a * 5) + 7 * Math.sin(a * 11 + 1) + 4 * Math.sin(a * 23 + 2);
      p.setXYZ(i, p.getX(i) + 80, ust ? YER + boy : YER - 1, p.getZ(i) - 10);
    }
    dag.computeVertexNormals();
    boya(dag, 0x4d4a44);
    const arazi = new THREE.Mesh(mergeGeometries([ova, dag]), boyali.clone());
    arazi.material.side = THREE.DoubleSide;
    sahne.add(arazi);
  }

  function evleriDiz() {
    const liste = [];
    const ekle = (x, z, ry) => {
      if (kaleyeUzaklik(x, z) < 19 || Math.hypot(x - MINARE.x, z - MINARE.z) < 13) return;
      if (Math.abs(x - 145) < 14 && Math.abs(z + 79) < 12) return; // Ulu Cami'nin yeri
      liste.push({ x, z, ry, en: rast(6, 9), boy: rast(3.6, 6.6), der: rast(5.5, 8), ton: rast() });
    };
    // Kıvrılan sokaklar arasında ada ada evler
    for (let i = 0; i < 24; i++) for (let j = 0; j < 16; j++) {
      const x0 = -12 + i * 8.8 + Math.floor(i / 3) * 4.5;
      const z0 = -36 - j * 8.6 - Math.floor(j / 2) * 4.2;
      const x = x0 + 5 * Math.sin(z0 * 0.045) + rast(-0.9, 0.9);
      const z = z0 + 5 * Math.sin(x0 * 0.04) + rast(-0.9, 0.9);
      const kenar = ((x - 95) / 115) ** 2 + ((z + 85) / 82) ** 2;
      if (kenar > rast(0.8, 1.1) || rast() < 0.06) continue;
      ekle(x, z, 0.2 * Math.sin(x0 * 0.04) + rast(-0.12, 0.12) + Math.floor(rast(0, 4)) * Math.PI / 2);
    }
    // Güney mahallesi
    for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) {
      if (rast() < 0.2) continue;
      ekle(22 + i * 10.5 + rast(-1.5, 1.5), 18 + j * 11 + rast(-1.5, 1.5), rast(-0.25, 0.25) + Math.floor(rast(0, 4)) * Math.PI / 2);
    }
    // Uzaktan yakına: model ağır çıkarsa sondakiler (yakınlar) modele geçer.
    return liste.sort((a, b) => Math.hypot(b.x - 80, b.z + 11) - Math.hypot(a.x - 80, a.z + 11));
  }

  function evKutusuKur() {
    const geo = mergeGeometries([
      kutuGeo(1, 1, 1, 0, 0.5, 0, 0xffffff),
      kutuGeo(1.07, 0.09, 1.07, 0, 0.97, 0, 0xc9bba6),
    ]);
    const ag = cogalt(geo, boyali, evler.length);
    damOdalari = cogalt(kutuGeo(1, 1, 1, 0, 0.5, 0, 0xe8dcc8), boyali, evler.length);
    evler.forEach((e, i) => {
      ag.setMatrixAt(i, koy(e.x, YER, e.z, e.ry, e.en, e.boy, e.der));
      ag.setColorAt(i, renk.setHSL(0.085 + e.ton * 0.02, 0.24, 0.46 + e.ton * 0.16));
      damOdalari.setColorAt(i, renk);
      const k = rast() < 0.45 ? 1 : 0; // her evde yok
      const kx = e.en * 0.22;
      const kz = e.der * -0.2;
      damOdalari.setMatrixAt(i, koy(
        e.x + Math.cos(e.ry) * kx + Math.sin(e.ry) * kz, YER + e.boy, e.z - Math.sin(e.ry) * kx + Math.cos(e.ry) * kz,
        e.ry, k * rast(2.4, 4), k * rast(1.5, 2.4), k * rast(2.6, 4),
      ));
    });
    return ag;
  }

  function pencereKur() {
    for (const e of evler) {
      e.pencere = [];
      const adet = Math.floor(rast(2, 7));
      for (let k = 0; k < adet; k++) {
        e.pencere.push({ yuz: Math.floor(rast(0, 4)), kay: rast(-0.33, 0.33), y: rast(0.4, 0.72) });
      }
    }
    const adet = evler.reduce((t, e) => t + e.pencere.length, 0);
    const ag = cogalt(new THREE.PlaneGeometry(0.8, 1.1), new THREE.MeshBasicMaterial(), adet);
    for (let i = 0; i < adet; i++) ag.setColorAt(i, renk.setHSL(rast(0.07, 0.12), 1, rast(0.45, 0.68)));
    return ag;
  }
  // Ölçü verilirse pencereler modelin yüzüne, verilmezse kutununkine oturur.
  function pencereleriDiz(mEn, mBoy, mDer, ilkModel = 0) {
    let n = 0;
    evler.forEach((e, i) => {
      const model = mEn && i >= ilkModel;
      const k = e.boy / 5;
      const en = model ? mEn * k : e.en;
      const boy = model ? mBoy * k : e.boy;
      const der = model ? mDer * k : e.der;
      for (const p of e.pencere) {
        const yan = p.yuz % 2;
        const a = e.ry + p.yuz * Math.PI / 2;
        const ileri = (yan ? en : der) / 2 + 0.05;
        const kay = p.kay * (yan ? der : en);
        const x = e.x + Math.sin(a) * ileri + Math.cos(a) * kay;
        const z = e.z + Math.cos(a) * ileri - Math.sin(a) * kay;
        pencereler.setMatrixAt(n++, koy(x, YER + boy * p.y, z, a, 1, 1, 1));
      }
    });
    pencereler.instanceMatrix.needsUpdate = true;
  }

  function minareKur() {
    let govde;
    if (varlikYolu('modeller/egri-minare.glb')) {
      govde = nesne('egri-minare', [8, 40, 8], 0xb5714a);
    } else {
      const silindir = (ust, alt, boy, y, r, kenar = 20) => boya(new THREE.CylinderGeometry(ust, alt, boy, kenar).translate(0, y, 0), r);
      const parca = [
        kutuGeo(8, 9, 8, 0, 4.5, 0, 0xa89478),
        kutuGeo(8.6, 0.7, 8.6, 0, 9.2, 0, 0xc9b594),
        silindir(3.1, 4.2, 1.6, 10.3, 0xa89478, 8),
      ];
      // Tuğla gövde, açık renkli kuşaklarla
      for (let i = 0; i < 9; i++) {
        const a = 3.1 - i * 0.075;
        parca.push(silindir(a - 0.06, a, 1.9, 12 + i * 2.35, 0xb8693f));
        parca.push(silindir(a - 0.02, a + 0.02, 0.5, 13.17 + i * 2.35, 0xe0ab74));
      }
      parca.push(
        silindir(4.1, 2.5, 1.5, 32.5, 0xd6b084), silindir(4.1, 4.1, 0.9, 33.6, 0xe6c79c),
        silindir(2, 2, 3.6, 35.4, 0xb8693f), silindir(0.05, 2.5, 4.4, 39, 0x5d6b70),
      );
      // Gece de seçilsin diye hafif kendinden ışıklı
      govde = new THREE.Mesh(mergeGeometries(parca), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3b2213 }));
    }
    govde.position.copy(MINARE);
    // Eğim bakış yönüne dik: surdan bakınca sağa yatık görünür.
    const bakisYonu = new THREE.Vector3(MINARE.x - 76, 0, MINARE.z + 11).normalize();
    govde.quaternion.setFromAxisAngle(bakisYonu, THREE.MathUtils.degToRad(8.5));
    sahne.add(govde);

    const cami = new THREE.Mesh(mergeGeometries([
      kutuGeo(24, 8, 18, 0, 4, 0, 0xa39074),
      kutuGeo(24.8, 0.7, 18.8, 0, 8, 0, 0xbba88a),
      boya(new THREE.CylinderGeometry(4.3, 4.3, 1.6, 12).translate(-3, 9, 3).toNonIndexed(), 0xa39074),
      boya(new THREE.SphereGeometry(4.2, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(-3, 9.7, 3).toNonIndexed(), 0x74695c),
    ].map((g) => (g.index ? g.toNonIndexed() : g))), boyali);
    cami.position.set(145, YER, -79);
    cami.rotation.y = 0.15;
    sahne.add(cami);
  }

  function cadirlariDiz() {
    const liste = [];
    const obek = (mx, mz, yx, yz, adet) => {
      for (let i = 0; i < adet; i++) {
        const a = rast(0, Math.PI * 2);
        const r = Math.sqrt(rast(0.03, 1));
        const x = mx + Math.cos(a) * r * yx;
        const z = mz + Math.sin(a) * r * yz;
        if (liste.some((c) => Math.hypot(c.x - x, c.z - z) < 7)) continue;
        const en = rast(4.6, 6.2);
        liste.push({ x, z, ry: rast(0, 6.28), en, boy: rast(3.6, 4.8), der: en, ton: rast() });
      }
    };
    obek(20, 112, 34, 20, 55); obek(88, 124, 32, 24, 70); obek(150, 108, 28, 20, 50); obek(60, 165, 70, 16, 40);
    obek(236, -62, 18, 34, 55);
    return liste;
  }
  function cadirKur() {
    const geo = mergeGeometries([
      boya(new THREE.CylinderGeometry(0.42, 0.5, 0.42, 8, 1, true).translate(0, 0.21, 0), 0xe8e0d0),
      boya(new THREE.ConeGeometry(0.56, 0.6, 8, 1).translate(0, 0.7, 0), 0xffffff),
    ]);
    const ag = cogalt(geo, boyali, cadirlar.length);
    cadirlar.forEach((c, i) => {
      ag.setMatrixAt(i, koy(c.x, YER, c.z, c.ry, c.en, c.boy, c.der));
      ag.setColorAt(i, c.ton < 0.18 ? renk.setHex(0xa8503c) : renk.setHSL(0.1, 0.3, 0.55 + c.ton * 0.2));
    });
    return ag;
  }

  // glb varsa kutuların yerine modelin her parçası için bir InstancedMesh koyar.
  async function modeleGec(ad, liste, kutular, boy, enCokEn, sonra) {
    const model = await modelAl(ad);
    if (!model) return;
    model.updateMatrixWorld(true);
    const sinir = new THREE.Box3().setFromObject(model);
    const olcu = sinir.getSize(new THREE.Vector3());
    const orta = sinir.getCenter(new THREE.Vector3());
    const k = Math.min(boy / olcu.y, enCokEn / Math.max(olcu.x, olcu.z));
    if (!Number.isFinite(k) || k <= 0) return;
    const duzelt = new THREE.Matrix4().makeScale(k, k, k)
      .multiply(new THREE.Matrix4().makeTranslation(-orta.x, -sinir.min.y, -orta.z));
    const aglar = [];
    model.traverse((o) => { if (o.isMesh) aglar.push(o); });
    const ucgen = aglar.reduce((t, o) => t + (o.geometry.index ?? o.geometry.attributes.position).count / 3, 0);
    if (!ucgen) return;
    const adet = Math.min(liste.length, Math.floor(EN_COK_UCGEN / ucgen));
    const ilk = liste.length - adet;
    for (const o of aglar) {
      const yerel = duzelt.clone().multiply(o.matrixWorld);
      const ag = cogalt(o.geometry, o.material, adet);
      for (let i = 0; i < adet; i++) {
        const e = liste[ilk + i];
        const s = e.boy / boy;
        ag.setMatrixAt(i, koy(e.x, YER, e.z, e.ry, s, s, s).multiply(yerel));
        ag.setColorAt(i, renk.setScalar(0.85 + e.ton * 0.15));
      }
    }
    kutular.count = ilk;
    kutular.visible = ilk > 0;
    sonra?.(olcu.x * k, olcu.y * k, olcu.z * k, ilk);
  }

  function atesKur() {
    const yerler = [];
    cadirlar.forEach((c, i) => { if (i % 4 === 0) yerler.push([c.x + 5, c.z - 4, rast(0.8, 1.5)]); });
    const alev = cogalt(
      new THREE.ConeGeometry(0.8, 2.4, 5).translate(0, 1.2, 0),
      new THREE.MeshBasicMaterial({ color: 0xffa63d, fog: false }), yerler.length, true,
    );
    // Alevlerin çevresindeki kızıllık
    const tuval = document.createElement('canvas');
    tuval.width = tuval.height = 64;
    const cizim = tuval.getContext('2d');
    const gecis = cizim.createRadialGradient(32, 32, 0, 32, 32, 32);
    gecis.addColorStop(0, 'rgba(255,170,80,.9)');
    gecis.addColorStop(0.3, 'rgba(255,110,30,.35)');
    gecis.addColorStop(1, 'rgba(255,80,10,0)');
    cizim.fillStyle = gecis;
    cizim.fillRect(0, 0, 64, 64);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(yerler.flatMap(([x, z]) => [x, YER + 2.5, z]), 3));
    const hale = new THREE.Points(geo, new THREE.PointsMaterial({
      map: new THREE.CanvasTexture(tuval), size: 15, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    }));
    sahne.add(hale);
    return { yerler, alev, hale };
  }

  function mancinikKur() {
    // [x, z, hedef x, hedef z]: hedefler kalenin dışındaki kaya yüzü; taş hiçbir zeminin üstünden geçmez.
    const liste = [[38, 82, 30, 13], [72, 88, 68, 0], [104, 84, 90, 0], [134, 76, 112, 8], [212, -34, 129, -10]]
      .map(([x, z, hx, hz], i) => ({ x, z, hx, hz, hy: kayaBoyu(hx, hz), ry: Math.atan2(hx - x, hz - z), sure: 10 + i * 1.3, kayma: i * 2.7 }));
    const B = 1.5;
    let kol = null;
    if (varlikYolu('modeller/mancinik.glb')) {
      for (const m of liste) {
        const g = nesne('mancinik', [3, 4, 5], 0x6b4423);
        g.position.set(m.x, YER, m.z);
        g.rotation.y = m.ry;
        g.scale.setScalar(B);
        sahne.add(g);
      }
    } else {
      const ahsap = 0x7a5230;
      const govde = cogalt(mergeGeometries([
        kutuGeo(0.4, 0.4, 5, -1.3, 0.3, 0, ahsap), kutuGeo(0.4, 0.4, 5, 1.3, 0.3, 0, ahsap),
        kutuGeo(3, 0.4, 0.4, 0, 0.3, 2, ahsap), kutuGeo(3, 0.4, 0.4, 0, 0.3, -2, ahsap),
        ...[-1.3, 1.3].flatMap((x) => [-0.45, 0.45].map((e) => boya(
          new THREE.BoxGeometry(0.3, 3.8, 0.3).rotateX(e).translate(x, 2, -e * 1.9), ahsap,
        ))),
        kutuGeo(3, 0.3, 0.3, 0, 3.6, 0, ahsap),
      ]), boyali, liste.length);
      liste.forEach((m, i) => govde.setMatrixAt(i, koy(m.x, YER, m.z, m.ry, B, B, B)));
      kol = cogalt(mergeGeometries([
        kutuGeo(0.3, 5, 0.3, 0, 1.2, 0, 0x8f6238), kutuGeo(0.9, 0.8, 0.7, 0, -1.4, 0, 0x55483c),
      ]), boyali, liste.length, true);
    }
    const tas = cogalt(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xb5a994, emissive: 0x2a2420 }), liste.length, true);
    const toz = cogalt(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0xb9a88c, transparent: true, opacity: 0.55, depthWrite: false }), liste.length, true);
    return { liste, B, kol, tas, toz };
  }

  function mancinikGuncelle(zaman) {
    const { liste, B, kol, tas, toz } = mancinik;
    const UCUS = 5;
    for (let i = 0; i < liste.length; i++) {
      const m = liste[i];
      const t = (zaman + m.kayma) % m.sure;
      const u = (t - 0.3) / UCUS;
      if (kol) {
        const kalkik = t < 0.3 ? t / 0.3 : Math.max(0, 1 - (t - 1.2) / 5);
        kol.setMatrixAt(i, koy(m.x, YER + 3.6 * B, m.z, m.ry, B, B, B, -2.1 + 2.5 * Math.min(1, kalkik)));
      }
      const ucuyor = u > 0 && u < 1;
      const v = ucuyor ? u : 0;
      const bas = YER + 9;
      tas.setMatrixAt(i, koy(
        m.x + (m.hx - m.x) * v, bas + (m.hy - bas) * v + 128 * v * (1 - v), m.z + (m.hz - m.z) * v,
        t * 2, ucuyor ? 0.9 : 0, ucuyor ? 0.8 : 0, ucuyor ? 0.9 : 0, t * 3,
      ));
      const s = (u - 1) * UCUS / 1.4;
      const b = s > 0 && s < 1 ? Math.sin(Math.sqrt(s) * Math.PI) * 3.2 : 0;
      toz.setMatrixAt(i, koy(m.hx, m.hy + s * 2, m.hz, i, b, b * 0.8, b));
    }
    if (kol) kol.instanceMatrix.needsUpdate = true;
    tas.instanceMatrix.needsUpdate = true;
    toz.instanceMatrix.needsUpdate = true;
  }

  function gokKur() {
    const c = (h) => new THREE.Color(h);
    // an: gecen değeri; ışıltı doğu ufkunda toplanır
    const evreler = [
      { an: 0, tepe: c(0x070b1f), orta: c(0x15204a), ufuk: c(0x2b3a66), isilti: c(0x2f3f6e), gunes: c(0x9db4e8), isik: 0.35, yildiz: 1 },
      { an: 0.5, tepe: c(0x101a40), orta: c(0x2b3a72), ufuk: c(0x4e5486), isilti: c(0xa8688a), gunes: c(0xb4b4e0), isik: 0.5, yildiz: 0.7 },
      { an: 0.8, tepe: c(0x2c4078), orta: c(0x7d6f9e), ufuk: c(0xb08a98), isilti: c(0xff8f58), gunes: c(0xffb48a), isik: 0.78, yildiz: 0.15 },
      { an: 1, tepe: c(0x5f86bd), orta: c(0xc79fae), ufuk: c(0xe0aa92), isilti: c(0xffb25e), gunes: c(0xffcf96), isik: 1, yildiz: 0 },
    ];
    // Halkalar ufka doğru sıklaşır
    const geo = new THREE.SphereGeometry(500, 40, 28);
    const p = geo.attributes.position;
    const dogu = new Float32Array(p.count);
    const yuks = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const n = p.getY(i) / 500;
      const y = Math.sign(n) * Math.abs(n) ** 1.8;
      const yatay = Math.hypot(p.getX(i), p.getZ(i)) || 1;
      const r = Math.sqrt(1 - y * y) * 500;
      dogu[i] = Math.max(0, p.getX(i) / yatay) ** 2;
      p.setXYZ(i, p.getX(i) / yatay * r, y * 500, p.getZ(i) / yatay * r);
      yuks[i] = y;
    }
    boya(geo, 0);
    const kure = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    const yildizYeri = [];
    while (yildizYeri.length < 650 * 3) {
      const y = rast(0.06, 1);
      const a = rast(0, Math.PI * 2);
      const r = Math.sqrt(1 - y * y);
      yildizYeri.push(Math.cos(a) * r * 480, y * 480, Math.sin(a) * r * 480);
    }
    const yGeo = new THREE.BufferGeometry();
    yGeo.setAttribute('position', new THREE.Float32BufferAttribute(yildizYeri, 3));
    const yildizlar = new THREE.Points(yGeo, new THREE.PointsMaterial({ color: 0xdfe6ff, size: 1.8, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
    for (const o of [kure, yildizlar]) {
      o.frustumCulled = false;
      sahne.add(o);
    }
    kure.renderOrder = -10;
    yildizlar.renderOrder = -9;
    return { evreler, geo, dogu, yuks, kure, yildizlar, son: -1 };
  }

  const sonuc = { sis: new THREE.Color(), gunes: new THREE.Color(), isik: 0 };
  const tepe = new THREE.Color();
  const orta = new THREE.Color();
  const isilti = new THREE.Color();
  function gokGuncelle(gecen) {
    if (Math.abs(gecen - gok.son) < 0.001) return;
    gok.son = gecen;
    const { evreler, geo, dogu, yuks } = gok;
    let i = 0;
    while (i < evreler.length - 2 && gecen > evreler[i + 1].an) i++;
    const a = evreler[i];
    const b = evreler[i + 1];
    const k = THREE.MathUtils.clamp((gecen - a.an) / (b.an - a.an), 0, 1);
    tepe.lerpColors(a.tepe, b.tepe, k);
    orta.lerpColors(a.orta, b.orta, k);
    isilti.lerpColors(a.isilti, b.isilti, k);
    sonuc.sis.lerpColors(a.ufuk, b.ufuk, k);
    sonuc.gunes.lerpColors(a.gunes, b.gunes, k);
    sonuc.isik = a.isik + (b.isik - a.isik) * k;
    const r = geo.attributes.color;
    for (let j = 0; j < r.count; j++) {
      const y = Math.max(0, yuks[j]);
      renk.copy(sonuc.sis);
      if (y < 0.25) renk.lerp(orta, y / 0.25);
      else renk.copy(orta).lerp(tepe, Math.min(1, (y - 0.25) / 0.5));
      // Ufuk çizgisinin kendisi sisle aynı kalır ki ova göğe karışsın.
      const parlak = dogu[j] * Math.min(1, y / 0.015) * Math.exp(-y * 4.5);
      renk.lerp(isilti, Math.min(1, parlak * 1.1));
      r.setXYZ(j, renk.r, renk.g, renk.b);
    }
    r.needsUpdate = true;
    gok.yildizlar.material.opacity = a.yildiz + (b.yildiz - a.yildiz) * k;
    gok.yildizlar.visible = gok.yildizlar.material.opacity > 0.01;
    pencereler.material.color.setScalar(1 - 0.35 * gecen);
  }

  pencereleriDiz();

  let zaman = 0;
  function guncelle(dt, gecen, konum) {
    zaman += dt;
    gokGuncelle(gecen);
    gok.kure.position.copy(konum);
    gok.yildizlar.position.copy(konum);
    const { yerler, alev, hale } = atesler;
    for (let i = 0; i < yerler.length; i++) {
      const [x, z, s] = yerler[i];
      const t = 1 + 0.22 * Math.sin(zaman * 9 + i * 2.1) + 0.14 * Math.sin(zaman * 17 + i * 5.3);
      alev.setMatrixAt(i, koy(x, YER, z, zaman + i, s, s * t, s));
    }
    alev.instanceMatrix.needsUpdate = true;
    hale.material.opacity = (0.9 + 0.1 * Math.sin(zaman * 11)) * (1 - 0.55 * gecen);
    mancinikGuncelle(zaman);
    return sonuc;
  }

  return {
    guncelle,
    bakis: { konum: new THREE.Vector3(57, 6, -10.5), hedef: new THREE.Vector3(122, -12, -72) },
  };
}
