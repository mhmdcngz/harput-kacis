// Karakter modellerinin (modeller/*.glb) kendi kolunu bir noktaya uzatır.
// Animasyon her karede kemikleri yeniden kurar; bu yüzden uzan() da her karede çağrılır.
// Model yoksa (kutu karakter) hiçbir şey yapmaz.

// taraf: 'Sol' ya da 'Sag' (karakterin kendi solu, sağı)
export function kolTut(THREE, karakter, taraf) {
  const V = () => new THREE.Vector3();
  const omuz = V(), dirsek = V(), bilek = V(), istenen = V(), yon = V(), yan = V(), simdiki = V();
  const donus = new THREE.Quaternion(), dunya = new THREE.Quaternion(), ust = new THREE.Quaternion();
  let kemik = null;

  // Kemiği, "simdi" yönü "hedef" yönüne gelecek biçimde döndürür.
  function cevir(k, simdi, hedef) {
    donus.setFromUnitVectors(simdi.normalize(), hedef.normalize());
    k.getWorldQuaternion(dunya).premultiply(donus);
    k.parent.getWorldQuaternion(ust).invert();
    k.quaternion.copy(ust.multiply(dunya));
    k.updateWorldMatrix(false, true);
  }

  // hedef: bileğin gideceği yer. parmak: elin baktığı yön. kivrim: dirseğin kaçtığı yön.
  return function uzan(hedef, parmak, kivrim) {
    if (!kemik) {
      const [kol, onKol, el] = ['kol', 'onKol', 'el'].map((ad) => karakter.getObjectByName(ad + taraf));
      if (!kol || !onKol || !el) return;
      kemik = { kol, onKol, el, ilkEl: el.quaternion.clone() };
    }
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
    cevir(el, simdiki.copy(bilek).sub(dirsek), istenen.copy(parmak)); // el ön kolun devamı sayılır
  };
}
