// Karakter modellerinin (modeller/*.glb) kendi kolunu bir noktaya uzatır.
// Animasyon her karede kemikleri yeniden kurar; bu yüzden uzan() da her karede çağrılır.
// Model yoksa (kutu karakter) hiçbir şey yapmaz.

// taraf: 'Sol' ya da 'Sag' (karakterin kendi solu, sağı)
export function kolTut(THREE, karakter, taraf) {
  const V = () => new THREE.Vector3();
  const omuz = V(), dirsek = V(), bilek = V(), istenen = V(), yon = V(), yan = V(), simdiki = V();
  const donus = new THREE.Quaternion(), dunya = new THREE.Quaternion(), ust = new THREE.Quaternion();
  const bilek2 = V(), TUTUS = new THREE.Vector3(...TUTUS_YERI);
  let kemik = null, degisen = [];

  // Kemiği, "simdi" yönü "hedef" yönüne gelecek biçimde döndürür.
  function cevir(k, simdi, hedef) {
    donus.setFromUnitVectors(simdi.normalize(), hedef.normalize());
    k.getWorldQuaternion(dunya).premultiply(donus);
    k.parent.getWorldQuaternion(ust).invert();
    k.quaternion.copy(ust.multiply(dunya));
    k.updateWorldMatrix(false, true);
  }

  function kemikleriBul() {
    if (kemik) return true;
    const [kol, onKol, el] = ['kol', 'onKol', 'el'].map((ad) => karakter.getObjectByName(ad + taraf));
    if (!kol || !onKol || !el) return false;
    kemik = { kol, onKol, el, ilkEl: el.quaternion.clone() };
    return true;
  }

  // Omuz ve dirseği, bilek hedefe gelecek biçimde büker. kivrim: dirseğin kaçtığı yön.
  function buk(hedef, kivrim) {
    const { kol, onKol, el, ilkEl } = kemik;
    el.quaternion.copy(ilkEl);
    karakter.updateWorldMatrix(true, true);
    kol.getWorldPosition(omuz);
    onKol.getWorldPosition(dirsek);
    el.getWorldPosition(bilek);
    const a = omuz.distanceTo(dirsek), b = dirsek.distanceTo(bilek);

    yon.copy(hedef).sub(omuz);
    const u = THREE.MathUtils.clamp(yon.length(), 0.1, (a + b) * 0.995);
    yon.normalize();
    yan.copy(kivrim).addScaledVector(yon, -kivrim.dot(yon)).normalize();
    const boyuna = (a * a - b * b + u * u) / (2 * u);
    istenen.copy(yon).multiplyScalar(boyuna).addScaledVector(yan, Math.sqrt(Math.max(0, a * a - boyuna * boyuna)));

    cevir(kol, simdiki.copy(dirsek).sub(omuz), istenen);
    onKol.getWorldPosition(dirsek);
    el.getWorldPosition(bilek);
    cevir(onKol, simdiki.copy(bilek).sub(dirsek), istenen.copy(omuz).addScaledVector(yon, u).sub(dirsek));
    onKol.getWorldPosition(dirsek);
    el.getWorldPosition(bilek);
    simdiki.copy(bilek).sub(dirsek).normalize(); // ön kolun yönü
  }

  // El açık, hedefe uzanır. hedef: bileğin yeri. parmak: elin baktığı yön.
  function uzan(hedef, parmak, kivrim) {
    if (!kemikleriBul()) return;
    buk(hedef, kivrim);
    cevir(kemik.el, simdiki, istenen.copy(parmak)); // el ön kolun devamı sayılır
  }

  // Anahtar tutuşu: nesne başparmağın içiyle işaret parmağının yanı arasında sıkışır ve hep elle birlikte gider.
  // yer: sıkışan noktanın dünyadaki yeri. elDonusu: elin dönüşü (-y ön kolun ve anahtarın yönü, +z başparmak yanı).
  function kavra(yer, elDonusu, kivrim, nesne) {
    if (kemikleriBul()) {
      yumruk(true);
      const { onKol, el } = kemik;
      buk(bilek2.copy(TUTUS).applyQuaternion(elDonusu).negate().add(yer), kivrim);
      // Bileğin burulmasının çoğunu ön kol alır
      donus.copy(elDonusu).multiply(el.getWorldQuaternion(dunya).invert());
      const pay = 2 * Math.atan2(donus.x * simdiki.x + donus.y * simdiki.y + donus.z * simdiki.z, donus.w);
      donus.setFromAxisAngle(simdiki, Math.atan2(Math.sin(pay), Math.cos(pay)) * 0.65);
      onKol.getWorldQuaternion(dunya).premultiply(donus);
      onKol.quaternion.copy(onKol.parent.getWorldQuaternion(ust).invert().multiply(dunya));
      onKol.updateWorldMatrix(false, true);
      el.quaternion.copy(onKol.getWorldQuaternion(ust).invert().multiply(elDonusu));
      el.updateWorldMatrix(false, true);
      nesne.position.copy(TUTUS).applyMatrix4(el.matrixWorld);
    } else nesne.position.copy(yer);
    nesne.quaternion.copy(elDonusu);
  }

  // Modelde parmak kemiği yok: elin köşeleri bükülmüş bir kopyası takılır, bırakınca aslına dönülür.
  function yumruk(kapali) {
    if (!kemikleriBul() || (degisen.length > 0) === kapali) return;
    if (!kapali) {
      for (const [m, asil, kopya] of degisen) { m.geometry = asil; kopya.dispose(); }
      degisen = [];
      return;
    }
    karakter.traverse((m) => {
      const kopya = m.isSkinnedMesh && parmaklariKapat(THREE, m, kemik.el);
      if (kopya) { degisen.push([m, m.geometry, kopya]); m.geometry = kopya; }
    });
  }

  return { uzan, kavra, birak: () => yumruk(false) };
}

