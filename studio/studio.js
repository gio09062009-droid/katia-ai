import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js";

const viewport = document.querySelector("#viewport");
const loading = document.querySelector("#loading");
const engineStatus = document.querySelector("#engineStatus");
const scene = new THREE.Scene();
scene.background = new THREE.Color("#171c29");

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
camera.position.set(4.8, 3.4, 7.2);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
viewport.prepend(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.target.set(0, 1.45, 0);
controls.minDistance = 2.8;
controls.maxDistance = 13;
controls.maxPolarAngle = Math.PI * 0.49;

scene.add(new THREE.HemisphereLight(0xcbd5ff, 0x252033, 2.1));
const keyLight = new THREE.DirectionalLight(0xffe7d2, 3.2);
keyLight.position.set(4, 7, 5);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0x9b8bff, 1.4);
fillLight.position.set(-5, 3, -3);
scene.add(fillLight);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 30),
  new THREE.MeshStandardMaterial({ color: 0x202638, roughness: 0.92 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.03;
floor.receiveShadow = true;
scene.add(floor);

const grid = new THREE.GridHelper(20, 20, 0x59617a, 0x343b50);
grid.position.y = -0.018;
scene.add(grid);

let character = null;
const material = (color, roughness = 0.72) => new THREE.MeshStandardMaterial({ color, roughness });
const skin = material("#e9b99e");
const hair = material("#49346f");
const outfit = material("#6c5aa8");
const dark = material("#29263a", 0.5);
const eye = material("#27223b", 0.35);
const white = material("#fff4ed", 0.35);

function addMesh(parent, geometry, mat, position, scale) {
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.position.set(...position);
  if (scale) mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeCharacter() {
  const group = new THREE.Group();

  // Torso and neck
  addMesh(group, new THREE.CapsuleGeometry(0.43, 0.75, 5, 12), outfit, [0, 0.98, 0], [1, 1, 0.72]);
  addMesh(group, new THREE.CylinderGeometry(0.14, 0.16, 0.22, 16), skin, [0, 1.72, 0]);

  // Head
  addMesh(group, new THREE.SphereGeometry(0.62, 32, 24), skin, [0, 2.35, 0], [0.88, 1, 0.78]);

  // Hair cap and side locks
  addMesh(group, new THREE.SphereGeometry(0.65, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.56), hair, [0, 2.48, -0.04], [0.96, 1, 0.88]);
  addMesh(group, new THREE.SphereGeometry(0.23, 20, 16), hair, [-0.52, 2.23, 0.02], [0.8, 1.5, 0.9]);
  addMesh(group, new THREE.SphereGeometry(0.23, 20, 16), hair, [0.52, 2.23, 0.02], [0.8, 1.5, 0.9]);

  // Face: eyes, highlights and a simple smile
  for (const x of [-0.22, 0.22]) {
    addMesh(group, new THREE.SphereGeometry(0.085, 16, 12), eye, [x, 2.38, 0.57], [0.82, 1.35, 0.45]);
    addMesh(group, new THREE.SphereGeometry(0.025, 12, 8), white, [x - 0.018, 2.42, 0.603]);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.018, 8, 24, Math.PI), dark);
  smile.position.set(0, 2.13, 0.575);
  smile.rotation.z = Math.PI;
  group.add(smile);

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.115, 0.58, 4, 10);
  const leftArm = addMesh(group, armGeo, outfit, [-0.53, 1.02, 0], [1, 1, 1]);
  leftArm.rotation.z = -0.22;
  const rightArm = addMesh(group, armGeo, outfit, [0.53, 1.02, 0], [1, 1, 1]);
  rightArm.rotation.z = 0.22;

  // Hands and simple legs
  for (const x of [-0.53, 0.53]) addMesh(group, new THREE.SphereGeometry(0.13, 16, 12), skin, [x, 0.61, 0]);
  for (const x of [-0.2, 0.2]) {
    addMesh(group, new THREE.CapsuleGeometry(0.14, 0.55, 4, 10), dark, [x, 0.16, 0], [1, 1, 0.9]);
  }

  group.position.y = 0;
  scene.add(group);
  return group;
}

function createDemoCharacter() {
  if (character) {
    scene.remove(character);
    character.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  }
  character = makeCharacter();
  controls.target.set(0, 1.45, 0);
  engineStatus.textContent = "Motor activo · modelo procedural";
}

function resize() {
  const width = Math.max(1, viewport.clientWidth);
  const height = Math.max(1, viewport.clientHeight);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}

document.querySelector("#createDemo").addEventListener("click", createDemoCharacter);
document.querySelector("#resetView").addEventListener("click", () => {
  camera.position.set(4.8, 3.4, 7.2);
  controls.target.set(0, 1.45, 0);
  controls.update();
});

const observer = new ResizeObserver(resize);
observer.observe(viewport);
resize();
createDemoCharacter();
loading.remove();
engineStatus.textContent = "Motor activo · Three.js";

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
