import * as THREE from 'three';
import { nesne } from './varliklar.js';
import { isin, zeminY } from './dunya.js';

const ISIN_SAYISI = 60;
const GOZ = 1.3;
const YAKALANMA = 0.6; // kırmızı alanda bu kadar (sn) kalan yakalanır; önce kaçma şansı var
const HALKA = 7; // koni iç halkalara bölünür ki basamakların içine batmasın

// Sabit yolda yürür. Görüş konisi yerde görünür ve duvarlarda kesilir.
export class Nobetci {
  constructor(sahne, { yol, hiz, dongu, menzil = 7, yariAci = Math.PI / 6 }) {
    Object.assign(this, { yol, hiz, dongu, menzil, yariAci, tamMenzil: menzil });
    this.govde = nesne('nobetci', [0.6, 1.8, 0.6], 0xc0392b);
    this.koni = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.MeshBasicMaterial({ color: 0xff4422, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.noktalar = new Float32Array((ISIN_SAYISI + 2) * 3); // tepe ve dış kenar; yakalama bunu kullanır
    this.koseler = new Float32Array((ISIN_SAYISI + 1) * (HALKA + 1) * 3);
    this.koni.geometry.setAttribute('position', new THREE.BufferAttribute(this.koseler, 3));
    const sira = [];
    const s = HALKA + 1;
    for (let i = 0; i < ISIN_SAYISI; i++) for (let j = 0; j < HALKA; j++) {
      const a = i * s + j;
      if (j) sira.push(a, a + 1, a + s);
      sira.push(a + 1, a + s + 1, a + s);
    }
    this.koni.geometry.setIndex(sira);
    this.koni.frustumCulled = false;
    sahne.add(this.govde, this.koni);
    this.sifirla();
  }

  // Eğilen oyuncu daha yakından görülür; yerdeki kırmızı alan da o kadar kısalır. oran: 0..1
  menziliAyarla(oran) { this.menzil = this.tamMenzil * oran; }

  sifirla(etkin = true) {
    this.hedef = 1;
    this.konum = new THREE.Vector3(this.yol[0][0], 0, this.yol[0][1]);
    this.aci = Math.atan2(this.yol[1][0] - this.yol[0][0], this.yol[1][1] - this.yol[0][1]);
    this.gorme = this.eskiGorme = 0;
    this.bitti = false;
    this.etkinlestir(etkin);
  }

  etkinlestir(etkin) {
    this.etkin = etkin;
    this.govde.visible = this.koni.visible = etkin;
    if (etkin) this.ciz();
  }

  // koniCiz: uzaktaki nöbetçinin konisi boşuna hesaplanmasın
  ilerle(dt, koniCiz = true) {
    if (!this.etkin || this.bitti) return;
    const [hx, hz] = this.yol[this.hedef];
    const dx = hx - this.konum.x, dz = hz - this.konum.z;
    const uzaklik = Math.hypot(dx, dz);
    const adim = this.hiz * dt;
    if (uzaklik <= adim) {
      this.konum.set(hx, 0, hz);
      if (this.hedef + 1 < this.yol.length) this.hedef++;
      else if (this.dongu) this.hedef = 0;
      else this.bitti = true;
    } else {
      this.konum.x += (dx / uzaklik) * adim;
      this.konum.z += (dz / uzaklik) * adim;
      const fark = Math.atan2(Math.sin(Math.atan2(dx, dz) - this.aci), Math.cos(Math.atan2(dx, dz) - this.aci));
      this.aci += Math.sign(fark) * Math.min(Math.abs(fark), 4 * dt);
    }
    this.ciz(koniCiz);
  }

  ciz(koniCiz = true) {
    this.govde.position.set(this.konum.x, zeminY(this.konum.x, this.konum.z), this.konum.z);
    this.govde.rotation.y = this.aci;
    this.koni.visible = koniCiz;
    if (!koniCiz) return;
    const goz = { x: this.konum.x, y: GOZ, z: this.konum.z };
    this.noktalar.set([goz.x, zeminY(goz.x, goz.z) + 0.04, goz.z], 0);
    for (let i = 0; i <= ISIN_SAYISI; i++) {
      const a = this.aci - this.yariAci + (2 * this.yariAci * i) / ISIN_SAYISI;
      const uc = { x: goz.x + Math.sin(a) * this.menzil, y: GOZ, z: goz.z + Math.cos(a) * this.menzil };
      const t = isin(goz, uc);
      const x = goz.x + (uc.x - goz.x) * t, z = goz.z + (uc.z - goz.z) * t;
      this.noktalar.set([x, 0, z], (i + 1) * 3);
      for (let j = 0; j <= HALKA; j++) {
        const o = j / HALKA, kx = goz.x + (x - goz.x) * o, kz = goz.z + (z - goz.z) * o;
        const n = (i * (HALKA + 1) + j) * 3;
        this.koseler[n] = kx;
        this.koseler[n + 1] = zeminY(kx, kz) + 0.06;
        this.koseler[n + 2] = kz;
      }
    }
    this.koni.geometry.attributes.position.needsUpdate = true;
  }

  // Yalnız ekranda çizilen kırmızı alan sayılır.
  konide({ x, z }) {
    const n = this.noktalar;
    const gx = n[0], gz = n[2];
    const fark = Math.atan2(x - gx, z - gz) - this.aci;
    const i = Math.floor(((Math.atan2(Math.sin(fark), Math.cos(fark)) + this.yariAci) / (2 * this.yariAci)) * ISIN_SAYISI);
    if (i < 0 || i >= ISIN_SAYISI) return false;
    const a = (i + 1) * 3, b = a + 3;
    const yan = (px, pz) => (n[b] - n[a]) * (pz - n[a + 2]) - (n[b + 2] - n[a + 2]) * (px - n[a]);
    return yan(x, z) * yan(gx, gz) >= 0;
  }

  // Oyuncuyu bir an görüp kaybettiyse true: "Kim var orada?" En çok 8 saniyede bir.
  suphelendi() {
    const kaybetti = this.eskiGorme > 0 && !this.gorme;
    this.eskiGorme = this.gorme;
    if (!kaybetti || performance.now() < (this.susma ?? 0)) return false;
    this.susma = performance.now() + 8000;
    return true;
  }

  // Oyuncu YAKALANMA süresince koninin içinde kalırsa ya da nöbetçiye değerse yakalanır.
  // boy: oyuncunun görülen yüksekliği; eğilince alçak eşyanın arkasında görünmez.
  yakaladiMi(oyuncu, dt, boy = GOZ) {
    if (!this.etkin || this.bitti) return false;
    const dx = oyuncu.x - this.konum.x, dz = oyuncu.z - this.konum.z;
    const uzaklik = Math.hypot(dx, dz);
    if (uzaklik > this.menzil) { this.gorme = 0; return false; }
    const goz = { x: this.konum.x, y: GOZ, z: this.konum.z };
    const acikGorus = isin(goz, { x: oyuncu.x, y: boy, z: oyuncu.z }) === 1;
    if (uzaklik < 0.8 && acikGorus) return true;
    this.gorme = acikGorus && this.konide(oyuncu) ? this.gorme + dt : 0;
    return this.gorme > YAKALANMA;
  }
}
