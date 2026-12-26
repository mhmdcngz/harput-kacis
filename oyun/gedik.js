// "Kaç" yolunun sonu: mancınık taşı sur duvarını yıkar, açılan gedikten çıkılır.
import * as THREE from 'three';
import { engeller } from './dunya.js';
import { tasMalzemesi, RENK, boya, dunyaUV } from './doku.js';

export const GEDIK = { x0: 99.2, x1: 101.4, z: -7.5 };
const ORTA = (GEDIK.x0 + GEDIK.x1) / 2;
const UCUS = 1.5;

export class Gedik {
  constructor(sahne) {
    const kutu = (x0, x1, y0, y1, z0, z1, renk) => {
      const ag = new THREE.Mesh(dunyaUV(boya(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), renk)), tasMalzemesi);
      sahne.add(ag);
      return ag;
    };
    // Yıkılacak sağlam parça ve yolun sonunu kapatan duvar
    this.duvar = kutu(GEDIK.x0, GEDIK.x1, 0, 1.1, -7.65, -7.35, RENK.sur);
    this.duvarEngeli = { x0: GEDIK.x0, x1: GEDIK.x1, z0: -7.65, z1: -7.35, h: 1.1 };
    this.kapak = kutu(101.9, 102.1, 0, 3, -9.6, -7.4, RENK.sur);
    this.dam = kutu(101.9, 120.2, 2.95, 5.6, -18.2, -4.8, RENK.sur); // içerisi yukarıdan görünmesin
    this.kapakEngeli = { x0: 101.85, x1: 102.15, z0: -9.6, z1: -7.4, h: 3 };
    engeller.push(this.duvarEngeli, this.kapakEngeli);

    this.isaret = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.35, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, depthWrite: false }));
    this.isaret.position.set(ORTA, 0.06, -8.3);
    this.tas = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0), new THREE.MeshLambertMaterial({ color: 0x9a9284, flatShading: true }));
    this.toz = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xc9b594, transparent: true, depthWrite: false }));
    this.toz.position.set(ORTA, 0.6, -7.4);
    sahne.add(this.isaret, this.tas, this.toz);

    // Saçılan taşlar yıkımdan sonra moloz olarak kalır: ortası geçişe açık, dışarıya doğru iner
    const geo = dunyaUV(boya(new THREE.BoxGeometry(1, 0.6, 0.7), RENK.surKoyu));
    this.moloz = Array.from({ length: 26 }, (_, i) => {
      const ag = new THREE.Mesh(geo, tasMalzemesi);
      const disari = i >= 8;
      const yan = i % 2 ? 1 : -1;
      const ara = ((i * 37) % 100) / 100;
      const son = disari
        ? new THREE.Vector3(ORTA + yan * (0.2 + 1.9 * ara), 0, -7 + ((i - 8) / 18) * 6.5)
        : new THREE.Vector3(ORTA + yan * (1.05 + 0.5 * ara), 0.12 + 0.35 * ((i * 53) % 10) / 10, -7.5 + (ara - 0.5) * 0.9);
      if (disari) son.y = disariY(son.z) - 0.12;
      ag.scale.setScalar(disari ? 0.8 + ara * 0.9 : 0.45 + ara * 0.35);
      ag.userData = { son, bas: new THREE.Vector3(ORTA + yan * ara * 0.9, 0.3 + ara * 0.7, -7.5), don: new THREE.Vector3(ara * 5, i * 1.7, ara * 9) };
      sahne.add(ag);
      return ag;
    });
    this.sifirla(false);
  }

  // kacis: "Kaç" seçildi; yolun sonu kapalı kalır
  sifirla(kacis) {
    this.basladi = false;
    this.acik = false;
    this.t = 0;
    this.duvar.visible = true;
    this.duvarEngeli.acik = false;
    this.sonuKapat(kacis);
    this.isaret.visible = this.tas.visible = this.toz.visible = false;
    this.moloz.forEach((m) => { m.visible = false; });
  }

  sonuKapat(kapali) {
    this.kapak.visible = this.dam.visible = kapali;
    this.kapakEngeli.acik = !kapali;
  }

  baslat() {
    this.basladi = true;
    this.t = 0;
    this.isaret.visible = this.tas.visible = true;
  }

  // Duvar yıkıldığı adımda true döner.
  ilerle(dt) {
    if (!this.basladi) return false;
    this.t += dt;
    const u = 1 - this.t / UCUS;
    if (u > 0) {
      this.isaret.scale.setScalar(1 + u);
      this.tas.position.set(ORTA + 6 * u, 0.7 + 26 * u * (2 - u), -7.5 + 34 * u);
      this.tas.rotation.set(u * 8, u * 5, 0);
      return false;
    }
    const yikildi = !this.acik;
    if (yikildi) {
      this.acik = true;
      this.duvar.visible = this.tas.visible = this.isaret.visible = false;
      this.duvarEngeli.acik = true;
      this.toz.visible = true;
      this.moloz.forEach((m) => { m.visible = true; });
    }
    const s = Math.min(1, (this.t - UCUS) / 0.9);
    if (s < 1 || yikildi || !this.oturdu) {
      for (const m of this.moloz) {
        const { son, bas, don } = m.userData;
        m.position.lerpVectors(bas, son, s);
        m.position.y += 2.2 * s * (1 - s) * 2;
        m.rotation.set(don.x * s, don.y * s, don.z * s);
      }
      this.oturdu = s >= 1;
    }
    const d = (this.t - UCUS) / 1.8;
    this.toz.visible = d < 1;
    this.toz.scale.setScalar(1 + 2.4 * Math.sqrt(Math.min(1, d)));
    this.toz.material.opacity = 0.6 * Math.max(0, 1 - d);
    return yikildi;
  }
}

// Gediğin dışındaki moloz yokuşu
export function disariY(z) {
  return z < -7.3 ? 0 : -0.55 * Math.min(1, (z + 7.3) / 0.8) - 0.4 * Math.max(0, z + 6.6);
}
