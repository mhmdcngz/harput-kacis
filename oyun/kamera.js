// Omuz arkasından takip kamerası. Duvara gelince oyuncuya yaklaşır; hiçbir zaman duvarın içine ya da üstüne çıkmaz.
import * as THREE from 'three';
import { isin, zeminY, gecitUzakligi, engeller, kameraEngelleri, tavanlar } from './dunya.js';
import { zindanTavani } from './ic-mekan.js';

const UZAKLIK = 3.1, OMUZ = 0.36, GOZ = 1.58;
const PAY = 0.25;         // duvarla kamera arası
const GIZLE = 0.7, GOSTER = 1; // oyuncunun gövdesi bu iki uzaklık arasında yavaşça saydamlaşır
export const ILK_EGIM = 0.13;
const EN_YUKARI = -0.3;   // yukarı bakış
const EN_ASAGI = 0.3, EN_ASAGI_ACIK = 0.6; // kapalı yerde tavana değmesin

// Kamera yalnız arkasına değil çevresindeki yönlere de bakar: duvar kenarı daha gelmeden yaklaşmaya başlar.
// Yönler dünyaya sabit bir ızgaradadır, böylece fare dönerken uzaklık basamaksız değişir.
const ARA = 0.08;         // ızgara aralığı (radyan)
const YUMUSAK = 3.2;      // uzaklık 1 radyanlık dönüşte en çok bu kadar değişir (m)
const OMUZ_YUMUSAK = 0.8; // omuz payı için aynısı
const N = Math.floor(UZAKLIK / YUMUSAK / ARA) + 1, M = Math.ceil(OMUZ / OMUZ_YUMUSAK / ARA);
const YONLER = [];        // [yatay adım, dikey adım], yakından uzağa
for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) if (Math.hypot(i, j) <= N) YONLER.push([i, j]);
YONLER.sort((p, q) => Math.hypot(...p) - Math.hypot(...q));
const KOSELER = [[0, 0], [-0.2, 0], [0.2, 0], [0, 0.14], [0, -0.14]]; // kameranın kapladığı yer: yana, yukarı (m)

const eksen = new THREE.Vector3(), omuz = new THREE.Vector3(), ileri = new THREE.Vector3();
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();

