// Selçuklu işi tunç anahtar (koddan üretilir): sekiz köşeli yıldız oymalı baş, firuze taş,
// boğumlu gövde, çentikli dil. Karakter modelleriyle aynı gerçekçi tarzda, eskimiş ve kenarları parlak.
// Sıfır noktası başın ortası, gövdesi -y yönünde, dişleri +x yanında. Boyu yaklaşık 0,33 m.

let dokular = null; // bir kez üretilir, iki mini oyun paylaşır

export function anahtarYap(THREE) {
  dokular ??= { eskitme: eskitme(THREE), yansima: yansima(THREE) };
  const metal = (renk, parlaklik) => new THREE.MeshStandardMaterial({
    map: dokular.eskitme, envMap: dokular.yansima, envMapIntensity: 1.8, color: renk, metalness: 0.75, roughness: parlaklik,
  });
  const tunc = metal(0xd9a75c, 0.42);
  const parlak = metal(0xffd894, 0.24); // elin aşındırdığı kenarlar
  const firuze = new THREE.MeshStandardMaterial({ color: 0x1fa9a6, emissive: 0x073f40, envMap: dokular.yansima, roughness: 0.15 });

  const grup = new THREE.Group();
  const koy = (geo, malzeme, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, malzeme);
    m.position.set(x, y, z);
    grup.add(m);
    return m;
  };
  const kabart = (sekil, kalinlik, pah) => new THREE.ExtrudeGeometry(sekil, {
    depth: kalinlik, bevelEnabled: true, bevelSize: pah, bevelThickness: pah, bevelSegments: 2, curveSegments: 32,
  }).translate(0, 0, -kalinlik / 2);

  // ---------- Baş ----------
  // Dilimli halka
  const cember = new THREE.Shape();
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * Math.PI * 2, r = 0.053 + 0.0035 * Math.abs(Math.cos(a * 4));
    cember[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  cember.holes.push(new THREE.Path().absarc(0, 0, 0.0445, 0, Math.PI * 2, true));
  koy(kabart(cember, 0.01, 0.002), tunc);
  for (const z of [-0.0072, 0.0072]) koy(new THREE.TorusGeometry(0.0488, 0.0016, 6, 48), parlak, 0, 0, z);
  // İçinde sekiz köşeli yıldız: iç içe geçmiş iki kare
  for (const aci of [0, Math.PI / 4]) {
    const kare = new THREE.Shape(), bosluk = new THREE.Path();
    for (let i = 0; i < 4; i++) {
      const a = aci + (i * Math.PI) / 2;
      kare[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 0.046, Math.sin(a) * 0.046);
      bosluk[i ? 'lineTo' : 'moveTo'](Math.cos(-a) * 0.037, Math.sin(-a) * 0.037);
    }
    kare.holes.push(bosluk);
    koy(kabart(kare, aci ? 0.005 : 0.0065, 0.001), parlak);
  }
  // Ortada yuvasında firuze taş, yıldıza dört ince kolla bağlı
  for (const a of [0, Math.PI / 2]) koy(new THREE.BoxGeometry(0.07, 0.0045, 0.004), tunc).rotation.z = a;
  koy(new THREE.CylinderGeometry(0.0155, 0.0155, 0.009, 24), tunc).rotation.x = Math.PI / 2;
  for (const y of [-1, 1]) {
    koy(new THREE.TorusGeometry(0.0145, 0.002, 6, 24), parlak, 0, 0, y * 0.0045);
    koy(new THREE.SphereGeometry(0.0125, 20, 12), firuze, 0, 0, y * 0.003).scale.z = 0.55;
  }
  // Tepede ve yanlarda küçük topuzlar
  for (const [x, y, r] of [[0, 0.061, 0.0085], [0.061, 0, 0.0065], [-0.061, 0, 0.0065]]) koy(new THREE.SphereGeometry(r, 14, 10), parlak, x, y);

  // ---------- Gövde ----------
  const torna = (kesit, malzeme) => koy(new THREE.LatheGeometry(kesit.map(([r, y]) => new THREE.Vector2(r, y)), 20), malzeme);
  torna([[0, -0.268], [0.007, -0.266], [0.0105, -0.26], [0.0105, -0.116], [0.0135, -0.11], [0.0135, -0.085], [0.0105, -0.08], [0.0125, -0.05], [0, -0.048]], tunc);
  // Boğumlar
  for (const [y, r] of [[-0.06, 0.019], [-0.073, 0.0225], [-0.086, 0.019], [-0.114, 0.0165], [-0.185, 0.0135]]) {
    torna([[0.009, y - 0.006], [r * 0.85, y - 0.0045], [r, y], [r * 0.85, y + 0.0045], [0.009, y + 0.006]], parlak);
  }
  // Boğumların arasında burma tel
  for (const faz of [0, Math.PI]) {
    const noktalar = Array.from({ length: 49 }, (_, i) => {
      const a = faz + (i / 48) * Math.PI * 5;
      return new THREE.Vector3(Math.cos(a) * 0.0108, -0.12 - (i / 48) * 0.06, Math.sin(a) * 0.0108);
    });
    koy(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(noktalar), 72, 0.0022, 5), parlak);
  }

  // ---------- Dil ----------
  const dil = new THREE.Shape();
  [[0, 0], [0.058, 0], [0.058, -0.015], [0.041, -0.015], [0.041, -0.024], [0.058, -0.024], [0.058, -0.039], [0.041, -0.039], [0.041, -0.047], [0.058, -0.047], [0.058, -0.06], [0, -0.06]]
    .forEach(([x, y], i) => dil[i ? 'lineTo' : 'moveTo'](x, y));
  const delik = new THREE.Path(); // dilde küçük baklava oyması
  [[0.026, -0.018], [0.033, -0.03], [0.026, -0.042], [0.019, -0.03]].forEach(([x, y], i) => delik[i ? 'lineTo' : 'moveTo'](x, y));
  dil.holes.push(delik);
  koy(kabart(dil, 0.008, 0.0018), tunc, 0.004, -0.197);
  return grup;
}

