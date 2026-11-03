import * as THREE from './node_modules/three/build/three.module.js';
import { OrbitControls } from './node_modules/three/examples/jsm/controls/OrbitControls.js';
import { RectAreaLightUniformsLib } from './node_modules/three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { WebGLPathTracer } from './node_modules/three-gpu-pathtracer/src/index.js';

RectAreaLightUniformsLib.init();

const canvas = document.querySelector('#gem');
const status = document.querySelector('#status');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.transmissionResolutionScale = 0.8;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#03060c');
const camera = new THREE.OrthographicCamera(-2.25, 2.25, 2.25, -2.25, 0.1, 100);
camera.position.set(5.3, 4.2, 6.3);
camera.lookAt(0, 0, 0);
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.dampingFactor = 0.055;
orbit.enablePan = false;
orbit.minZoom = 0.75;
orbit.maxZoom = 1.8;
orbit.target.set(0, 0, -0.04);

function studioEnvironment() {
  const source = document.createElement('canvas');
  source.width = 1024;
  source.height = 512;
  const ctx = source.getContext('2d');
  const base = ctx.createLinearGradient(0, 0, 0, source.height);
  base.addColorStop(0, '#080f1b');
  base.addColorStop(0.4, '#050912');
  base.addColorStop(1, '#010207');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, source.width, source.height);
  ctx.globalCompositeOperation = 'screen';
  const glow = (x, y, r, color) => {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  glow(150, 210, 190, 'rgba(0,150,255,.22)');
  glow(880, 185, 175, 'rgba(255,104,34,.2)');
  glow(512, 35, 155, 'rgba(206,231,255,.2)');
  glow(530, 480, 150, 'rgba(142,34,255,.14)');
  const panel = (x, y, w, h, color, blur) => {
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  };
  panel(110, 90, 32, 178, 'rgba(114,224,255,.98)', 16);
  panel(68, 178, 180, 24, 'rgba(100,211,255,.8)', 14);
  panel(862, 84, 38, 188, 'rgba(255,173,91,.96)', 17);
  panel(768, 176, 168, 22, 'rgba(255,242,223,.94)', 16);
  panel(380, 29, 262, 18, 'rgba(240,248,255,.94)', 13);
  panel(436, 232, 150, 13, 'rgba(230,242,255,.86)', 12);
  panel(280, 332, 150, 12, 'rgba(23,156,255,.72)', 10);
  panel(625, 345, 138, 12, 'rgba(241,62,225,.66)', 10);
  ctx.globalCompositeOperation = 'source-over';
  const pixels = ctx.getImageData(0, 0, source.width, source.height);
  const texture = new THREE.DataTexture(pixels.data, source.width, source.height, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  scene.environment = texture;
  scene.environmentIntensity = 1.05;
}
studioEnvironment();

const gem = new THREE.Group();
scene.add(gem);
const tetrahedra = [];
const color = new THREE.Color();
const clamp01 = value => Math.max(0, Math.min(1, value));
function facetTint(normal, center) {
  const x = center.x * 0.5 + 0.5;
  const y = center.y * 0.5 + 0.5;
  const z = center.z * 0.5 + 0.5;
  if (normal.y > 0.55) {
    color.set('#65dcf4').lerp(new THREE.Color('#ffd4cd'), clamp01(x * 0.85 + z * 0.15));
    return color.clone();
  }
  if (normal.z > 0.55) {
    if (x < 0.5) return new THREE.Color().setRGB(0.1 + 0.15 * y, 0.35 + 0.35 * y, 0.95);
    return new THREE.Color().setRGB(1, 0.18 + 0.3 * y, 0.035 + 0.14 * y);
  }
  if (normal.x > 0.55) {
    return new THREE.Color().setRGB(1, 0.22 + 0.48 * y, 0.035 + 0.16 * y).lerp(new THREE.Color('#df3b88'), clamp01((0.38 - y) * 1.45));
  }
  if (normal.z < -0.55) return new THREE.Color('#3159a8');
  if (normal.x < -0.55) return new THREE.Color('#394d91');
  return new THREE.Color('#59438f');
}

const materialCache = new Map();
function glassMaterial(tint) {
  const hex = tint.getHexString();
  if (!materialCache.has(hex)) {
    materialCache.set(hex, new THREE.MeshPhysicalMaterial({
      color: tint,
      metalness: 0.015,
      roughness: 0.045,
      transmission: 0.68,
      thickness: 0.62,
      ior: 1.46,
      clearcoat: 1,
      clearcoatRoughness: 0.035,
      attenuationColor: tint,
      attenuationDistance: 5.5,
      envMapIntensity: 1.35,
      side: THREE.DoubleSide,
      transparent: false,
    }));
  }
  return materialCache.get(hex);
}

const point = (x, y, z) => new THREE.Vector3(-1 + x, -1 + y, -1 + z);
const lattice = (x, y, z) => point(x, y, z);
const corners = (x, y, z) => {
  const x0 = x, x1 = x + 1, y0 = y, y1 = y + 1, z0 = z, z1 = z + 1;
  return [
    lattice(x0, y0, z0), lattice(x1, y0, z0), lattice(x0, y1, z0), lattice(x1, y1, z0),
    lattice(x0, y0, z1), lattice(x1, y0, z1), lattice(x0, y1, z1), lattice(x1, y1, z1),
  ];
};
const tetraIndices = [[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]];

function addTetra(vertices) {
  const center = vertices.reduce((sum, vertex) => sum.add(vertex), new THREE.Vector3()).multiplyScalar(0.25);
  const inset = vertices.map(vertex => vertex.clone().lerp(center, 0.0015));
  const faces = [[0,2,1],[0,1,3],[0,3,2],[1,2,3]];
  const positions = [];
  const materials = [];
  for (const [a, b, c] of faces) {
    let va = inset[a], vb = inset[b], vc = inset[c];
    const normal = vb.clone().sub(va).cross(vc.clone().sub(va)).normalize();
    const faceCenter = va.clone().add(vb).add(vc).multiplyScalar(1 / 3);
    if (normal.dot(faceCenter.clone().sub(center)) < 0) {
      [vb, vc] = [vc, vb];
      normal.negate();
    }
    positions.push(...va.toArray(), ...vb.toArray(), ...vc.toArray());
    materials.push(glassMaterial(facetTint(normal, faceCenter)));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.clearGroups();
  for (let face = 0; face < 4; face++) geometry.addGroup(face * 3, 3, face);
  const mesh = new THREE.Mesh(geometry, materials);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  gem.add(mesh);
  tetrahedra.push(mesh);
}

for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) for (let z = 0; z < 2; z++) {
  const cubeCorners = corners(x, y, z);
  for (const indices of tetraIndices) addTetra(indices.map(index => cubeCorners[index]));
}

scene.add(new THREE.HemisphereLight('#c9e4ff', '#03050b', 0.07));
scene.add(new THREE.AmbientLight('#7085a7', 0.012));

function areaLight(name, tint, intensity, position, width, height) {
  const light = new THREE.RectAreaLight(tint, intensity, width, height);
  light.position.set(...position);
  light.lookAt(0, 0, 0);
  scene.add(light);
  light.userData.baseIntensity = intensity;
  return light;
}
const lights = {
  cyan: areaLight('cyan', '#4ddcff', 60, [-3.1, 2.8, 2.5], 1.8, 3.0),
  amber: areaLight('amber', '#ff7130', 40, [3.1, 2.4, 2.3], 1.8, 2.8),
  white: areaLight('white', '#f1f7ff', 18, [-0.4, 4.8, 0.2], 2.8, 0.8),
  violet: areaLight('violet', '#bc37ff', 16, [0.2, 0.8, -3.6], 2.1, 1.25),
};

const key = new THREE.DirectionalLight('#f2f7ff', 1.35);
key.position.set(-3.7, 7, 4.4);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -3.5;
key.shadow.camera.right = 3.5;
key.shadow.camera.top = 3.5;
key.shadow.camera.bottom = -3.5;
key.shadow.camera.near = 0.5;
key.shadow.camera.far = 18;
key.shadow.bias = -0.00018;
key.shadow.normalBias = 0.02;
key.shadow.radius = 6;
key.shadow.blurSamples = 10;
scene.add(key);
key.userData.baseIntensity = key.intensity;

const floorMaterial = new THREE.MeshPhysicalMaterial({
  color: '#030711', roughness: 0.4, metalness: 0.04,
  clearcoat: 0.48, clearcoatRoughness: 0.18, envMapIntensity: 0.36,
});
const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), floorMaterial);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -1.012;
floor.receiveShadow = true;
scene.add(floor);

