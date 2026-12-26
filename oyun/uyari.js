// Alçak kamerada nöbetçiler ve düşen taşlar gözden kaçmasın diye küçük uyarılar.
import * as THREE from 'three';

const DUYMA = 17; // bu kadar yakındaki nöbetçi gösterilir

function gozDokusu() {
  const tuval = document.createElement('canvas');
  tuval.width = tuval.height = 64;
  const c = tuval.getContext('2d');
  c.lineWidth = 5;
  c.strokeStyle = c.fillStyle = '#fff';
  c.beginPath(); c.moveTo(6, 32); c.quadraticCurveTo(32, 6, 58, 32); c.quadraticCurveTo(32, 58, 6, 32); c.stroke();
  c.beginPath(); c.arc(32, 32, 8, 0, 7); c.fill();
  return new THREE.CanvasTexture(tuval);
}

export class Uyari {
  constructor(sahne, nobetciler) {
    const map = gozDokusu();
    this.isaretler = nobetciler.map((nobetci) => {
      const goz = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false }));
      goz.scale.setScalar(0.42);
      goz.renderOrder = 20;
      sahne.add(goz);
      return { nobetci, goz };
    });
    const kat = document.createElement('div');
    kat.id = 'uyari';
    kat.innerHTML = '<i class="sol">‹</i><i class="sag">›</i><b></b><div></div>';
    document.getElementById('arayuz').prepend(kat);
    [this.sol, this.sag, this.yazi, this.cerceve] = kat.children;
    this.kat = kat;
  }

  // yon: kameranın baktığı yön
  guncelle(acik, oyuncu, yon, kamera, taslar) {
    this.kat.hidden = !acik;
    let sol = 0, sag = 0, gorulme = 0;
    const yari = Math.atan(Math.tan(THREE.MathUtils.degToRad(kamera.fov / 2)) * kamera.aspect);
    for (const { nobetci: n, goz } of this.isaretler) {
      const dx = n.konum.x - oyuncu.x, dz = n.konum.z - oyuncu.z;
      const u = Math.hypot(dx, dz);
      const yakin = acik && n.etkin && !n.bitti && u < DUYMA;
      goz.visible = yakin;
      if (!yakin) continue;
      const tehlike = n.gorme > 0 || u < n.menzil;
      goz.position.set(n.konum.x, n.govde.position.y + 2.15, n.konum.z);
      goz.material.color.setHex(n.gorme > 0 ? 0xff3a1e : tehlike ? 0xffa030 : 0xf2e8d5);
      goz.material.opacity = Math.min(1, (DUYMA - u) / 5) * (tehlike ? 1 : 0.6);
      gorulme = Math.max(gorulme, n.gorme);
      const fark = Math.atan2(dx, dz) - yon;
      const aci = Math.atan2(Math.sin(fark), Math.cos(fark)); // + sol
      if (Math.abs(aci) > yari * 0.95) {
        const guc = 1 - u / DUYMA;
        if (aci > 0) sol = Math.max(sol, guc); else sag = Math.max(sag, guc);
      }
    }
    this.sol.style.opacity = sol;
    this.sag.style.opacity = sag;
    this.cerceve.style.opacity = Math.min(1, gorulme * 4);
    const tas = acik && taslar.some((t) => t.etkin && t.kalan > 0 && Math.hypot(t.x - oyuncu.x, t.z - oyuncu.z) < 1.7);
    this.yazi.textContent = tas ? 'Taş düşüyor, kaç!' : gorulme > 0 ? 'Görülüyorsun!' : '';
  }
}