export class TakipKamerasi {
  constructor(kamera, oyuncu) {
    Object.assign(this, { kamera, oyuncu });
    this.yon = this.sonYon = 0;
    this.egim = this.sonEgim = ILK_EGIM;
    this.enAsagi = EN_ASAGI;
    this.uzaklik = UZAKLIK;
    this.y = 0;
    this.alcal = 0; // oyuncu eğilince kamera da iner (m)
    this.yakin = []; // kameranın çarpabileceği kutular
    this.yerler = []; // ızgaradaki yönlerde omuz payı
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
  yerlestir(dt, bakis = c) {
    const { kamera, oyuncu } = this;
    const p = oyuncu.position;
    const kapali = p.x < 22 || p.x > 102 || tavanlar.some((t) => t.oda && kutuyaUzaklik(t, p) === 0);
    this.enAsagi += ((kapali ? EN_ASAGI : EN_ASAGI_ACIK) - this.enAsagi) * (1 - Math.exp(-5 * dt));
    this.egim = THREE.MathUtils.clamp(this.egim, EN_YUKARI, this.enAsagi);
    this.y += (p.y - this.y) * (1 - Math.exp(-10 * dt)); // basamakta zıplamasın
    eksen.set(p.x, this.y + GOZ - this.alcal, p.z);

    const erim = UZAKLIK + OMUZ + 2 * PAY;
    this.yakin = engeller.filter((e) => !e.acik && (!e.saydam || e.kameraH) && kutuyaUzaklik(e, p) < erim);
    // Açık kapı kanadının içinden yürünebilir; o sırada kamerayı tutmasın
    for (const e of kameraEngelleri) if (!e.acik && kutuyaUzaklik(e, p) < erim && kutuyaUzaklik(e, p) > PAY) this.yakin.push(e);

    // Sağ omuz; dar yerde ve kapı önünde ortaya çekilir ki kapıya nişan almak kolay olsun
    const pay = OMUZ * THREE.MathUtils.clamp((gecitUzakligi(p) - 0.7) / 1.6, 0.1, 1);
    const orta = Math.round(this.yon / ARA), ortaEgim = Math.round(this.egim / ARA);
    for (let i = -N - M; i <= N + M; i++) this.yerler[i + N + M] = this.omuzPayi((orta + i) * ARA, pay);
    const yumusakYer = (yon) => {
      let yer = pay;
      const k = Math.round(yon / ARA) - orta;
      for (let i = Math.max(-N - M, k - M); i <= Math.min(N + M, k + M); i++) {
        yer = Math.min(yer, this.yerler[i + N + M] + OMUZ_YUMUSAK * Math.abs((orta + i) * ARA - yon));
      }
      return yer;
    };

    let hedef = UZAKLIK;
    for (const [i, j] of YONLER) {
      const yon = (orta + i) * ARA, egim = (ortaEgim + j) * ARA;
      const ek = YUMUSAK * Math.hypot(yon - this.yon, egim - this.egim);
      if (ek < hedef) hedef = Math.min(hedef, ek + this.bosluk(yon, egim, yumusakYer(yon), 1.5));
      else if (YUMUSAK * ARA * (Math.hypot(i, j) - 1) > hedef) break;
    }
    const enCok = this.bosluk(this.yon, this.egim, Math.min(yumusakYer(this.yon), this.omuzPayi(this.yon, pay))); // omuz ve ileri burada kurulur
    hedef = Math.min(hedef, enCok);
    // Dönerken hedef zaten yumuşak iner, hemen uyulur; yürürken yaklaşma hızı da sınırlıdır. Açılınca yavaş geri gider.
    const yaklasma = 10 * dt + YUMUSAK * Math.hypot(this.yon - this.sonYon, this.egim - this.sonEgim);
    this.sonYon = this.yon;
    this.sonEgim = this.egim;
    const fark = hedef - this.uzaklik;
    this.uzaklik += fark < 0 ? Math.max(fark, -yaklasma) : Math.min(fark * (1 - Math.exp(-6 * dt)), dt < 1 ? 5 * dt : Infinity);
    this.uzaklik = Math.min(this.uzaklik, enCok); // duvarın içine hiç girmesin

    const k = kamera.position.copy(omuz).addScaledVector(ileri, -this.uzaklik);
    k.y = Math.max(zeminY(k.x, k.z) + 0.25, Math.min(tavan(k), k.y));
    bakis.copy(omuz).addScaledVector(ileri, 6);
    this.govdeyiAyarla(THREE.MathUtils.smoothstep(this.uzaklik, GIZLE, GOSTER));
  }

  // Verilen yöne bakarken sağda omuz için kalan yer (m)
  omuzPayi(yon, pay) {
    a.set(eksen.x - Math.cos(yon) * (pay + PAY), eksen.y, eksen.z + Math.sin(yon) * (pay + PAY));
    return Math.max(0, isin(eksen, a, true, this.yakin) * (pay + PAY) - PAY);
  }

  // Verilen yöne bakarken kameranın geri gidebileceği uzaklık. omuz ve ileri de bu yöne göre kurulur.
  // genis: ışınlar arkaya doğru bu kat açılır, ızgara yönlerinin arası boş kalmaz
  bosluk(yon, egim, yer, genis = 1) {
    const s = Math.sin(yon), k = Math.cos(yon), ce = Math.cos(egim);
    ileri.set(s * ce, -Math.sin(egim), k * ce);
    omuz.set(eksen.x - k * yer, eksen.y, eksen.z + s * yer);
    let bos = 1;
    for (const [yan, dik] of KOSELER) {
      a.set(omuz.x - k * yan, omuz.y + dik, omuz.z + s * yan);
      b.set(omuz.x - k * yan * genis, omuz.y + dik * genis, omuz.z + s * yan * genis).addScaledVector(ileri, -(UZAKLIK + PAY));
      bos = Math.min(bos, isin(a, b, true, this.yakin));
    }
    return Math.max(0, bos * (UZAKLIK + PAY) - PAY);
  }

  // Oyuncunun gövdesini gösterir. Kamerayı başkası alınca (mini oyun, manzara) da çağrılır.
  govdeyiAyarla(gorunur = 1) {
    const { oyuncu } = this;
    oyuncu.visible = gorunur > 0.01;
    if (oyuncu.children[0] !== this.govde) { // model indi, kutunun yerine geçti
      this.govde = oyuncu.children[0];
      this.malzemeler = [];
      oyuncu.traverse((n) => {
        if (!n.isMesh) return;
        const m = n.material = n.material.clone(); // aynı modelin başka kopyaları etkilenmesin
        // Hep saydam sayılır: açıp kapatmak malzemeyi oyun sırasında yeniden derletir
        m.transparent = m.forceSinglePass = true;
        n.renderOrder = -1;
        this.malzemeler.push([m, m.alphaTest]);
      });
    }
    for (const [m, esik] of this.malzemeler) { m.opacity = gorunur; m.alphaTest = esik * Math.max(gorunur, 0.02); }
  }
}

const kutuyaUzaklik = (e, { x, z }) => Math.hypot(Math.max(e.x0 - x, 0, x - e.x1), Math.max(e.z0 - z, 0, z - e.z1));

// Kameranın çıkabileceği en yüksek yer. Kapı üstüne ve tavanın kenarına yaklaşırken yavaş yavaş alçalır.
function tavan(k) {
  let en = k.x < 22 ? zindanTavani(k.x, k.z) : Infinity;
  for (const t of tavanlar) en = Math.min(en, t.y + 0.5 * kutuyaUzaklik(t, k));
  return en - 0.25;
}
