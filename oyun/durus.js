// Eğilme ve zıplama duruşu. Modelde böyle bir hareket yok; yürüme klibinin üstüne kemikler bükülür.
import * as THREE from 'three';

const EKSEN = new THREE.Vector3(1, 0, 0);
const DIZ = 1.05, SIRT = 0.5; // tam eğilince (radyan)
const BACAK = 0.8;            // kalçadan ayağa (m)

const sag = new THREE.Vector3(), donus = new THREE.Quaternion(), ust = new THREE.Quaternion();

export class Durus {
  constructor(govde) {
    this.govde = govde;
    this.eski = [];
  }

  // Kemikleri klipteki hâline döndürür. Klip ilerlemeden ve mini oyun başlamadan çağrılır.
  geriAl() {
    for (const [n, konum, yon] of this.eski) { n.position.copy(konum); n.quaternion.copy(yon); }
    this.eski.length = 0;
  }

  // egilme ve havada: 0..1
  uygula(egilme, havada = 0) {
    if (egilme < 0.01 && havada < 0.01) return;
    const { govde } = this;
    const model = govde.children.find((n) => n.getObjectByName('kalca'));
    if (!model) return; // model daha inmedi
    this.sakla(model);
    model.position.y -= BACAK * (1 - Math.cos(DIZ * egilme));
    sag.copy(EKSEN).applyQuaternion(govde.quaternion);
    const diz = DIZ * egilme + 0.55 * havada * (1 - egilme);
    this.don(model, 'bel', SIRT * egilme);
    this.don(model, 'boyun', -SIRT * 0.7 * egilme);
    for (const yan of ['Sol', 'Sag']) {
      this.don(model, `bacak${yan}`, -diz);
      this.don(model, `baldir${yan}`, 2 * diz);
      this.don(model, `ayak${yan}`, -diz);
    }
  }

  sakla(n) { this.eski.push([n, n.position.clone(), n.quaternion.clone()]); }

  // Kemiği karakterin sağ ekseni çevresinde döndürür. + : üst taraf öne, alt taraf arkaya
  don(model, ad, aci) {
    const kemik = model.getObjectByName(ad);
    if (!kemik) return;
    this.sakla(kemik);
    kemik.parent.getWorldQuaternion(ust);
    donus.setFromAxisAngle(sag, aci);
    kemik.quaternion.premultiply(ust).premultiply(donus).premultiply(ust.invert());
  }
}