const pathTracer = new WebGLPathTracer(renderer);
pathTracer.renderDelay = 80;
pathTracer.fadeDuration = 280;
pathTracer.minSamples = 3;
pathTracer.bounces = 12;
pathTracer.transmissiveBounces = 16;
pathTracer.filterGlossyFactor = 0.2;
pathTracer.renderScale = 0.9;
pathTracer.setScene(scene, camera);
status.textContent = 'Path tracing 48 solid glass tetrahedra · physical floor & light';
orbit.addEventListener('change', () => pathTracer.updateCamera());
document.querySelector('[data-shadow]')?.closest('label')?.remove();

const controls = document.querySelector('#controls');
const glassMaterials = [...materialCache.values()];
for (const input of controls.querySelectorAll('input[type="range"]')) {
  const output = input.parentElement.querySelector('output');
  const update = () => {
    const value = Number(input.value);
    output.value = value.toFixed(2);
    output.textContent = value.toFixed(2);
    if (input.dataset.light) {
      const light = lights[input.dataset.light];
      light.intensity = light.userData.baseIntensity * value;
      pathTracer.updateLights();
    } else if (input.dataset.material) {
      for (const material of glassMaterials) material[input.dataset.material] = value;
      pathTracer.updateMaterials();
    } else if (input.dataset.floor) {
      floorMaterial.roughness = 0.56 - value * 0.30;
      floorMaterial.metalness = 0.03 + value * 0.20;
      floorMaterial.clearcoat = 0.18 + value * 0.72;
      floorMaterial.clearcoatRoughness = 0.28 - value * 0.17;
      pathTracer.updateMaterials();
    }
  };
  input.addEventListener('input', update);
  update();
}

const resize = () => {
  const height = 3.9 / camera.zoom;
  const aspect = window.innerWidth / window.innerHeight;
  camera.left = -height * aspect * 0.5;
  camera.right = height * aspect * 0.5;
  camera.top = height * 0.5;
  camera.bottom = -height * 0.5;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  pathTracer.updateCamera();
};
window.addEventListener('resize', resize);
orbit.addEventListener('change', resize);
resize();

const clock = new THREE.Clock();
function render() {
  requestAnimationFrame(render);
  orbit.update();
  pathTracer.renderSample();
  if (pathTracer.samples % 10 === 0 && pathTracer.samples > 0) {
    status.textContent = `Path-traced glass · ${pathTracer.samples} samples · live floor reflection & shadow`;
  }
}
render();
