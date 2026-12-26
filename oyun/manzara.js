// Surlardan görünen manzara: kale kayası, şehir, Eğri Minare, kuşatma ordugâhı ve gök.
// Yalnızca görüntü; çarpışması yok. Işıkları ve sisi main.js yönetir.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { modelAl, nesne, varlikYolu } from './varliklar.js';
import { kaleyeUzaklik, kayaBoyu } from './kale.js';
import { boya, dunyaUV, tasMalzemesi } from './doku.js';

const YER = -28;
const EN_COK_UCGEN = 700000; // ev/çadır modelleri ağırsa uzaktakiler kutu kalır

let tohum = 1122;
function rast(a = 0, b = 1) {
  tohum = (tohum + 0x6d2b79f5) | 0;
  let t = Math.imul(tohum ^ (tohum >>> 15), 1 | tohum);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return a + (b - a) * (((t ^ (t >>> 14)) >>> 0) / 4294967296);
}

const kutuGeo = (en, boy, der, x, y, z, renk) => boya(new THREE.BoxGeometry(en, boy, der).translate(x, y, z), renk);
// Taş dokusunun düz bir noktası: ahşap, toprak gibi taş olmayan parçalar için
function dokusuz(geo) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.13, 0.05);
  return geo;
}

const gecis = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// Kale kayası ile büyük burcun çevresi: ev, ağaç konmaz, zemin düz kalır.
function kaledenUzak(x, z) {
  return Math.min(kaleyeUzaklik(x, z), 22 + Math.hypot(Math.max(122 - x, 0, x - 175), Math.max(-40 - z, 0, z - 15)));
}
// Arazinin yüksekliği. Dışarıdaki her şey buna oturur.
export function zeminBoyu(x, z) {
  const k = gecis(22, 50, kaledenUzak(x, z));
  if (k === 0) return YER;
  const dalga = 1.3 * Math.sin(x * 0.05 + z * 0.021) + 1.5 * Math.sin(z * 0.047 - x * 0.016 + 1.3);
  const teras = 9 * gecis(45, 170, -z); // şehir kuzeybatıya doğru basamaklanır
  const uzak = gecis(165, 320, Math.hypot(x - 90, z + 30));
  const tepe = 17 + 11 * Math.sin(x * 0.019 + z * 0.008 + 0.6) + 9 * Math.sin(z * 0.023 - x * 0.011)
    + 9 * (1 - 2 * Math.abs(Math.sin(x * 0.021 + z * 0.027 + 2)));
  return YER + k * (dalga + teras + uzak * tepe);
}
const MINARE = new THREE.Vector3(130, zeminBoyu(130, -70) - 0.6, -70);
// Evlerin arasında yer ayrılan yapılar: x, z, yarıçap
const CAMI = [149, -84, 21];
const HAMAM = [92, -70, 11];
const KILISE = [58, -88, 11];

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
  let daglar;
  let avlular;
  kayaVeOva();
  const evler = evleriDiz();
  const evKutulari = evKutusuKur();
  const pencereler = pencereKur();
  avluVeAgacKur();
  minareKur();
  yapilariKur();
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
    const cizgiler = (bas, ince0, ince1, son) => {
      const l = [];
      for (let v = bas; v < son; v += v >= ince0 && v < ince1 ? 6 : 14) l.push(v);
      return l;
    };
    const xler = cizgiler(-340, -60, 270, 520);
    const zler = cizgiler(-430, -215, 70, 420);
    const n = xler.length;
    const kose = [];
    const renkler = [];
    const sira = [];
    const altin = new THREE.Color(0xc09a55);
    const toprak = new THREE.Color(0x8a6c48);
    const sokak = new THREE.Color(0xa88a62);
    for (const z of zler) for (const x of xler) {
      const y = zeminBoyu(x, z);
      kose.push(x, y, z);
      const leke = 0.5 + 0.28 * Math.sin(x * 0.07 + 2 * Math.sin(z * 0.05)) + 0.22 * Math.sin(z * 0.11 - x * 0.04);
      const egim = Math.abs(zeminBoyu(x + 4, z) - y) + Math.abs(zeminBoyu(x, z + 4) - y);
      renk.copy(altin).lerp(toprak, Math.min(1, leke * 0.6 + egim * 0.35 + rast(0, 0.2)));
      if (sehirde(x, z) < 1) renk.lerp(sokak, 0.7);
      renk.multiplyScalar(rast(0.86, 1.08)).toArray(renkler, renkler.length);
    }
    for (let j = 0; j < zler.length - 1; j++) for (let i = 0; i < n - 1; i++) {
      const a = j * n + i;
      sira.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
    }
    const ova = new THREE.BufferGeometry();
    ova.setAttribute('position', new THREE.Float32BufferAttribute(kose, 3));
    ova.setAttribute('color', new THREE.Float32BufferAttribute(renkler, 3));
    ova.setIndex(sira);
    ova.computeVertexNormals();
    sahne.add(new THREE.Mesh(ova, boyali));

    // Ufukta iki sıra puslu dağ. Rengi sisin rengiyle çarpılır, etekleri pusa karışır.
    const sirt = (r, taban, oynama, faz, koyu) => {
      const adet = 200;
      const g = new THREE.CylinderGeometry(r, r, 1, adet, 2, true);
      const p = g.attributes.position;
      const c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) {
        const a = Math.atan2(p.getZ(i), p.getX(i));
        const ust = p.getY(i) + 0.5;
        const boy = taban + oynama * (0.5 * Math.sin(a * 3 + faz) + 0.4 * Math.sin(a * 7 + faz * 2)
          + 0.3 * (1 - 2 * Math.abs(Math.sin(a * 8.5 + faz))) + 0.1 * Math.sin(a * 31 + faz) + 0.07 * Math.sin(a * 57));
        p.setXYZ(i, p.getX(i) + 80, YER - 6 + (boy - YER + 6) * ust, p.getZ(i) - 10);
        const k = ust ** 1.5;
        c.set([1 + (koyu[0] - 1) * k, 1 + (koyu[1] - 1) * k, 1 + (koyu[2] - 1) * k], i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      return g;
    };
    daglar = new THREE.Mesh(
      mergeGeometries([sirt(455, 34, 17, 0.7, [0.7, 0.78, 0.92]), sirt(400, 14, 13, 2.9, [0.5, 0.56, 0.66])]),
      new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }),
    );
    sahne.add(daglar);
  }

  // Şehrin sınırı: 1'den küçükse içeride
  function sehirde(x, z) {
    return Math.min(((x - 98) / 135) ** 2 + ((z + 95) / 78) ** 2, ((x - 72) / 66) ** 2 + ((z - 46) / 24) ** 2);
  }

  function evleriDiz() {
    const liste = [];
    // Kıvrılan sokaklar boyunca sırt sırta, bitişik ev dizileri
    const dizi = (zc, faz, bas, son) => {
      const hat = (x) => zc + 7 * Math.sin(x * 0.022 + faz) + 2.5 * Math.sin(x * 0.06 + faz * 2.6);
      let x0 = bas + rast(0, 8);
      while (x0 < son) {
        const x1 = x0 + rast(26, 52);
        for (const taraf of [1, -1]) {
          for (let x = x0; x < x1;) {
            const en = rast(5, 9);
            const der = rast(6, 8);
            const ox = x + en / 2;
            const oz = hat(ox) + taraf * (der / 2 - 0.2);
            const ry = -Math.atan(hat(ox + 0.5) - hat(ox - 0.5));
            x += en * Math.cos(ry);
            if (kaledenUzak(ox, oz) < 27 || Math.hypot(ox - MINARE.x, oz - MINARE.z) < 12) continue;
            if ([CAMI, HAMAM, KILISE].some(([a, b, r]) => Math.hypot(ox - a, oz - b) < r + 3)) continue;
            if (sehirde(ox, oz) > rast(0.82, 1.08)) continue;
            liste.push({
              x: ox, z: oz, y: zeminBoyu(ox, oz) - 1.1, ry: ry + (taraf < 0 ? Math.PI : 0), en: en + 0.5, der,
              boy: 1.1 + (rast() < 0.45 ? rast(5, 6.4) : rast(2.9, 4)), ton: rast(), avlu: rast() < 0.13,
            });
          }
        }
        x0 = x1 + rast(2.8, 4.2);
      }
    };
    for (let j = 0; j < 9; j++) dizi(-47 - j * 16.6, j * 0.4, -45, 240);
    dizi(38, 2, 4, 140);
    dizi(56, 2.5, 4, 140);
    avlular = liste.filter((e) => e.avlu);
    // Uzaktan yakına: model ağır çıkarsa sondakiler (yakınlar) modele geçer.
    return liste.filter((e) => !e.avlu).sort((a, b) => Math.hypot(b.x - 80, b.z + 11) - Math.hypot(a.x - 80, a.z + 11));
  }

  function evKutusuKur() {
    const AHSAP = 0x4a3220;
    const TOPRAK = 0xe8dcc4;
    const parca = [
      kutuGeo(1, 1, 1, 0, 0.5, 0, 0xffffff),
      dokusuz(kutuGeo(1.005, 0.02, 1.03, 0, 0.955, 0, AHSAP)),
      dokusuz(kutuGeo(1.012, 0.05, 1.045, 0, 0.99, 0, TOPRAK)),
      dokusuz(kutuGeo(0.17, 0.42, 0.02, -0.18, 0.3, 0.5, 0x3a2617)),
    ];
    // Dışarı taşan dam kirişleri
    for (const yuz of [1, -1]) for (let i = 0; i < 6; i++) {
      parca.push(dokusuz(kutuGeo(0.028, 0.035, 0.09, -0.42 + i * 0.168, 0.915, yuz * 0.525, AHSAP)));
    }
    // Duvar dibi koyulaşır, taş sıraları küçülür
    const govde = parca[0].attributes;
    for (let i = 0; i < govde.uv.count; i++) govde.uv.setXY(i, govde.uv.getX(i) * 2, govde.uv.getY(i) * 1.5);
    for (let i = 0; i < govde.position.count; i++) if (govde.position.getY(i) < 0.5) govde.color.setXYZ(i, 0.6, 0.55, 0.5);
    const ag = cogalt(mergeGeometries(parca), tasMalzemesi, evler.length);
    // Damdaki yazlık oda: önü açık
    const oda = mergeGeometries([
      kutuGeo(1, 1, 0.55, 0, 0.5, -0.22, 0xffffff), dokusuz(kutuGeo(0.84, 0.72, 0.02, 0, 0.42, 0.06, 0x241910)),
      dokusuz(kutuGeo(0.06, 0.95, 0.06, -0.45, 0.47, 0.45, AHSAP)), dokusuz(kutuGeo(0.06, 0.95, 0.06, 0.45, 0.47, 0.45, AHSAP)),
      dokusuz(kutuGeo(0.05, 0.95, 0.05, 0, 0.47, 0.45, AHSAP)), dokusuz(kutuGeo(1.12, 0.1, 1.12, 0, 0.98, 0, TOPRAK)),
    ]);
    damOdalari = cogalt(oda, tasMalzemesi, evler.length);
    evler.forEach((e, i) => {
      ag.setMatrixAt(i, koy(e.x, e.y, e.z, e.ry, e.en, e.boy, e.der));
      evRengi(e.ton);
      ag.setColorAt(i, renk);
      damOdalari.setColorAt(i, renk);
      const k = rast() < 0.28 ? 1 : 0; // her evde yok
      const kx = e.en * 0.2;
      const kz = e.der * -0.18;
      damOdalari.setMatrixAt(i, koy(
        e.x + Math.cos(e.ry) * kx + Math.sin(e.ry) * kz, e.y + e.boy, e.z - Math.sin(e.ry) * kx + Math.cos(e.ry) * kz,
        e.ry, k * rast(2.6, 4), k * rast(2, 2.5), k * rast(2.8, 4),
      ));
    });
    return ag;
  }
  // Bal rengi taş, kerpiç, koyu toprak
  function evRengi(ton) {
    if (ton < 0.4) renk.setHSL(0.09, 0.74, 0.54 + ton * 0.2);
    else if (ton < 0.8) renk.setHSL(0.085, 0.6, 0.42 + (ton - 0.4) * 0.25);
    else renk.setHSL(0.078, 0.55, 0.37);
    return renk;
  }

  function avluVeAgacKur() {
    const duvar = mergeGeometries([
      kutuGeo(1, 1, 0.07, 0, 0.5, 0.46, 0xffffff), kutuGeo(1, 1, 0.07, 0, 0.5, -0.46, 0xffffff),
      kutuGeo(0.07, 1, 1, 0.46, 0.5, 0, 0xffffff), kutuGeo(0.07, 1, 1, -0.46, 0.5, 0, 0xffffff),
    ]);
    const ag = cogalt(duvar, tasMalzemesi, avlular.length);
    const dut = [];
    avlular.forEach((e, i) => {
      ag.setMatrixAt(i, koy(e.x, e.y, e.z, e.ry, e.en, 3.3, e.der));
      ag.setColorAt(i, evRengi(e.ton));
      if (e.ton < 0.7) dut.push([e.x, e.z]);
    });
    const kavak = [];
    for (let i = 0; i < 500 && kavak.length < 60; i++) {
      const x = rast(-60, 250);
      const z = rast(-190, 70);
      const s = sehirde(x, z);
      if (s < 0.85 || s > 1.5 || kaledenUzak(x, z) < 27) continue;
      const adet = 2 + Math.floor(rast(0, 4)); // kavaklar sıra sıra durur
      for (let k = 0; k < adet; k++) kavak.push([x + k * 2.6, z + k * rast(0.4, 1.2)]);
    }
    const agac = (geo, yerler, en0, en1, boy0, boy1) => {
      const a = cogalt(geo, boyali, yerler.length);
      yerler.forEach(([x, z], i) => {
        const en = rast(en0, en1);
        a.setMatrixAt(i, koy(x, zeminBoyu(x, z) - 0.3, z, rast(0, 6), en, rast(boy0, boy1), en));
        a.setColorAt(i, renk.setScalar(rast(0.7, 1.1)));
      });
    };
    agac(mergeGeometries([
      boya(new THREE.CylinderGeometry(0.06, 0.09, 0.2, 5).translate(0, 0.1, 0), 0x5b4632),
      boya(new THREE.CylinderGeometry(0.42, 0.26, 0.4, 7).translate(0, 0.35, 0), 0x55602f),
      boya(new THREE.ConeGeometry(0.42, 0.48, 7).translate(0, 0.79, 0), 0x66713a),
    ]), kavak, 2.4, 3.4, 9, 14);
    agac(mergeGeometries([
      boya(new THREE.CylinderGeometry(0.05, 0.08, 0.5, 5).translate(0, 0.25, 0), 0x5b4632),
      boya(new THREE.SphereGeometry(0.5, 7, 5).scale(1, 0.62, 1).translate(0, 0.68, 0), 0x5c6532),
    ]), dut, 4, 5.5, 4.6, 6);
  }

  function pencereKur() {
    for (const e of evler) {
      e.pencere = [];
      const kat = e.boy > 5 ? [0.45, 0.76] : [0.62];
      for (const yuz of [0, 0, 2, 1]) for (const y of kat) {
        if (rast() < 0.55) e.pencere.push({ yuz, kay: rast(-0.36, 0.36), y });
      }
    }
    const adet = evler.reduce((t, e) => t + e.pencere.length, 0);
    const ag = cogalt(new THREE.PlaneGeometry(0.6, 0.85), new THREE.MeshBasicMaterial(), adet);
    for (let i = 0; i < adet; i++) {
      ag.setColorAt(i, rast() < 0.24 ? renk.setHSL(rast(0.07, 0.11), 0.95, rast(0.36, 0.58)) : renk.setHex(0x1c130c));
    }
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
        pencereler.setMatrixAt(n++, koy(x, e.y + boy * p.y, z, a, 1, 1, 1));
      }
    });
    pencereler.instanceMatrix.needsUpdate = true;
  }

  // Tuğla gövdenin çevresini saran geometrik kuşaklar
  function tuglaDokusu() {
    const EN = 256;
    const BOY = 1024;
    const tuval = document.createElement('canvas');
    tuval.width = EN;
    tuval.height = BOY;
    const c = tuval.getContext('2d');
    const KOYU = '#8a4d30';
    const ACIK = '#cc9666';
    for (let y = 0; y < BOY; y += 8) for (let x = -16; x < EN; x += 16) {
      c.fillStyle = `hsl(${rast(17, 25)},${rast(42, 54)}%,${rast(40, 50)}%)`;
      c.fillRect(x + (y % 16 ? 8 : 0), y, 15, 7);
    }
    const cok = (noktalar, renk) => {
      c.fillStyle = renk;
      c.beginPath();
      noktalar.forEach(([x, y]) => c.lineTo(x, y));
      c.fill();
    };
    const desen = [
      (y, h) => { // baklava
        for (let x = 32; x < EN; x += 64) {
          cok([[x - 30, y + h / 2], [x, y + 4], [x + 30, y + h / 2], [x, y + h - 4]], ACIK);
          cok([[x - 17, y + h / 2], [x, y + h * 0.24], [x + 17, y + h / 2], [x, y + h * 0.76]], KOYU);
          cok([[x - 7, y + h / 2], [x, y + h * 0.4], [x + 7, y + h / 2], [x, y + h * 0.6]], ACIK);
        }
      },
      (y, h) => { // zikzak
        c.strokeStyle = ACIK;
        c.lineWidth = 11;
        for (const k of [0.3, 0.72]) {
          c.beginPath();
          for (let i = -1; i <= 9; i++) c.lineTo(i * 32, y + h * k + (i % 2 ? 12 : -12));
          c.stroke();
        }
      },
      (y, h) => { // dama
        c.fillStyle = ACIK;
        for (let i = 0; i < 16; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) c.fillRect(i * 16, y + 4 + j * (h - 8) / 5, 16, (h - 8) / 5);
      },
      (y, h) => { // menderes
        c.strokeStyle = ACIK;
        c.lineWidth = 8;
        for (let x = 0; x < EN; x += 64) {
          c.beginPath();
          for (const [a, b] of [[0, 0.88], [0, 0.14], [50, 0.14], [50, 0.66], [22, 0.66], [22, 0.42]]) c.lineTo(x + 5 + a, y + h * b);
          c.stroke();
          c.fillStyle = ACIK;
          c.fillRect(x, y + h * 0.84, 64, 7);
        }
      },
    ];
    for (let i = 0; i < 8; i++) {
      const y = 26 + i * 126;
      c.fillStyle = KOYU;
      c.fillRect(0, y, EN, 82);
      desen[i % 4](y, 82);
      c.fillStyle = ACIK;
      c.fillRect(0, y - 6, EN, 6);
      c.fillRect(0, y + 82, EN, 6);
    }
    const doku = new THREE.CanvasTexture(tuval);
    doku.wrapS = THREE.RepeatWrapping;
    doku.repeat.x = 3;
    doku.colorSpace = THREE.SRGBColorSpace;
    doku.anisotropy = 8;
    return doku;
  }

  function minareKur() {
    let govde;
    if (varlikYolu('modeller/egri-minare.glb')) {
      govde = nesne('egri-minare', [8, 40, 8], 0xb5714a);
    } else {
      govde = new THREE.Group();
      const sil = (ust, alt, boy, y, r, kenar = 24) => dunyaUV(boya(new THREE.CylinderGeometry(ust, alt, boy, kenar).translate(0, y, 0), r));
      const tas = mergeGeometries([
        dunyaUV(kutuGeo(8.4, 10, 8.4, 0, 4, 0, 0xd2a765)), dunyaUV(kutuGeo(8.8, 0.5, 8.8, 0, 9.1, 0, 0xdcc299)),
        sil(3.5, 5.2, 1.6, 10.1, 0xd2a765, 8),
        // Şerefe: iki basamaklı çıkma, alçak korkuluk
        sil(3.5, 2.8, 0.8, 32.2, 0xc58a5c), sil(4, 3.5, 0.6, 32.9, 0xdba673), sil(4, 4, 1, 33.7, 0xc58a5c),
        // Kısa ve ince üst gövde, basık külah
        sil(1.95, 2.05, 4.2, 35.6, 0xb87a50), sil(2.2, 2.2, 0.4, 37.8, 0xe3b984),
        dunyaUV(boya(new THREE.SphereGeometry(2, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.8, 1).translate(0, 38, 0), 0x9b8468)),
      ]);
      const tasMat = tasMalzemesi.clone(); // gece de seçilsin diye hafif kendinden ışıklı
      tasMat.emissive.setHex(0x2e2014);
      const doku = tuglaDokusu();
      const tugla = new THREE.CylinderGeometry(2.75, 3.4, 21.2, 32, 1, true).translate(0, 21.4, 0);
      govde.add(new THREE.Mesh(tas, tasMat), new THREE.Mesh(tugla, new THREE.MeshLambertMaterial({ map: doku, emissive: 0x6a5240, emissiveMap: doku })));
    }
    govde.position.copy(MINARE);
    // Eğim bakış yönüne dik: surdan bakınca sağa yatık görünür.
    const bakisYonu = new THREE.Vector3(MINARE.x - 76, 0, MINARE.z + 11).normalize();
    govde.quaternion.setFromAxisAngle(bakisYonu, THREE.MathUtils.degToRad(6.5));
    sahne.add(govde);
  }

  // Ulu Cami, hamam ve Süryani kilisesi tek çizimde
  function yapilariKur() {
    const TAS = 0xd0a05c;
    const DAM = 0xb4935c;
    const GOLGE = 0x2a1e14;
    const parcalar = [];
    let kume = [];
    const ekle = (g, golge) => { const d = dunyaUV(g); kume.push(golge ? dokusuz(d) : d); };
    const kutu = (en, boy, der, x, y, z, r = TAS) => ekle(kutuGeo(en, boy, der, x, y, z, r), r === GOLGE || r === DAM);
    const kubbe = (r, x, y, z, basik = 0.75, rk = 0xc2a068) => ekle(boya(new THREE.SphereGeometry(r, 14, 6, 0, 7, 0, Math.PI / 2).scale(1, basik, 1).translate(x, y, z), rk));
    const kasnak = (r, boy, x, y, z) => ekle(boya(new THREE.CylinderGeometry(r, r, boy, 8).translate(x, y, z), TAS));
    const yerlestir = (x, z, ry) => {
      const g = mergeGeometries(kume);
      parcalar.push(g.applyMatrix4(koy(x, zeminBoyu(x, z), z, ry, 1, 1, 1)));
      kume = [];
    };

    // Ulu Cami: alçak, geniş, düz damlı; ortada küçük revaklı avlu. Harim güneyde (-x).
    const H = 6.6;
    const dam = (en, der, x, z) => { kutu(en, H + 2, der, x, H / 2 - 1, z); kutu(en + 0.5, 0.45, der + 0.5, x, H + 0.1, z, DAM); };
    dam(15, 24, -7.5, 0); dam(5, 24, 12.5, 0); dam(10.2, 7.5, 5, 8.25); dam(10.2, 7.5, 5, -8.25);
    kasnak(3.4, 1.4, -9, H + 0.9, 0);
    kubbe(3.3, -9, H + 1.6, 0);
    for (let i = 0; i < 4; i++) { // revak gözleri ve dış pencereler
      const z = -3.4 + i * 2.25;
      kutu(0.1, 3.6, 1.5, 9.95, 2.2, z, GOLGE); kutu(0.1, 3.6, 1.5, 0.05, 2.2, z, GOLGE);
      kutu(1.7, 3.6, 0.1, 1.5 + i * 2.35, 2.2, -4.45, GOLGE); kutu(1.7, 3.6, 0.1, 1.5 + i * 2.35, 2.2, 4.45, GOLGE);
    }
    for (let i = 0; i < 6; i++) {
      kutu(0.7, 1.5, 0.12, -13 + i * 5, 4.2, 12, GOLGE);
      kutu(1.1, 6.4, 0.7, -14.4 + i * 5.7, 2.6, 12.2, 0xc09450);
      kutu(0.12, 1.5, 0.7, -15, 4.2, -10 + i * 4, GOLGE);
    }
    kutu(3.6, 5.6, 0.7, 5, 2.6, 12.3, 0xe2b872); kutu(2, 3.8, 0.1, 5, 1.8, 12.7, GOLGE); // taç kapı
    yerlestir(CAMI[0], CAMI[1], 0.12);

    // Hamam: alçak gövdede kubbe kümesi
    kutu(15, 5, 11, 0, 1.2, 0, 0xc99a5c); kutu(7, 6.4, 7, -7, 1.9, 0, 0xc99a5c);
    kasnak(3, 0.8, -7, 5.4, 0); kubbe(2.9, -7, 5.8, 0, 0.85);
    for (const [x, z, r] of [[0, -2.6, 2], [0, 2.6, 2], [4.8, -2.6, 2], [4.8, 2.6, 2]]) kubbe(r, x, 3.6, z, 0.8);
    kutu(1, 3, 1, 6.6, 5, 0, 0x8d7452); kutu(1.4, 2.4, 0.1, -7, 1.2, 3.55, GOLGE);
    yerlestir(HAMAM[0], HAMAM[1], -0.1);

    // Süryani kilisesi: yalın taş yapı, beşik çatı, apsis, küçük çan kemeri
    const cati = new THREE.CylinderGeometry(4.4, 4.4, 14.4, 3, 1).rotateX(Math.PI / 2).rotateZ(Math.PI).scale(1.02, 0.5, 1);
    cati.computeBoundingBox();
    kutu(7.4, 8, 14, 0, 2.6, 0, 0xdcb070);
    ekle(boya(cati.translate(0, 6.6 - cati.boundingBox.min.y, 0), 0x9a7c56));
    ekle(boya(new THREE.CylinderGeometry(2.6, 2.6, 6, 10).translate(0, 2, 7), 0xdcb070));
    ekle(boya(new THREE.ConeGeometry(2.9, 1.5, 10).translate(0, 5.7, 7), 0x9a7c56));
    kutu(0.5, 2.6, 0.7, -1, 9.6, -6.4); kutu(0.5, 2.6, 0.7, 1, 9.6, -6.4); kutu(2.9, 0.5, 0.9, 0, 11, -6.4);
    for (const z of [-3.5, 0, 3.5]) for (const x of [-3.72, 3.72]) kutu(0.1, 1.6, 0.6, x, 4.2, z, GOLGE);
    yerlestir(KILISE[0], KILISE[1], -1.2);
    sahne.add(new THREE.Mesh(mergeGeometries(parcalar), tasMalzemesi));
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
        liste.push({ x, y: zeminBoyu(x, z) - 0.25, z, ry: rast(0, 6.28), en, boy: rast(3.6, 4.8), der: en, ton: rast() });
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
      ag.setMatrixAt(i, koy(c.x, c.y, c.z, c.ry, c.en, c.boy, c.der));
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
        ag.setMatrixAt(i, koy(e.x, e.y, e.z, e.ry, s, s, s).multiply(yerel));
        ag.setColorAt(i, renk.setScalar(0.85 + e.ton * 0.15));
      }
    }
    kutular.count = ilk;
    kutular.visible = ilk > 0;
    sonra?.(olcu.x * k, olcu.y * k, olcu.z * k, ilk);
  }

  function atesKur() {
    const yerler = [];
    cadirlar.forEach((c, i) => { if (i % 4 === 0) yerler.push([c.x + 5, c.z - 4, rast(0.8, 1.5), zeminBoyu(c.x + 5, c.z - 4) - 0.2]); });
    const alev = cogalt(
      new THREE.ConeGeometry(0.8, 2.4, 5).translate(0, 1.2, 0),
      new THREE.MeshBasicMaterial({ color: 0xffa63d, fog: false }), yerler.length, true,
    );
    // Alevlerin çevresindeki kızıllık
    const tuval = document.createElement('canvas');
    tuval.width = tuval.height = 64;
    const cizim = tuval.getContext('2d');
    const halka = cizim.createRadialGradient(32, 32, 0, 32, 32, 32);
    halka.addColorStop(0, 'rgba(255,170,80,.9)');
    halka.addColorStop(0.3, 'rgba(255,110,30,.35)');
    halka.addColorStop(1, 'rgba(255,80,10,0)');
    cizim.fillStyle = halka;
    cizim.fillRect(0, 0, 64, 64);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(yerler.flatMap(([x, z, , y]) => [x, y + 2.5, z]), 3));
    const hale = new THREE.Points(geo, new THREE.PointsMaterial({
      map: new THREE.CanvasTexture(tuval), size: 15, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    }));
    sahne.add(hale);
    return { yerler, alev, hale };
  }

  function mancinikKur() {
    // [x, z, hedef x, hedef z, hedef y]: hedefler kalenin dışındaki kaya yüzü, sonuncusu büyük burcun doğu yüzü; taş hiçbir zeminin üstünden geçmez.
    const liste = [[38, 82, 30, 13], [72, 88, 68, 0], [104, 84, 90, 0], [134, 76, 112, 8], [212, -34, 153.5, -16, -6]]
      .map(([x, z, hx, hz, hy = kayaBoyu(hx, hz)], i) => ({ x, y: zeminBoyu(x, z) - 0.15, z, hx, hz, hy, ry: Math.atan2(hx - x, hz - z), sure: 10 + i * 1.3, kayma: i * 2.7 }));
    const B = 1.5;
    let kol = null;
    if (varlikYolu('modeller/mancinik.glb')) {
      for (const m of liste) {
        const g = nesne('mancinik', [3, 4, 5], 0x6b4423);
        g.position.set(m.x, m.y, m.z);
        g.rotation.y = m.ry;
        g.scale.setScalar(B);
        sahne.add(g);
        m.model = g;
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
      liste.forEach((m, i) => govde.setMatrixAt(i, koy(m.x, m.y, m.z, m.ry, B, B, B)));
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
      // Kol 0,3 saniyede hedefe doğru savrulur, sonra yavaşça geriye çekilir
      const kalkik = Math.min(1, t < 0.3 ? t / 0.3 : Math.max(0, 1 - (t - 1.2) / 5));
      const kolAcisi = -2.1 + 2.5 * kalkik;
      if (kol) kol.setMatrixAt(i, koy(m.x, m.y + 3.6 * B, m.z, m.ry, B, B, B, kolAcisi));
      else if (m.kol ??= m.model.getObjectByName('kol')) m.kol.rotation.x = kolAcisi; // model yüklenince gelir
      const ucuyor = u > 0 && u < 1;
      const v = ucuyor ? u : 0;
      const bas = m.y + 9;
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
    // an: gecen değeri; ışıltı kuzeydoğu ufkunda (+x, +z) toplanır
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
      dogu[i] = Math.max(0, (p.getX(i) + p.getZ(i)) * Math.SQRT1_2 / yatay) ** 2;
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
    daglar.material.color.copy(sonuc.sis);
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
      const [x, z, s, y] = yerler[i];
      const t = 1 + 0.22 * Math.sin(zaman * 9 + i * 2.1) + 0.14 * Math.sin(zaman * 17 + i * 5.3);
      alev.setMatrixAt(i, koy(x, y, z, zaman + i, s, s * t, s));
    }
    alev.instanceMatrix.needsUpdate = true;
    hale.material.opacity = (0.9 + 0.1 * Math.sin(zaman * 11)) * (1 - 0.55 * gecen);
    mancinikGuncelle(zaman);
    return sonuc;
  }

  return {
    guncelle,
    bakis: { konum: new THREE.Vector3(57, 6, -10.5), hedef: new THREE.Vector3(138, -7, -59) },
  };
}