// Ölçüler oyuncu.glb'nin sol eline göre (bilek kemiğine göre, metre):
// parmaklar -y'ye uzanır, avuç -x'e bakar, başparmak +z yanındadır.
const TUTUS_YERI = [-0.04, -0.138, 0.047];
// Parmağın eksen çizgisi (x, y): kök, orta boğum, uç boğum, uç; her boğumda eklenen bükülme (radyan)
const PARMAK = [[0, -0.1], [-0.012, -0.133], [-0.04, -0.147], [-0.078, -0.145]];
const BUKUM = [0.7, 1.05, 0.3];
const BASPARMAK = { kok: [-0.012, -0.03], aci: 0.5, kalk: 0.017 };

function parmaklariKapat(THREE, ag, elKemigi) {
  const no = ag.skeleton.bones.indexOf(elKemigi), g = ag.geometry;
  const { position: yer, normal, skinIndex: kemikNo, skinWeight: agirlik } = g.attributes;
  const eleAit = (i) => { let t = 0; for (let k = 0; k < 4; k++) if (kemikNo.getComponent(i, k) === no) t += agirlik.getComponent(i, k); return t; };
  const yeniYer = yer.clone(), yeniNormal = normal.clone();
  const ele = ag.skeleton.boneInverses[no], geri = ele.clone().invert();
  const p = new THREE.Vector3(), n = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1);
  const gecis = THREE.MathUtils.smoothstep;
  let degisti = false;
  const don = ([px, py], aci) => {
    const c = Math.cos(aci), s = Math.sin(aci), x = p.x - px, y = p.y - py;
    p.x = px + x * c - y * s;
    p.y = py + x * s + y * c;
    n.applyAxisAngle(z, aci);
  };
  // Köşenin parmak ekseni boyunca yeri: 0 kök, 1 orta boğum, 2 uç boğum, 3 uç
  function boyunca() {
    let en = Infinity, sonuc = 0;
    for (let k = 0; k < 3; k++) {
      const [ax, ay] = PARMAK[k], dx = PARMAK[k + 1][0] - ax, dy = PARMAK[k + 1][1] - ay;
      const ham = ((p.x - ax) * dx + (p.y - ay) * dy) / (dx * dx + dy * dy);
      const t = THREE.MathUtils.clamp(ham, 0, 1), u = Math.hypot(p.x - ax - dx * t, p.y - ay - dy * t);
      if (u < en) { en = u; sonuc = k + (k ? t : Math.min(1, ham)); }
    }
    return sonuc;
  }
  for (let i = 0; i < yer.count; i++) {
    if (eleAit(i) < 0.5) continue;
    p.fromBufferAttribute(yer, i).applyMatrix4(ele);
    n.fromBufferAttribute(normal, i);
    const basparmak = p.x < -0.024 && p.y > (p.x < -0.04 ? -0.115 : -0.08) && p.z > 0;
    if (basparmak) {
      const w = gecis(-p.x, 0.024, 0.05);
      don(BASPARMAK.kok, BASPARMAK.aci * w);
      p.z += BASPARMAK.kalk * w;
    } else if (p.y < -0.085) {
      const s = boyunca();
      if (p.z < 0) p.z *= 1 - 0.14 * s; // açık duran parmaklar birbirine yaklaşır
      for (let k = 2; k >= 0; k--) don(PARMAK[k], -BUKUM[k] * gecis(s, k - 0.3, k + 0.3));
    } else continue;
    degisti = true;
    p.applyMatrix4(geri);
    yeniYer.setXYZ(i, p.x, p.y, p.z);
    yeniNormal.setXYZ(i, n.x, n.y, n.z);
  }
  if (!degisti) return null;
  const kopya = new THREE.BufferGeometry();
  for (const ad in g.attributes) kopya.setAttribute(ad, g.attributes[ad]);
  kopya.setAttribute('position', yeniYer).setAttribute('normal', yeniNormal);
  kopya.setIndex(g.index);
  return kopya;
}
