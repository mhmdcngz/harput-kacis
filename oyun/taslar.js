import * as THREE from 'three';

const UYARI = 1.8;
const UCUS = 1.1;
const TOZ = 0.4;
const CAP = 1.3;

// Mancınık taşları: önce yerde işaret belirir, sonra güneyden yay çizerek taş düşer.
export class Taslar {
  constructor(sahne, { alanlar, uygunMu }) {
    Object.assign(this, { alanlar, uygunMu });
    this.carpinca = null;

    const diskGeo = new THREE.CircleGeometry(CAP, 32).rotateX(-Math.PI / 2);
    const halkaGeo = new THREE.RingGeometry(CAP * 0.88, CAP, 40).rotateX(-Math.PI / 2);
    const tasGeo = new THREE.IcosahedronGeometry(0.45, 0);
    const tasMal = new THREE.MeshLambertMaterial({ color: 0x8a8a86, flatShading: true });
    const duz = (color) => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false });

    this.havuz = [0, 1].map(() => {
      const disk = new THREE.Mesh(diskGeo, duz(0x140c06));
      disk.material.opacity = 0.45;
      const halka = new THREE.Mesh(halkaGeo, duz(0xff7a1a));
      const tas = new THREE.Mesh(tasGeo, tasMal);
      const toz = new THREE.Mesh(diskGeo, duz(0xb8a58a));
      sahne.add(disk, halka, tas, toz);
      return { disk, halka, tas, toz, x: 0, z: 0, kalan: 0, etkin: false };
    });
    this.sifirla();
  }

  sifirla() {
    for (const t of this.havuz) this.kapat(t);
    this.bekle = 2.5 + Math.random() * 1.5;
  }

  kapat(t) {
    t.etkin = false;
    t.disk.visible = t.halka.visible = t.tas.visible = t.toz.visible = false;
  }

  icinde(x, z) {
    return this.alanlar.some((a) => x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1);
  }

  uygun(x, z) {
    return this.icinde(x, z) && this.uygunMu(x, z);
  }

  firlat(konum) {
    const t = this.havuz.find((s) => !s.etkin);
    if (!t) return false;
    let x = konum.x, z = konum.z;
    if (Math.random() >= 0.4 || !this.uygun(x, z)) {
      let bulundu = false;
      for (let i = 0; i < 12 && !bulundu; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 2 + Math.random() * 4;
        x = konum.x + Math.sin(a) * r;
        z = konum.z + Math.cos(a) * r;
        bulundu = this.uygun(x, z);
      }
      if (!bulundu) return false;
    }
    Object.assign(t, { x, z, kalan: UYARI, etkin: true });
    t.disk.position.set(x, 0.04, z);
    t.halka.position.set(x, 0.05, z);
    t.disk.visible = t.halka.visible = true;
    this.ciz(t);
    return true;
  }

  // Oyuncuya bu adımda taş çarparsa true döner.
  ilerle(dt, konum) {
    let vurdu = false;
    for (const t of this.havuz) {
      if (!t.etkin) continue;
      const once = t.kalan;
      t.kalan -= dt;
      if (once > 0 && t.kalan <= 0) {
        if (Math.hypot(konum.x - t.x, konum.z - t.z) < CAP) vurdu = true;
        this.carpinca?.();
      }
      if (t.kalan <= -TOZ) this.kapat(t);
      else this.ciz(t);
    }
    // Sayaç yalnızca oyuncu bir alanın içindeyken işler.
    if (this.icinde(konum.x, konum.z)) {
      this.bekle -= dt;
      if (this.bekle <= 0 && this.havuz.some((t) => !t.etkin)) {
        this.firlat(konum);
        this.bekle = 3 + Math.random() * 1.5;
      }
    }
    return vurdu;
  }

  ciz(t) {
    const { disk, halka, tas, toz, kalan } = t;
    if (kalan > 0) {
      const oran = kalan / UYARI;
      halka.scale.setScalar(1 + oran);
      halka.material.opacity = 0.65 + 0.35 * Math.sin((UYARI - kalan) * 14);
      tas.visible = kalan <= UCUS;
      // u: 1 → yayın başı, 0 → yere değme.
      const u = Math.min(1, kalan / UCUS);
      tas.position.set(t.x, 0.45 + 26 * u * (2 - u), t.z + 22 * u);
      tas.rotation.set(u * 7, u * 4, 0);
    } else {
      const s = Math.min(1, -kalan / TOZ);
      disk.visible = halka.visible = tas.visible = false;
      toz.visible = true;
      toz.position.set(t.x, 0.06, t.z);
      toz.scale.setScalar(0.5 + s);
      toz.material.opacity = 0.7 * (1 - s);
    }
  }
}
