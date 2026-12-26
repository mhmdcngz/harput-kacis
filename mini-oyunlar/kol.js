// Karakter modellerinin (modeller/*.glb) kendi kolunu bir noktaya uzatır.
// Animasyon her karede kemikleri yeniden kurar; bu yüzden uzan() da her karede çağrılır.
// Model yoksa (kutu karakter) hiçbir şey yapmaz.

// taraf: 'Sol' ya da 'Sag' (karakterin kendi solu, sağı)
export function kolTut(THREE, karakter, taraf) {
  const V = () => new THREE.Vector3();
  const omuz = V(), dirsek = V(), bilek = V(), istenen = V(), yon = V(), yan = V(), simdiki = V();
  const donus = new THREE.Quaternion(), dunya = new THREE.Quaternion(), ust = new THREE.Quaternion();
  const bilek2 = V(), AVUC = new THREE.Vector3(-0.037, -0.11, -0.005); // tutulan nesnenin ekseni, bilek kemiğine göre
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

  // Eldeki nesneyi kavrar. yer: avucun ortası, elDonusu: elin dünyadaki dönüşü (+z başparmak yanı, -y parmaklar).
  // nesne avuca oturtulur ve hep elle birlikte gider; nesneDonusu: nesnenin ele göre dönüşü, tutma: nesnenin tutulan noktası.
  function kavra(yer, elDonusu, kivrim, nesne, nesneDonusu, tutma) {
    if (kemikleriBul()) {
      yumruk(true);
      const { onKol, el } = kemik;
      buk(bilek2.copy(AVUC).applyQuaternion(elDonusu).negate().add(yer), kivrim);
      // Bileğin burulmasının çoğunu ön kol alır
      donus.copy(elDonusu).multiply(el.getWorldQuaternion(dunya).invert());
      const pay = 2 * Math.atan2(donus.x * simdiki.x + donus.y * simdiki.y + donus.z * simdiki.z, donus.w);
      donus.setFromAxisAngle(simdiki, Math.atan2(Math.sin(pay), Math.cos(pay)) * 0.65);
      onKol.getWorldQuaternion(dunya).premultiply(donus);
      onKol.quaternion.copy(onKol.parent.getWorldQuaternion(ust).invert().multiply(dunya));
      onKol.updateWorldMatrix(false, true);
      el.quaternion.copy(onKol.getWorldQuaternion(ust).invert().multiply(elDonusu));
      el.updateWorldMatrix(false, true);
      nesne.position.copy(AVUC).applyMatrix4(el.matrixWorld);
    } else nesne.position.copy(yer);
    nesne.quaternion.copy(elDonusu).multiply(nesneDonusu);
    nesne.position.sub(yan.copy(tutma).multiply(nesne.scale).applyQuaternion(nesne.quaternion));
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

// oyuncu.glb'nin sol eline göre ölçüler (bilek kemiğine göre, metre): avuç -x'e bakar, parmaklar -y'ye uzanır.
function parmaklariKapat(THREE, ag, elKemigi) {
  const no = ag.skeleton.bones.indexOf(elKemigi), g = ag.geometry;
  const { position: yer, normal, skinIndex: kemikNo, skinWeight: agirlik } = g.attributes;
  const eleAit = (i) => { let t = 0; for (let k = 0; k < 4; k++) if (kemikNo.getComponent(i, k) === no) t += agirlik.getComponent(i, k); return t; };
  const yeniYer = yer.clone(), yeniNormal = normal.clone();
  const ele = ag.skeleton.boneInverses[no], geri = ele.clone().invert();
  const p = new THREE.Vector3(), n = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1);
  const gecis = THREE.MathUtils.smoothstep;
  let degisti = false;
  const don = (px, py, aci) => {
    const c = Math.cos(aci), s = Math.sin(aci), x = p.x - px, y = p.y - py;
    p.x = px + x * c - y * s;
    p.y = py + x * s + y * c;
    n.applyAxisAngle(z, aci);
  };
  for (let i = 0; i < yer.count; i++) {
    if (eleAit(i) < 0.5) continue;
    p.fromBufferAttribute(yer, i).applyMatrix4(ele);
    n.fromBufferAttribute(normal, i);
    const basparmak = p.x < -0.028 && p.y > (p.x < -0.04 ? -0.115 : -0.08) && p.z > 0;
    if (basparmak) don(-0.03, -0.045, 0.35 * gecis(-p.x, 0.028, 0.055));
    else if (p.y < -0.1) {
      const orta = gecis(-p.x, 0.035, 0.062);
      const kok = gecis(-p.y, 0.1, 0.125);
      don(-0.05, -0.145, -1.05 * orta); // orta boğum
      don(0.005, -0.1, -0.25 * kok); // parmağın kökü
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
