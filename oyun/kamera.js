// Omuz arkasından takip kamerası. Duvara gelince oyuncuya yaklaşır; hiçbir zaman duvarın içine ya da üstüne çıkmaz.
import * as THREE from 'three';
import { isin, zeminY, gecitUzakligi } from './dunya.js';
import { tavanY } from './ic-mekan.js';
import { gecitte, gecitTavani } from './ortulu-gecit.js';

const UZAKLIK = 3.1, OMUZ = 0.36, GOZ = 1.58;
const PAY = 0.22;         // duvarla kamera arası
const GIZLE = 0.8;        // kamera bu kadar yaklaşınca oyuncunun gövdesi görüşü kapatmasın
export const ILK_EGIM = 0.13;
const EN_YUKARI = -0.3;   // yukarı bakış
const EN_ASAGI = 0.3, EN_ASAGI_ACIK = 0.6; // kapalı yerde tavana değmesin

const eksen = new THREE.Vector3(), omuz = new THREE.Vector3(), ileri = new THREE.Vector3();
const a = new THREE.Vector3(), b = new THREE.Vector3();

export class TakipKamerasi {
  constructor(kamera, oyuncu) {
    Object.assign(this, { kamera, oyuncu });
    this.yon = 0;
    this.egim = ILK_EGIM;
    this.uzaklik = UZAKLIK;
    this.y = 0;
    this.alcal = 0; // oyuncu eğilince kamera da iner (m)
  }

  sifirla(yon) {
    this.yon = yon;
    this.egim = ILK_EGIM;
    this.y = this.oyuncu.position.y;
    this.uzaklik = 0.1; // ilk karede doğru uzaklığa oturur
    this.yerlestir(1);
  }

  cevir(dx, dy) {
    this.yon -= dx;
    this.egim += dy;
  }

  // bakis: kameranın baktığı nokta buraya yazılır (tanıtım çekimleri buradan geçiş yapar)
  yerlestir(dt, bakis = b) {
    const { kamera, oyuncu } = this;
    const p = oyuncu.position;
    const odada = p.x > 33 && p.x < 39 && p.z < -30;
    const acikta = p.x > 22 && p.x < 102 && !odada && !gecitte(p);
    this.egim = THREE.MathUtils.clamp(this.egim, EN_YUKARI, acikta ? EN_ASAGI_ACIK : EN_ASAGI);
    this.y += (p.y - this.y) * (1 - Math.exp(-10 * dt)); // basamakta zıplamasın

    const s = Math.sin(this.yon), c = Math.cos(this.yon), ce = Math.cos(this.egim);
    ileri.set(s * ce, -Math.sin(this.egim), c * ce);
    eksen.set(p.x, this.y + GOZ - this.alcal, p.z);
    // Sağ omuz; dar yerde ve kapı önünde ortaya çekilir ki kapıya nişan almak kolay olsun
    const pay = OMUZ * THREE.MathUtils.clamp((gecitUzakligi(p) - 0.7) / 1.6, 0.1, 1) + PAY;
    a.set(p.x - c * pay, eksen.y, p.z + s * pay);
    const yer = Math.max(0, isin(eksen, a, true) * pay - PAY);
    omuz.set(p.x - c * yer, eksen.y, p.z + s * yer);

    let bos = UZAKLIK + PAY;
    for (const [yan, dik] of KOSELER) {
      a.set(omuz.x - c * yan, omuz.y + dik, omuz.z + s * yan);
      b.copy(a).addScaledVector(ileri, -(UZAKLIK + PAY));
      bos = Math.min(bos, isin(a, b, true) * (UZAKLIK + PAY));
    }
    const hedef = Math.max(0.15, bos - PAY);
    // Duvara hemen çekilir, açılınca yavaş geri gider
    this.uzaklik += (hedef - this.uzaklik) * (1 - Math.exp(-(hedef < this.uzaklik ? 30 : 5) * dt));
    this.uzaklik = Math.min(this.uzaklik, hedef + 0.1);

    kamera.position.copy(omuz).addScaledVector(ileri, -this.uzaklik);
    const yerden = zeminY(kamera.position.x, kamera.position.z) + 0.25;
    const k = kamera.position;
    const tavan = k.x < 22 ? tavanY(k.x, k.z) - 0.25 : odada ? 2.6 : k.x > 30 && k.x < 42 ? gecitTavani(k) : k.x > 101 && k.x < 103 ? 2.45 : Infinity;
    k.y = Math.max(yerden, Math.min(tavan, k.y));
    bakis.copy(omuz).addScaledVector(ileri, 6);
    oyuncu.visible = this.uzaklik > GIZLE;
  }
}
const KOSELER = [[0, 0], [-0.17, 0], [0.17, 0], [0, 0.14], [0, -0.14]];
