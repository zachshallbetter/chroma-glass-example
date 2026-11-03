import * as THREE from './node_modules/three/build/three.module.js';
import { OrbitControls } from './node_modules/three/examples/jsm/controls/OrbitControls.js';
import { RectAreaLightUniformsLib } from './node_modules/three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { Reflector } from './node_modules/three/examples/jsm/objects/Reflector.js';

RectAreaLightUniformsLib.init();

const canvas = document.querySelector('#gem');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.transmissionResolutionScale = 0.8;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#03060c');
const camera = new THREE.OrthographicCamera(-2.25, 2.25, 2.25, -2.25, 0.1, 100);
camera.position.set(6, 4.3, 6.3);
camera.lookAt(0, -0.48, 0);
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.dampingFactor = 0.055;
orbit.enablePan = false;
orbit.minZoom = 0.75;
orbit.maxZoom = 1.8;
orbit.target.set(0, -0.48, 0);
orbit.minPolarAngle = 0.18;
orbit.maxPolarAngle = Math.PI * 0.48;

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
  glow(150, 210, 190, 'rgba(0,150,255,.32)');
  glow(880, 185, 175, 'rgba(255,104,34,.3)');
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
  panel(380, 29, 210, 14, 'rgba(240,248,255,.9)', 18);
  panel(436, 232, 150, 13, 'rgba(230,242,255,.86)', 12);
  panel(280, 332, 150, 12, 'rgba(23,156,255,.72)', 10);
  panel(625, 345, 138, 12, 'rgba(241,62,225,.66)', 10);
  ctx.globalCompositeOperation = 'source-over';
  const texture = new THREE.CanvasTexture(source);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromEquirectangular(texture).texture;
  scene.environment = environment;
  scene.environmentIntensity = 1.1;
  texture.dispose();
  pmrem.dispose();
}
studioEnvironment();

const gem = new THREE.Group();
scene.add(gem);
const tetrahedra = [];
const logoPalette = {
  cool: { tint: [0.02, 0.76, 0.96], hue: [0.035, 0.27, 0.94], shade: [0.18, 0.08, 0.78] },
  warm: { tint: [1.0, 0.63, 0.035], hue: [0.96, 0.12, 0.045], shade: [0.82, 0.035, 0.45] },
  rearCool: { tint: [0.08, 0.48, 0.72], hue: [0.04, 0.19, 0.58], shade: [0.1, 0.05, 0.42] },
  rearWarm: { tint: [0.72, 0.36, 0.05], hue: [0.62, 0.08, 0.04], shade: [0.5, 0.025, 0.2] },
};
function facetTint(normal, center) {
  const face = Math.abs(normal.x) > 0.999 ? (normal.x > 0 ? 0 : 1)
    : Math.abs(normal.y) > 0.999 ? (normal.y > 0 ? 2 : 3)
      : Math.abs(normal.z) > 0.999 ? (normal.z > 0 ? 4 : 5) : 6;
  const warmSide = center.x - center.z >= 0;
  const family = face === 0 ? logoPalette.warm
    : face === 4 ? logoPalette.cool
      : face === 1 ? logoPalette.rearWarm
        : face === 5 ? logoPalette.rearCool
          : warmSide ? logoPalette.warm : logoPalette.cool;
  const palette = face === 2 || face === 3
    ? (warmSide ? logoPalette.warm : logoPalette.cool)
    : family;
  const band = face === 2 ? 'tint' : face === 3 ? 'shade'
    : center.y > 0.45 ? 'tint' : center.y < -0.45 ? 'shade' : 'hue';
  const facetTone = center.x * 0.1 + center.y * 0.16 - center.z * 0.08 + normal.x * 0.1 - normal.z * 0.08;
  const channels = palette[band].map(channel => facetTone > 0
    ? channel + (1 - channel) * facetTone * 0.34
    : channel * (1 + facetTone * 0.52));
  return new THREE.Color().setRGB(...channels, THREE.SRGBColorSpace);
}

