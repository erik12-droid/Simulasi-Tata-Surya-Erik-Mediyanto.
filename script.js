import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth/window.innerHeight, 0.1, 5000);
camera.position.set(0, 50, 120);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

/* CAMERA */
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

/* BINTANG */
const starsGeometry = new THREE.BufferGeometry();
const starVertices = [];
for (let i = 0; i < 20000; i++) {
  starVertices.push(
    (Math.random() - 0.5) * 4000,
    (Math.random() - 0.5) *4000,
    (Math.random() - 0.5) * 4000
  );
}
starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starVertices, 3));
const starsMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 1.5 });
const stars = new THREE.Points(starsGeometry, starsMaterial);
scene.add(stars);

/* CAHAYA */
scene.add(new THREE.AmbientLight(0xffffff, 0.5));
const sunLight = new THREE.PointLight(0xffffff, 5);
scene.add(sunLight);

/* MATAHARI */
const sun = new THREE.Mesh(
  new THREE.SphereGeometry(8, 64, 64),
  new THREE.MeshBasicMaterial({ color: 0xffff00 })
);
scene.add(sun);

/* ORBIT */
function orbit(radius) {
  const points = [];
  for (let i = 0; i <= 100; i++) {
    const angle = i / 100 * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({ color: 0x555555 });
  scene.add(new THREE.LineLoop(geometry, material));
}

orbit(15); orbit(25); orbit(38); orbit(52);
orbit(70); orbit(90); orbit(115); orbit(145);

/* PLANET */
function createPlanet(size, color, distance, speed, name) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(size, 32, 32),
    new THREE.MeshStandardMaterial({ color })
  );
  mesh.userData = { distance, speed, angle: 0, name, baseScale: 1.0 };
  scene.add(mesh);
  return mesh;
}

const mercury = createPlanet(1,   0xaaaaaa, 15,  0.04,  "Merkurius");
const venus   = createPlanet(2,   0xffaa00, 25,  0.03,  "Venus");
const earth   = createPlanet(2.5, 0x0066ff, 38,  0.02,  "Bumi");
const mars    = createPlanet(2,   0xff3300, 52,  0.018, "Mars");
const jupiter = createPlanet(5,   0xd2b48c, 70,  0.014, "Jupiter");
const saturn  = createPlanet(4.5, 0xf4c27a, 90,  0.012, "Saturnus");
const uranus  = createPlanet(3.5, 0x66ffff, 115, 0.01,  "Uranus");
const neptune = createPlanet(3.5, 0x3333ff, 145, 0.008, "Neptunus");

const planets = [mercury, venus, earth, mars, jupiter, saturn, uranus, neptune];

/* BULAN */
const moon = new THREE.Mesh(
  new THREE.SphereGeometry(0.7, 16, 16),
  new THREE.MeshStandardMaterial({ color: 0xffffff })
);
scene.add(moon);
let moonAngle = 0;

/* ============================================================
   TRANSFORMASI 1: ROTASI — planet.rotation.y (di animate loop)
   TRANSFORMASI 2: TRANSLASI — planet.position.x/z (orbit)
   TRANSFORMASI 3: SKALA — hover memperbesar planet, tombol
                   zoom mengubah skala matahari
   ============================================================ */

/* SKALA - Hover planet membesar */
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let hoveredPlanet = null;

window.addEventListener('mousemove', event => {
  mouse.x =  (event.clientX / window.innerWidth)  * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);
  const hit = raycaster.intersectObjects(planets);

  // Reset planet sebelumnya
  if (hoveredPlanet && (hit.length === 0 || hit[0].object !== hoveredPlanet)) {
    hoveredPlanet.scale.setScalar(1.0);
    hoveredPlanet = null;
    document.body.style.cursor = 'default';
  }

  // Perbesar planet yang di-hover (TRANSFORMASI SKALA)
  if (hit.length > 0) {
    hoveredPlanet = hit[0].object;
    hoveredPlanet.scale.setScalar(1.5);
    document.body.style.cursor = 'pointer';
  }
});

/* SKALA - Tombol zoom matahari */
let sunScale = 1.0;

window.zoomSunIn = () => {
  sunScale = Math.min(sunScale + 0.2, 3.0);
  sun.scale.setScalar(sunScale);          // TRANSFORMASI SKALA
  document.getElementById('sunScaleVal').textContent = sunScale.toFixed(1) + 'x';
};

window.zoomSunOut = () => {
  sunScale = Math.max(sunScale - 0.2, 0.4);
  sun.scale.setScalar(sunScale);          // TRANSFORMASI SKALA
  document.getElementById('sunScaleVal').textContent = sunScale.toFixed(1) + 'x';
};

/* INTERAKSI DASAR */
let speedFactor = 1;
let running = true;

window.play  = () => running = true;
window.pause = () => running = false;

window.resetSystem = () => {
  speedFactor = 1;
  sunScale = 1.0;
  sun.scale.setScalar(1.0);
  document.getElementById('sunScaleVal').textContent = '1.0x';
  planets.forEach(p => {
    p.userData.angle = 0;
    p.scale.setScalar(1.0);
  });
  hoveredPlanet = null;
};

document.addEventListener('keydown', e => {
  if (e.key === "ArrowUp")   speedFactor += 0.2;
  if (e.key === "ArrowDown") speedFactor = Math.max(0.2, speedFactor - 0.2);
});

/* CLICK PLANET */
const planetInfo = {
  "Merkurius": "Planet terdekat dari Matahari. Revolusi 88 hari.",
  "Venus":     "Planet terpanas di Tata Surya karena atmosfer CO₂ yang sangat tebal.",
  "Bumi":      "Planet tempat tinggal manusia dan satu-satunya planet yang diketahui memiliki kehidupan.",
  "Mars":      "Planet Merah yang memiliki gunung tertinggi di Tata Surya yaitu Olympus Mons.",
  "Jupiter":   "Planet terbesar di Tata Surya dengan badai raksasa Great Red Spot.",
  "Saturnus":  "Planet bercincin terbesar dan paling terkenal di Tata Surya.",
  "Uranus":    "Planet es yang sumbu rotasinya sangat miring.",
  "Neptunus":  "Planet terjauh dari Matahari dengan angin tercepat di Tata Surya."
};

window.addEventListener('click', event => {
  mouse.x =  (event.clientX / window.innerWidth)  * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const hit = raycaster.intersectObjects(planets);
  if (hit.length > 0) {
    const nama = hit[0].object.userData.name;
    document.getElementById('info').innerHTML =
      "<h3>" + nama + "</h3><p>" + planetInfo[nama] + "</p>";
  }
});

/* ANIMASI */
function animate() {
  requestAnimationFrame(animate);

  if (running) {
    // ROTASI (Transformasi 1)
    sun.rotation.y  += 0.005;
    stars.rotation.y += 0.00005;

    planets.forEach(planet => {
      planet.rotation.y += 0.02;   // ROTASI pada sumbu Y

      // TRANSLASI (Transformasi 2) — gerak orbit
      planet.userData.angle += planet.userData.speed * speedFactor;
      planet.position.x = Math.cos(planet.userData.angle) * planet.userData.distance;
      planet.position.z = Math.sin(planet.userData.angle) * planet.userData.distance;
    });

    moonAngle += 0.05;
    moon.position.x = earth.position.x + Math.cos(moonAngle) * 5;
    moon.position.z = earth.position.z + Math.sin(moonAngle) * 5;
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});