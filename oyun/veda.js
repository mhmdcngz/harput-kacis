// Fedakârlık sonunun sabit çekimleri. Oyuncu kamerasından bağımsızdır; yerler geçit kapısına göre verilir.
import * as THREE from 'three';
import { zeminY } from './dunya.js';
import { KONUSMA } from './metinler.js';

const KAPI = { x: 117, z: -11 };
const Y = zeminY(KAPI.x, KAPI.z);
// kamera, bakılan yer, 16:9'daki dikey görüş açısı
const CEKIM = {
  omuz: { yer: [114.35, 1.85, -10.15], bak: [118.2, 1.32, -11.25], aci: 34 },
  yuz: { yer: [117.3, 1.62, -11.3], bak: [115.7, 1.56, -11.0], aci: 32 },
  aralik: { yer: [115.2, 1.55, -10.7], bak: [118.3, 1.3, -11.75], aci: 32 },
  genis: { yer: [116.6, 2.1, -12.4], bak: [108, 0.55, -11.1], aci: 46 },
};
const AN = { soz: 2.4, yuz: 5.2, kapanis: 8.4, genis: 10.8, karart: 13.6, son: 14.5 };

export class Veda {
  // d: { oyuncu, kardes, gardiyanlar, kapi (THREE.Group), isik (PointLight), kamera, gotur, konus, karart, kapiSesi }
  constructor(d) {
    Object.assign(this, d);
    this.t = 0;
    this.yapilan = new Set();
    this.bak = new THREE.Vector3();
    this.koy(this.oyuncu, 115.7, -11, Math.PI / 2);
    this.koy(this.kardes, 116.3, -11.25, Math.PI / 2);
    this.oyuncu.visible = this.kardes.visible = true;
    this.gardiyanlar.forEach((g) => { g.visible = false; });
    this.isik.position.set(117.5, Y + 2, -10.9);
  }

  koy(n, x, z, yon) {
    n.position.set(x, zeminY(x, z), z);
    n.rotation.set(0, yon, 0);
  }

  birKez(an, ad, yap) {
    if (this.t < an || this.yapilan.has(ad)) return;
    this.yapilan.add(ad);
    yap();
  }

  // Bitince true döner.
  ilerle(dt) {
    this.t += dt;
    const { t, oyuncu, kardes } = this;
    const yumusak = (a, b) => THREE.MathUtils.smoothstep(t, a, b);
    // Kanat geçidin içine doğru açılır ki kadrajı kapatmasın: 0 açık, PI/2 kapalı
    this.kapi.rotation.y = t < AN.kapanis ? Math.PI / 2 * (1 - yumusak(0, 0.7)) : Math.PI / 2 * yumusak(AN.kapanis + 0.3, AN.genis - 0.2);
    this.isik.intensity = 9 * yumusak(0, 0.8) * (t < AN.genis ? 1 : 0.55);

    if (t > 0.5 && t < AN.soz) this.gotur(kardes, 118.35, -11.3, 1.6, dt);
    this.birKez(AN.soz - 0.35, 'don', () => { kardes.rotation.y = -Math.PI / 2; });
    this.birKez(AN.soz, 'soz', () => this.konus(KONUSMA.veda));
    this.birKez(AN.yuz, 'yuz', () => { kardes.visible = false; }); // kameranın olduğu yerde duruyor
    this.birKez(AN.kapanis, 'kapanis', () => {
      kardes.visible = true;
      this.koy(kardes, 118.3, -11.88, -Math.PI / 2 + 0.3); // kapanan aralığın hizası
      oyuncu.visible = false;
      this.isik.position.set(118.6, Y + 2.3, -10.7);
    });
    this.birKez(AN.genis - 0.5, 'ses', () => this.kapiSesi());
    this.birKez(AN.genis, 'genis', () => {
      kardes.visible = false;
      oyuncu.visible = true;
      this.koy(oyuncu, 114.7, -11.2, -Math.PI / 2);
      this.isik.position.set(114.6, Y + 2.6, -11.8);
      this.gardiyanlar.forEach((g, i) => { g.visible = true; this.koy(g, 103.6 - i * 1.1, -10.5 - i * 1.3, Math.PI / 2); });
    });
    if (t > AN.genis) this.gardiyanlar.forEach((g, i) => this.gotur(g, 111.4 - i * 3.6, -10.5 - i * 1.3, 2.2, dt));
    this.birKez(AN.karart, 'karart', () => this.karart(''));
    return t >= AN.son;
  }

  kameraKur() {
    const { t, kamera } = this;
    const c = t < AN.yuz ? CEKIM.omuz : t < AN.kapanis ? CEKIM.yuz : t < AN.genis ? CEKIM.aralik : CEKIM.genis;
    kamera.position.set(c.yer[0], Y + c.yer[1], c.yer[2]);
    kamera.lookAt(this.bak.set(c.bak[0], Y + c.bak[1], c.bak[2]));
    // Dar pencerede yatay görüş korunur, yüzler kadrajdan çıkmaz
    const yari = Math.tan(THREE.MathUtils.degToRad(c.aci / 2)) * Math.max(1, (16 / 9) / kamera.aspect);
    kamera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(yari));
    kamera.updateProjectionMatrix();
  }
}