// Kararmış, çizikli tunç
function eskitme(THREE) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const b = c.getContext('2d');
  b.fillStyle = '#e2d3b4';
  b.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 240; i++) {
    b.fillStyle = Math.random() < 0.65 ? `rgba(58,40,20,${Math.random() * 0.22})` : `rgba(255,244,214,${Math.random() * 0.3})`;
    b.beginPath();
    b.ellipse(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 8, 0.5 + Math.random() * 2.5, Math.random() * 3, 0, 7);
    b.fill();
  }
  const doku = new THREE.CanvasTexture(c);
  doku.colorSpace = THREE.SRGBColorSpace;
  doku.wrapS = doku.wrapT = THREE.RepeatWrapping;
  doku.repeat.set(9, 9); // ölçüler küçük: doku metrede 9 kez tekrarlar
  return doku;
}

// Metalin yansıttığı ortam: karanlık taş ve birkaç meşale. Sahne loşken de kenarlar parlasın.
function yansima(THREE) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const b = c.getContext('2d');
  const zemin = b.createLinearGradient(0, 0, 0, 128);
  zemin.addColorStop(0, '#8d8372'); zemin.addColorStop(0.5, '#4a3d2f'); zemin.addColorStop(1, '#1c150f');
  b.fillStyle = zemin;
  b.fillRect(0, 0, 256, 128);
  for (const [x, y, r] of [[30, 46, 26], [100, 34, 20], [165, 50, 28], [225, 36, 20]]) {
    const g = b.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, '#fff6dc'); g.addColorStop(0.35, '#ffc873'); g.addColorStop(1, 'rgba(255,150,60,0)');
    b.fillStyle = g;
    b.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const doku = new THREE.CanvasTexture(c);
  doku.colorSpace = THREE.SRGBColorSpace;
  doku.mapping = THREE.EquirectangularReflectionMapping;
  return doku;
}
