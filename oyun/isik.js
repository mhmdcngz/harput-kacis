// Zindandan çıkınca takip edilen sıcak ışık: önden giden bir alev topu ve yol boyunca yerde ışık izleri.
import * as THREE from 'three';

const ARA = 2.2; // izler arası metre
const ONDE = 3.2; // ışık oyuncunun bu kadar önünde gider

function haleDokusu() {
  const tuval = document.createElement('canvas');
  tuval.width = tuval.height = 64;
  const c = tuval.getContext('2d');
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,214,140,1)');
  g.addColorStop(0.35, 'rgba(255,150,50,.45)');
  g.addColorStop(1, 'rgba(255,110,20,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(tuval);
}

export class IsikYolu {
  constructor(sahne) {
    const doku = haleDokusu();
    this.grup = new THREE.Group();
    this.izMal = new THREE.MeshBasicMaterial({ map: doku, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    this.izler = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2), this.izMal, 40);
    this.izler.frustumCulled = false;
    this.top = new THREE.Sprite(new THREE.SpriteMaterial({ map: doku, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.cekirdek = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), new THREE.MeshBasicMaterial({ color: 0xffe2a0, fog: false }));
    this.isik = new THREE.PointLight(0xffa04a, 0, 12, 1.4); // sönükken de sahnede kalır, gölgelendiriciler yeniden derlenmesin
    sahne.add(this.isik);
    this.grup.add(this.izler, this.top, this.cekirdek);
    sahne.add(this.grup);
    this.zaman = 0;
    this.kapat();
  }

  // yol: [[x, z], ...]
  ac(yol, zeminY) {
    if (this.yol === yol) return;
    this.yol = yol;
    this.zeminY = zeminY;
    this.boylar = [0];
    for (let i = 1; i < yol.length; i++) this.boylar.push(this.boylar[i - 1] + Math.hypot(yol[i][0] - yol[i - 1][0], yol[i][1] - yol[i - 1][1]));
    this.boy = this.boylar.at(-1);
    this.gidilen = 0;
    const m = new THREE.Matrix4();
    const adet = Math.min(40, Math.floor(this.boy / ARA) + 1);
    for (let i = 0; i < adet; i++) {
      const [x, z] = this.nokta(i * ARA);
      this.izler.setMatrixAt(i, m.makeTranslation(x, zeminY(x, z) + 0.06, z));
    }
    this.izler.count = adet;
    this.izler.instanceMatrix.needsUpdate = true;
    const [x, z] = yol[0];
    this.top.position.set(x, 1.5, z);
    this.grup.visible = true;
  }

  kapat() {
    this.yol = null;
    this.grup.visible = false;
    this.isik.intensity = 0;
  }

  nokta(s) {
    s = Math.max(0, Math.min(this.boy, s));
    let i = 1;
    while (i < this.yol.length - 1 && this.boylar[i] < s) i++;
    const [ax, az] = this.yol[i - 1], [bx, bz] = this.yol[i];
    const t = (s - this.boylar[i - 1]) / (this.boylar[i] - this.boylar[i - 1]);
    return [ax + (bx - ax) * t, az + (bz - az) * t];
  }

  // Oyuncunun yol üzerindeki en yakın yeri
  ilerleme({ x, z }) {
    let en = Infinity, yer = 0;
    for (let i = 1; i < this.yol.length; i++) {
      const [ax, az] = this.yol[i - 1], [bx, bz] = this.yol[i];
      const l = this.boylar[i] - this.boylar[i - 1];
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (l * l)));
      const u = Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t);
      if (u < en) { en = u; yer = this.boylar[i - 1] + l * t; }
    }
    return yer;
  }

  // sonuk: mini oyunun yakın çekiminde ışık sahneyi patlatmasın
  guncelle(dt, oyuncu, sonuk = false) {
    if (!this.yol) return;
    this.grup.visible = !sonuk;
    if (sonuk) { this.isik.intensity = 0; return; }
    this.zaman += dt;
    this.gidilen += (this.ilerleme(oyuncu) + ONDE - this.gidilen) * Math.min(1, 2.5 * dt);
    const [x, z] = this.nokta(this.gidilen);
    const titre = 1 + 0.08 * Math.sin(this.zaman * 11) + 0.05 * Math.sin(this.zaman * 23);
    this.top.position.set(x, this.zeminY(x, z) + 1.5 + 0.12 * Math.sin(this.zaman * 2.2), z);
    this.top.scale.setScalar(2.4 * titre);
    this.cekirdek.position.copy(this.top.position);
    this.isik.position.copy(this.top.position);
    this.isik.intensity = 26 * titre;
    this.izMal.opacity = 0.5 + 0.12 * Math.sin(this.zaman * 3);
  }
}
