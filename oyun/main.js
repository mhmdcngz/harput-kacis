import * as THREE from 'three';

const cizici = new THREE.WebGLRenderer({ canvas: document.getElementById('sahne'), antialias: true });
const sahne = new THREE.Scene();
sahne.background = new THREE.Color(0x1a2233);
const kamera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
kamera.position.set(4, 4, 6);
kamera.lookAt(0, 1, 0);
sahne.add(new THREE.HemisphereLight(0xffffff, 0x443322, 2));
const zemin = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshLambertMaterial({ color: 0x6b5d4a }));
zemin.rotation.x = -Math.PI / 2;
const kutu = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.8, 0.6), new THREE.MeshLambertMaterial({ color: 0x3f7fd0 }));
kutu.position.y = 0.9;
sahne.add(zemin, kutu);

function boyutla() {
  cizici.setPixelRatio(Math.min(devicePixelRatio, 2));
  cizici.setSize(innerWidth, innerHeight, false);
  kamera.aspect = innerWidth / innerHeight;
  kamera.updateProjectionMatrix();
}
addEventListener('resize', boyutla);
boyutla();
cizici.setAnimationLoop(() => { kutu.rotation.y += 0.01; cizici.render(sahne, kamera); });