const materialCache = new Map();
function glassMaterial(tint, bevel = false) {
  const hex = `${tint.getHexString()}-${bevel ? 'bevel' : 'face'}`;
  if (!materialCache.has(hex)) {
    materialCache.set(hex, new THREE.MeshPhysicalMaterial({
      color: bevel ? tint.clone().lerp(new THREE.Color('#ffffff'), 0.32) : tint,
      metalness: bevel ? 0.08 : 0.015,
      roughness: bevel ? 0.008 : 0.035,
      transmission: bevel ? 0.04 : 0.18,
      thickness: 0.72,
      ior: 1.46,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      attenuationColor: tint,
      attenuationDistance: 1.5,
      envMapIntensity: bevel ? 6.0 : 3.0,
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
  const faces = [[0,2,1],[0,1,3],[0,3,2],[1,2,3]];
  const positions = [];
  const materials = [];
  const groupIndices = [];
  const facePoints = [];
  const bevelWidth = 0.006;
  const insetPoint = (a, b, c) => vertices[a].clone().multiplyScalar(1 - bevelWidth * 2)
    .addScaledVector(vertices[b], bevelWidth).addScaledVector(vertices[c], bevelWidth);
  const pushTriangle = (points, materialIndex, tint) => {
    let [va, vb, vc] = points;
    const normal = vb.clone().sub(va).cross(vc.clone().sub(va)).normalize();
    const faceCenter = va.clone().add(vb).add(vc).multiplyScalar(1 / 3);
    if (normal.dot(faceCenter.clone().sub(center)) < 0) {
      [vb, vc] = [vc, vb];
      normal.negate();
    }
    positions.push(...va.toArray(), ...vb.toArray(), ...vc.toArray());
    groupIndices.push(materials.length);
    materials.push(materialIndex === 0 ? glassMaterial(tint || facetTint(normal, faceCenter)) : glassMaterial(tint || facetTint(normal, faceCenter), true));
  };
  faces.forEach((face, faceIndex) => {
    const [a, b, c] = face;
    const va = vertices[a], vb = vertices[b], vc = vertices[c];
    const normal = vb.clone().sub(va).cross(vc.clone().sub(va)).normalize();
    const faceCenter = va.clone().add(vb).add(vc).multiplyScalar(1 / 3);
    if (normal.dot(faceCenter.clone().sub(center)) < 0) normal.negate();
    const tint = facetTint(normal, faceCenter);
    const points = new Map([[a, insetPoint(a, b, c)], [b, insetPoint(b, a, c)], [c, insetPoint(c, a, b)]]);
    facePoints[faceIndex] = { face, points, tint };
    pushTriangle([points.get(a), points.get(b), points.get(c)], 0, tint);
  });
  const edgeFaces = new Map();
  facePoints.forEach(({ face, points, tint }, faceIndex) => {
    for (let edge = 0; edge < 3; edge++) {
      const a = face[edge], b = face[(edge + 1) % 3];
      const key = [Math.min(a, b), Math.max(a, b)].join(':');
      const entry = { a, b, qa: points.get(a), qb: points.get(b), tint };
      if (!edgeFaces.has(key)) edgeFaces.set(key, []);
      edgeFaces.get(key).push(entry);
    }
  });
  for (const entries of edgeFaces.values()) {
    if (entries.length !== 2) continue;
    const [first, second] = entries;
    const secondQa = second.a === first.a ? second.qa : second.qb;
    const secondQb = second.a === first.a ? second.qb : second.qa;
    const tint = first.tint.clone().lerp(second.tint, 0.5);
    pushTriangle([first.qa, first.qb, secondQb], 1, tint);
    pushTriangle([first.qa, secondQb, secondQa], 1, tint);
  }
  for (let vertex = 0; vertex < 4; vertex++) {
    const adjacent = facePoints.filter(({ face }) => face.includes(vertex));
    if (adjacent.length !== 3) continue;
    const points = adjacent.map(({ face, points }) => points.get(vertex));
    const tint = adjacent.reduce((sum, item) => sum.add(item.tint), new THREE.Color()).multiplyScalar(1 / 3);
    pushTriangle(points, 1, tint);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  geometry.clearGroups();
  let offset = 0;
  for (const materialIndex of groupIndices) {
    geometry.addGroup(offset, 3, materialIndex);
    offset += 3;
  }
  const mesh = new THREE.Mesh(geometry, materials);
  mesh.castShadow = true;
  mesh.receiveShadow = false;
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
  cyan: areaLight('cyan', '#4ddcff', 28, [-3.4, 2.7, 2.8], 0.42, 2.8),
  amber: areaLight('amber', '#ff7130', 26, [3.35, 2.5, 2.7], 0.42, 2.7),
  white: areaLight('white', '#f1f7ff', 5.5, [-0.3, 4.4, 1.1], 1.5, 0.12),
  violet: areaLight('violet', '#bc37ff', 10, [0.2, 0.1, 3.8], 0.8, 0.42),
};

const key = new THREE.DirectionalLight('#f2f7ff', 0.28);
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

const floor = new Reflector(new THREE.PlaneGeometry(200, 200), {
  color: '#26364a',
  textureWidth: Math.min(window.innerWidth * window.devicePixelRatio, 1440),
  textureHeight: Math.min(window.innerHeight * window.devicePixelRatio, 1024),
  clipBias: 0.003,
  multisample: 2,
});
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.992;
floor.material.transparent = true;
floor.material.depthWrite = false;
floor.material.vertexShader = floor.material.vertexShader
  .replace('varying vec4 vUv;', 'varying vec4 vUv; varying vec3 vWorldPosition;')
  .replace('vUv = textureMatrix * vec4( position, 1.0 );', 'vUv = textureMatrix * vec4( position, 1.0 );\n\t\t\tvWorldPosition = ( modelMatrix * vec4( position, 1.0 ) ).xyz;');
floor.material.fragmentShader = floor.material.fragmentShader
  .replace('varying vec4 vUv;', 'varying vec4 vUv; varying vec3 vWorldPosition;')
  .replace('gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );', 'float fade = 1.0 - smoothstep( 1.15, 3.6, length( vWorldPosition.xz ) );\n\t\t\tgl_FragColor = vec4( blendOverlay( base.rgb, color ), fade * 0.82 );');
scene.add(floor);
const floorBase = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({
    color: '#fff', roughness: 0.58, metalness: 0.04,
    envMapIntensity: 0.16,
  }),
);
floorBase.rotation.x = -Math.PI / 2;
floorBase.position.y = -0.994;
floorBase.receiveShadow = true;
floorBase.material.onBeforeCompile = shader => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vStudioFloorPosition;')
    .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvStudioFloorPosition = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vStudioFloorPosition;')
    .replace('#include <color_fragment>', '#include <color_fragment>\nfloat studioFloorFade = 1.0 - smoothstep( 1.3, 5.2, length( vStudioFloorPosition.xz ) );\ndiffuseColor.rgb = mix( vec3( 0.003, 0.004, 0.008 ), vec3( 0.008, 0.018, 0.036 ), studioFloorFade );');
};
scene.add(floorBase);
const shadowMaterial = new THREE.ShadowMaterial({ color: '#010207', opacity: 0.38 });
const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), shadowMaterial);
shadowPlane.rotation.x = -Math.PI / 2;
shadowPlane.position.y = -0.99;
shadowPlane.receiveShadow = true;
scene.add(shadowPlane);
function floorGlow(hex, position, scale, opacity) {
  const source = document.createElement('canvas');
  source.width = source.height = 256;
  const context = source.getContext('2d');
  const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
  const value = Number.parseInt(hex.slice(1), 16);
  const rgb = [(value >> 16) & 255, (value >> 8) & 255, value & 255].join(',');
  gradient.addColorStop(0, `rgba(${rgb},${opacity})`);
  gradient.addColorStop(0.36, `rgba(${rgb},${opacity * 0.5})`);
  gradient.addColorStop(1, `rgba(${rgb},0)`);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(source);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(...position);
  glow.scale.set(scale[0], scale[1], 1);
  glow.renderOrder = 1;
  glow.userData.poolStrength = opacity;
  scene.add(glow);
  return glow;
}
const floorPools = {
  cyan: floorGlow('#087eff', [-0.9, -0.986, 0.1], [3.0, 2.0], 0.66),
  amber: floorGlow('#ff5a19', [0.9, -0.985, 0.05], [2.9, 1.9], 0.62),
  violet: floorGlow('#b62bff', [0.1, -0.984, -0.8], [2.5, 1.7], 0.48),
};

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
      const pool = floorPools[input.dataset.light];
      if (pool) pool.material.opacity = pool.userData.poolStrength * value;
    } else if (input.dataset.material) {
      for (const material of glassMaterials) material[input.dataset.material] = value;
    } else if (input.dataset.floor) {
      floor.material.uniforms.color.value.setScalar(0.1 + value * 0.62);
    } else if (input.dataset.shadow) {
      shadowMaterial.opacity = value;
    }
  };
  input.addEventListener('input', update);
  update();
}

const resize = () => {
  const height = 5.65 / camera.zoom;
  const aspect = window.innerWidth / window.innerHeight;
  camera.left = -height * aspect * 0.5;
  camera.right = height * aspect * 0.5;
  camera.top = height * 0.5;
  camera.bottom = -height * 0.5;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
};
window.addEventListener('resize', resize);
orbit.addEventListener('change', resize);
resize();

const clock = new THREE.Clock();
function render() {
  requestAnimationFrame(render);
  orbit.update();
  renderer.render(scene, camera);
}
render();
