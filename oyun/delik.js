// Kamera ile oyuncu arasında kalan duvarda, oyuncunun çevresinde yumuşak kenarlı bir delik açar.
import * as THREE from 'three';

export const delik = {
  merkez: { value: new THREE.Vector3(0, 0, -5) }, // oyuncu, kamera uzayında
  acik: { value: 0 },
  boyut: { value: new THREE.Vector2(2.7, 2.1) }, // yarı en ve yarı boy, metre
};
const yapilan = new WeakSet();

export function delinirYap(malzeme) {
  if (yapilan.has(malzeme) || !(malzeme.isMeshLambertMaterial || malzeme.isMeshPhongMaterial || malzeme.isMeshStandardMaterial)) return;
  yapilan.add(malzeme);
  malzeme.onBeforeCompile = (golge) => {
    golge.uniforms.delikMerkez = delik.merkez;
    golge.uniforms.delikAcik = delik.acik;
    golge.uniforms.delikBoyut = delik.boyut;
    golge.fragmentShader = golge.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 delikMerkez;\nuniform float delikAcik;\nuniform vec2 delikBoyut;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (delikAcik > 0.5) {
          float uzak = -delikMerkez.z;
          float pay = uzak - 0.75 - vViewPosition.z; // oyuncudan bu kadar önde mi?
          if (pay > 0.0) {
            // Görüş çizgisinin oyuncu hizasındaki yeri
            vec2 fark = (-vViewPosition.xy * (uzak / vViewPosition.z) - delikMerkez.xy) / delikBoyut;
            float gorunur = smoothstep(0.72, 1.0, length(fark));
            float nokta = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
            if (nokta >= gorunur) discard;
          }
        }`);
  };
  malzeme.needsUpdate = true;
}
