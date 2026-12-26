// Karakter modelleriyle aynı tarzda, eskimiş tunç anahtar (koddan üretilir).
// Sıfır noktası sapının ortası, gövdesi -y yönünde, dişleri +x yanında. Boyu yaklaşık 0,3 m.
export function anahtarYap(THREE) {
  const grup = new THREE.Group();
  const tunc = new THREE.MeshStandardMaterial({
    map: eskitme(THREE), color: 0xe0b878, metalness: 0.4, roughness: 0.45, emissive: 0x4a2f0e, // modellerdeki metalin değerleri
  });
  const parca = (geo, x, y) => {
    const m = new THREE.Mesh(geo, tunc);
    m.position.set(x, y, 0);
    grup.add(m);
    return m;
  };
  // Yonca sap
  for (const [x, y] of [[-0.03, 0], [0.03, 0], [0, 0.045]]) parca(new THREE.TorusGeometry(0.026, 0.0085, 10, 24), x, y);
  // Boğumlu gövde: tek parça, tornadan çıkmış gibi
  const kesit = [[0, -0.245], [0.009, -0.243], [0.0105, -0.235], [0.0105, -0.085], [0.016, -0.08], [0.016, -0.072], [0.011, -0.066],
    [0.02, -0.055], [0.02, -0.046], [0.012, -0.038], [0.014, -0.024], [0, -0.015]];
  parca(new THREE.LatheGeometry(kesit.map(([r, y]) => new THREE.Vector2(r, y)), 16), 0, 0);
  // Çentikli dil
  const dil = new THREE.Shape();
  [[0, 0], [0.052, 0], [0.052, -0.016], [0.034, -0.016], [0.034, -0.025], [0.052, -0.025], [0.052, -0.044], [0.026, -0.044], [0.026, -0.052], [0, -0.052]]
    .forEach(([x, y], i) => (i ? dil.lineTo(x, y) : dil.moveTo(x, y)));
  const dilGeo = new THREE.ExtrudeGeometry(dil, { depth: 0.009, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2 });
  dilGeo.translate(0, 0, -0.0045);
  parca(dilGeo, 0.006, -0.182);
  return grup;
}

// Kararmış, çizikli metal dokusu
function eskitme(THREE) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const b = c.getContext('2d');
  b.fillStyle = '#c9b48c';
  b.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 260; i++) {
    const koyu = Math.random() < 0.6;
    b.fillStyle = koyu ? `rgba(50,34,18,${Math.random() * 0.28})` : `rgba(255,236,190,${Math.random() * 0.22})`;
    b.beginPath();
    b.ellipse(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 9, 0.6 + Math.random() * 3, Math.random() * 3, 0, 7);
    b.fill();
  }
  const doku = new THREE.CanvasTexture(c);
  doku.colorSpace = THREE.SRGBColorSpace;
  doku.wrapS = doku.wrapT = THREE.RepeatWrapping;
  return doku;
}
