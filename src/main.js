import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PHOTOS, TEXT, HINTS, EXTRA_SFX } from './config.js';
import { Card } from './card.js';
import { ACTS } from './acts.js';
import { Audio } from './audio.js';
import { Hands } from './hands.js';
import { E } from './ease.js';
import { buildScenery } from './scenery.js';
import * as TX from './textures.js';

const $ = (s) => document.querySelector(s);
// 手机 / 平板 / 电视：画质降一点，粒子少一点，跑得动
const UA = navigator.userAgent, Q = new URLSearchParams(location.search);
const TV = Q.has('tv') || /SMART-TV|SmartTV|Tizen|Web0S|WebOS|NetCast|BRAVIA|HbbTV|AFT[A-Z]|CrKey|Android TV|MiTV|MIBOX|HiTV|TVOS/i.test(UA);
const TOUCH = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1;
const LITE = TV || TOUCH || Q.has('lite');
document.body.classList.toggle('tv', TV); document.body.classList.toggle('touch', TOUCH && !TV);
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------------- 基础 ----------------
const app = $('#app');
const view = { w: app.clientWidth, h: app.clientHeight }; // 画面大小（平时是整个窗口，竖屏框模式是中间那个 9:16）
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, TV ? 1 : LITE ? 1.5 : 2));
renderer.setSize(view.w, view.h);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
$('#stage').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const overlay = new THREE.Scene(); // 抓出来的照片单独画，不加光晕，保持清楚
const camera = new THREE.PerspectiveCamera(42, view.w / view.h, 0.1, 260);
const CAM = { dist: 23, targetDist: 23, h: 0.4 };
function placeCamera() {
  // 画面窄（竖屏）时往后退，保证整棵树连两边的卡片都放得下（大约 12.5 个单位宽）
  const fit = 12.5 / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect * 23);
  const d = CAM.dist * Math.max(1.1, fit); // 横屏也退一点，树下的礼物堆要露出来
  const ty = camera.aspect < 0.9 ? 1.2 : 0.4; // 竖屏时树往下放一点，上面留给标题
  camera.position.set(0, CAM.h + ty, d); camera.lookAt(0, ty, 0);
}
placeCamera();

{ // 背景：圣诞夜的深蓝，底下带一点暖光
  const c = document.createElement('canvas'); c.width = 16; c.height = 512; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, '#030716'); gr.addColorStop(0.3, '#08143a'); gr.addColorStop(0.5, '#1a1f55'); gr.addColorStop(0.62, '#3a2860'); gr.addColorStop(1, '#3a2860');
  g.fillStyle = gr; g.fillRect(0, 0, 16, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
}
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.add(new THREE.AmbientLight(0xfff0dc, 0.35));
const pl1 = new THREE.PointLight(0xff3344, 30, 30); pl1.position.set(6, 4, 8); scene.add(pl1);
const pl2 = new THREE.PointLight(0xffd27a, 20, 30); pl2.position.set(-6, -2, 6); scene.add(pl2);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(view.w, view.h), 0.7, 0.45, 0.72);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const scenery = buildScenery(scene, camera, TX.dotTex()); // 雪地、远山、小镇、松树、月亮、星星、雪橇
const treeGroup = new THREE.Group();
scene.add(treeGroup);

// ---------------- 粒子树 ----------------
const TREE_H = 12, TREE_Y0 = -6, TREE_R = 5.0;
const R = (t) => TREE_R * (1 - t) + 0.12; // t: 0 底 → 1 顶
const PAL = {
  green: ['#2bc766', '#44d97f', '#1fae58', '#7ff0a8', '#25b960', '#a8f5c4'],
  gold: ['#ffd27a', '#ffe9b0', '#ffffff', '#ffc94d'],
  red: ['#ff3b4e', '#ff1f3a', '#ff6b6b'],
};
const pick = (a) => a[(Math.random() * a.length) | 0];
function scatterPoint(spread = 1) {
  const a = Math.random() * Math.PI * 2, r = (6 + Math.pow(Math.random(), 0.7) * 11) * spread;
  return [Math.cos(a) * r, (Math.random() - 0.5) * 9 * (0.4 + Math.random() * 0.6), Math.sin(a) * r];
}
function buildParticles() {
  const N = LITE ? 8000 : 12000;
  const pos = new Float32Array(N * 3), sc = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N), seed = new Float32Array(N);
  const c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const t = 1 - Math.sqrt(Math.random());
    let x, y, z, cc, s;
    const y0 = TREE_Y0 + t * TREE_H;
    if (i < N * 0.28) { // 三条金色/白色灯带
      const k = i % 3, a = t * Math.PI * 2 * 4.5 + k * (Math.PI * 2 / 3);
      const r = R(t) + 0.08;
      x = Math.cos(a) * r + rnd(-0.08, 0.08); z = Math.sin(a) * r + rnd(-0.08, 0.08); y = y0 + rnd(-0.08, 0.08);
      cc = pick(PAL.gold); s = rnd(0.12, 0.24);
    } else {
      const a = Math.random() * Math.PI * 2, r = R(t) * (0.55 + 0.45 * Math.sqrt(Math.random()));
      x = Math.cos(a) * r; z = Math.sin(a) * r; y = y0 + rnd(-0.1, 0.1);
      cc = Math.random() < 0.07 ? pick(PAL.red) : Math.random() < 0.12 ? pick(PAL.gold) : pick(PAL.green);
      s = rnd(0.08, 0.2);
    }
    pos.set([x, y, z], i * 3);
    sc.set(scatterPoint(), i * 3);
    c.set(cc).convertSRGBToLinear(); col.set([c.r, c.g, c.b], i * 3);
    size[i] = s; seed[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aScatter', new THREE.BufferAttribute(sc, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uMix: { value: 0 }, uTime: { value: 0 }, uPx: { value: renderer.getPixelRatio() }, uGlow: { value: 1 } },
    vertexShader: /* glsl */`
      attribute vec3 aScatter; attribute vec3 aColor; attribute float aSize; attribute float aSeed;
      uniform float uMix; uniform float uTime; uniform float uPx; uniform float uGlow;
      varying vec3 vColor; varying float vA;
      void main(){
        float d = aSeed*0.4;
        float m = smoothstep(d, d+0.6, uMix);
        vec3 p = mix(position, aScatter, m);
        float sw = m*m*(3.0-2.0*m);
        p += sw*vec3(sin(uTime*0.35+aSeed*40.0), cos(uTime*0.3+aSeed*31.0)*0.6, sin(uTime*0.27+aSeed*23.0))*0.45;
        vec4 mv = modelViewMatrix*vec4(p,1.0);
        float tw = 0.6+0.4*sin(uTime*(1.5+aSeed*2.0)+aSeed*60.0);
        gl_PointSize = aSize*uPx*(300.0/-mv.z)*(0.6+0.4*tw)*uGlow;
        gl_Position = projectionMatrix*mv;
        vColor = aColor*(0.7+0.6*tw)*uGlow; vA = tw;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vColor; varying float vA;
      void main(){
        float r = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.05,r); gl_FragColor = vec4(vColor*a, a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  treeGroup.add(pts);
  return mat;
}
const treeMat = buildParticles();

// 地上的光圈
const groundMat = (() => {
  const N = LITE ? 1500 : 2600, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, r = 1.5 + Math.pow(Math.random(), 0.6) * 7.5;
    pos.set([Math.cos(a) * r, TREE_Y0 - 0.4 + rnd(-0.05, 0.05), Math.sin(a) * r], i * 3);
    c.set(Math.random() < 0.15 ? '#ffd27a' : pick(['#ffffff', '#e4edff', '#cfe0ff'])).convertSRGBToLinear(); col.set([c.r * 0.6, c.g * 0.6, c.b * 0.6], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({ size: 0.09, map: TX.dotTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 });
  const p = new THREE.Points(g, m); treeGroup.add(p); return m;
})();

// 远处星星
{
  const N = 1400, pos = new Float32Array(N * 3);
  // 只放在天上（远山后面），山挡得住
  for (let i = 0; i < N; i++) { const v = new THREE.Vector3().randomDirection(); v.y = Math.abs(v.y) * 0.9 + 0.08; v.normalize().multiplyScalar(rnd(160, 190)); pos.set([v.x, v.y, v.z], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 0.75, map: TX.dotTex(), color: 0xe8eeff, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })));
}

// 雪
const snow = (() => {
  const N = LITE ? 1400 : 2600, pos = new Float32Array(N * 3), vel = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos.set([rnd(-18, 18), rnd(-13, 17), rnd(-10, 12)], i * 3); vel[i] = rnd(0.5, 1.4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ size: 0.15, map: TX.dotTex(), color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const p = new THREE.Points(g, m); scene.add(p);
  return { g, m, vel, on: false, until: 0 };
})();

// ---------------- 彩灯串：红黄绿蓝粉一闪一闪，跑马灯 ----------------
const bulbMat = (() => {
  const N = 340, cols = ['#ff2a3d', '#ffc933', '#2ee86a', '#3aa0ff', '#ff5fc8'];
  const pos = new Float32Array(N * 3), sc = new Float32Array(N * 3), col = new Float32Array(N * 3), ph = new Float32Array(N), seed = new Float32Array(N);
  const c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const t = i / N, y = TREE_Y0 + 0.25 + t * (TREE_H - 1.1), tt = (y - TREE_Y0) / TREE_H;
    const a = t * Math.PI * 2 * 7.5 + 1.3, r = R(tt) + 0.14;
    pos.set([Math.cos(a) * r, y - 0.18 * Math.abs(Math.sin(a * 2)), Math.sin(a) * r], i * 3); // 灯线中间微微往下垂
    sc.set(scatterPoint(0.95), i * 3);
    c.set(cols[i % cols.length]).convertSRGBToLinear(); col.set([c.r, c.g, c.b], i * 3);
    ph[i] = i * 0.42 + (i % cols.length) * 2.1; seed[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aScatter', new THREE.BufferAttribute(sc, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uMix: { value: 0 }, uTime: { value: 0 }, uPx: { value: renderer.getPixelRatio() }, uGlow: { value: 1 } },
    vertexShader: /* glsl */`
      attribute vec3 aScatter; attribute vec3 aColor; attribute float aPhase; attribute float aSeed;
      uniform float uMix; uniform float uTime; uniform float uPx; uniform float uGlow;
      varying vec3 vColor;
      void main(){
        float d = aSeed*0.4; float m = smoothstep(d, d+0.6, uMix);
        vec3 p = mix(position, aScatter, m);
        p += m*vec3(sin(uTime*0.35+aSeed*40.0), cos(uTime*0.3+aSeed*31.0)*0.6, sin(uTime*0.27+aSeed*23.0))*0.45;
        vec4 mv = modelViewMatrix*vec4(p,1.0);
        float on = pow(0.5+0.5*sin(uTime*2.4 - aPhase), 2.5); // 一闪一闪往上跑
        float k = 0.22 + 0.78*on;
        gl_PointSize = 0.34*uPx*(300.0/-mv.z)*(0.75+0.45*k)*uGlow;
        gl_Position = projectionMatrix*mv;
        vColor = aColor*(0.25+1.35*k)*uGlow;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vColor;
      void main(){
        float r = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.08,r); float core = smoothstep(0.22,0.0,r);
        gl_FragColor = vec4(vColor*a + vec3(core*0.6), a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; treeGroup.add(pts);
  return mat;
})();

// ---------------- 挂饰：彩球、小礼物、茄子、白袜、拐杖糖 ----------------
// 几个几何体拼成一个（带顶点颜色），茄子 = 紫色身子 + 绿帽 + 小梗
function mergeColored(parts) {
  const pos = [], nor = [], col = [], c = new THREE.Color();
  for (const [geo, color] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    c.set(color).convertSRGBToLinear();
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
function eggplantGeo() {
  const prof = [[0, -1], [0.32, -0.97], [0.52, -0.86], [0.6, -0.62], [0.58, -0.32], [0.49, -0.02], [0.4, 0.3], [0.33, 0.58], [0.27, 0.8], [0.2, 0.95], [0, 1.0]];
  const body = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 22);
  const cap = new THREE.ConeGeometry(0.34, 0.34, 7); cap.translate(0, 1.02, 0);
  const stem = new THREE.CylinderGeometry(0.05, 0.07, 0.34, 6); stem.translate(0, 1.3, 0);
  return mergeColored([[body, '#7d2ad1'], [cap, '#34a845'], [stem, '#5a8f26']]);
}
// 实心树身：一层层带雪边的绿色树冠 + 树干 + 金色彩带，一眼就是圣诞树（炸开时缩进去）
const treeBody = (() => {
  const g = new THREE.Group(); treeGroup.add(g);
  const green = new THREE.Color('#145c33'), deep = new THREE.Color('#08321b'), snowC = new THREE.Color('#a9b8dc');
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0a3a1e, emissiveIntensity: 0.6, flatShading: true });
  const TIERS = 7;
  for (let k = 0; k < TIERS; k++) {
    const tb = (k / TIERS) * 0.9, tt = Math.min(1.02, tb + 0.3);
    const rb = R(tb) * 0.97 + 0.2, h = (tt - tb) * TREE_H;
    const geo = new THREE.ConeGeometry(rb, h, 44, 10, true);
    const P = geo.attributes.position, cols = new Float32Array(P.count * 3), c = new THREE.Color();
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      const v = (h / 2 - y) / h; // 0 顶 → 1 底
      const ang = Math.atan2(z, x);
      if (v > 0.99) { // 底边：一圈圈波浪 + 往下垂，像松针一簇簇
        const w = 1 + 0.09 * Math.cos(ang * 22 + k);
        P.setX(i, x * w); P.setZ(i, z * w); P.setY(i, y - 0.22 * (0.5 + 0.5 * Math.cos(ang * 22 + k)));
      }
      c.copy(deep).lerp(green, Math.min(1, v * 1.3));
      if (v > 0.9) c.lerp(snowC, (v - 0.9) / 0.1 * 0.85); // 边上积雪
      cols.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.position.y = TREE_Y0 + tb * TREE_H + h / 2; m.rotation.y = k * 0.7;
    g.add(m);
  }
  // 树干
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 1.3, 16), new THREE.MeshStandardMaterial({ color: 0x4a2a18, roughness: 0.9, emissive: 0x1a0c06, emissiveIntensity: 0.5 }));
  trunk.position.y = TREE_Y0 - 0.4 + 0.65; g.add(trunk);
  // 金色彩带：从下往上绕 5 圈，中间微微下垂
  const pts = [];
  for (let i = 0; i <= 400; i++) {
    const t = 0.04 + (i / 400) * 0.86, a = t * Math.PI * 2 * 5 + 0.6;
    const r = R(t) * 0.97 + 0.22;
    pts.push(new THREE.Vector3(Math.cos(a) * r, TREE_Y0 + t * TREE_H - 0.25 * Math.abs(Math.sin(a * 1.5)), Math.sin(a) * r));
  }
  const tinsel = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 600, 0.075, 6, false),
    new THREE.MeshStandardMaterial({ color: 0xffcf5a, metalness: 0.85, roughness: 0.25, emissive: 0x8a5a10, emissiveIntensity: 0.7 }));
  g.add(tinsel);
  return {
    update(mix) {
      const k = 1 - E.inOut(Math.min(1, mix * 1.5));
      g.scale.set(Math.max(0.001, k), Math.max(0.001, 0.3 + 0.7 * k), Math.max(0.001, k)); g.visible = k > 0.02;
    },
  };
})();

const ornaments = (() => {
  const items = [];
  const c = new THREE.Color();
  const sph = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshStandardMaterial({ metalness: 0.75, roughness: 0.22, envMapIntensity: 0.9 }), 70);
  const box = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ metalness: 0.4, roughness: 0.4, envMapIntensity: 0.8 }), 18);
  const egg = new THREE.InstancedMesh(eggplantGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.3, roughness: 0.18, envMapIntensity: 1.2 }), 24);
  const sockT = TX.sockTex(), caneT = TX.candyCaneTex();
  const flat = (t, n, col) => new THREE.InstancedMesh(new THREE.PlaneGeometry(t.image.width / t.image.height, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, color: col }), n);
  const sock = flat(sockT, 26, 0xe4e4e4), cane = flat(caneT, 10, 0xd0d0d0);
  const ballCols = ['#d4142f', '#ffcc4d', '#e8e8f0', '#1f8f4a', '#9e0b22', '#ffffff', '#ffb000'];
  const boxCols = ['#d4142f', '#1d7a3e', '#ffcc4d', '#ffffff', '#c0c6d0'];
  // hang：挂着不打转，只轻轻晃（茄子、袜子、拐杖糖）；面朝外
  const make = (mesh, n, o) => {
    for (let i = 0; i < n; i++) {
      const t = 1 - Math.sqrt(Math.random()) * 0.92;
      const a = Math.random() * Math.PI * 2, r = R(t) * rnd(o.rin ?? 0.85, o.rout ?? 1.02);
      const tree = new THREE.Vector3(Math.sin(a) * r, TREE_Y0 + t * TREE_H, Math.cos(a) * r);
      const sc = new THREE.Vector3(...scatterPoint(0.9));
      if (o.cols) mesh.setColorAt(i, c.set(pick(o.cols)));
      items.push({ mesh, i, tree, sc, s: rnd(...o.size), seed: Math.random(), hang: !!o.hang, yaw: a, tilt: rnd(-0.25, 0.25), rot: new THREE.Euler(rnd(0, 3), rnd(0, 3), rnd(0, 3)), spin: rnd(-1, 1) });
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    treeGroup.add(mesh);
  };
  make(sph, 70, { cols: ballCols, size: [0.11, 0.22] });
  make(box, 18, { cols: boxCols, size: [0.2, 0.3] });
  make(egg, 24, { size: [0.3, 0.38], hang: true, rout: 1.06 });
  make(sock, 26, { size: [1.1, 1.35], hang: true, rin: 1.02, rout: 1.1 }); // 耐克白袜，要大、要多
  make(cane, 10, { size: [0.7, 0.85], hang: true, rin: 1.02, rout: 1.06 });
  const meshes = [sph, box, egg, sock, cane];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sv = new THREE.Vector3(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  return {
    mats: [sph.material, box.material, egg.material],
    update(mix, time) {
      for (const it of items) {
        const d = it.seed * 0.4, k = THREE.MathUtils.smoothstep(mix, d, d + 0.6);
        p.lerpVectors(it.tree, it.sc, k);
        p.y += Math.sin(time * 0.6 + it.seed * 20) * 0.25 * k;
        if (it.hang) {
          e.set(0, it.yaw + time * 0.5 * k * it.spin, it.tilt + Math.sin(time * 1.4 + it.seed * 30) * 0.08);
          q.setFromEuler(e);
        } else {
          it.rot.x += 0.01 * it.spin; it.rot.y += 0.013 * it.spin; q.setFromEuler(it.rot);
        }
        sv.setScalar(it.s * (1 + 0.3 * k));
        m4.compose(p, q, sv); it.mesh.setMatrixAt(it.i, m4);
      }
      for (const m of meshes) m.instanceMatrix.needsUpdate = true;
    },
  };
})();

// ---------------- 树下的礼物堆 ----------------
const gifts = (() => {
  const g = new THREE.Group(); treeGroup.add(g);
  const defs = [['#c8102e', '#ffcc4d'], ['#1d7a3e', '#e3122e'], ['#e0b040', '#c8102e'], ['#2e7d6a', '#ffcc4d'], ['#1f3c88', '#dfe3ea'],
    ['#c8102e', '#ffffff'], ['#1d7a3e', '#ffcc4d'], ['#c0c6d0', '#c8102e'], ['#7a1fa2', '#ffcc4d'], ['#e3122e', '#1d7a3e']];
  const ground = TREE_Y0 - 0.4;
  defs.forEach(([bc, rc], i) => {
    const w = rnd(0.9, 1.6), h = rnd(0.7, 1.3), d = rnd(0.9, 1.5);
    const box = new THREE.Group();
    const bm = new THREE.MeshStandardMaterial({ color: bc, roughness: 0.45, metalness: 0.15, envMapIntensity: 0.7 });
    const rm = new THREE.MeshStandardMaterial({ color: rc, roughness: 0.3, metalness: 0.6, envMapIntensity: 1 });
    box.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bm));
    box.add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, h + 0.02, 0.16), rm));
    box.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, h + 0.02, d + 0.02), rm));
    for (const sgn of [-1, 1]) { // 蝴蝶结
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.06, 8, 18), rm);
      bow.position.set(sgn * 0.15, h / 2 + 0.12, 0); bow.rotation.set(0, Math.PI / 2, sgn * 0.6); box.add(bow);
    }
    const a = (i / defs.length) * Math.PI * 2 + rnd(-0.2, 0.2), r = rnd(4.6, 6.4);
    box.position.set(Math.cos(a) * r, ground + h / 2, Math.sin(a) * r); box.rotation.y = rnd(0, 3);
    box.userData = { y: ground + h / 2, seed: Math.random() };
    g.add(box);
  });
  return {
    update(mix, time) { // 炸开的时候礼物跳一跳
      for (const b of g.children) b.position.y = b.userData.y + Math.abs(Math.sin(time * 3 + b.userData.seed * 9)) * 0.5 * mix;
    },
  };
})();

// 树顶：金茄子 + 星芒
const topper = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.eggplantTopperTex(), transparent: true, depthWrite: false }));
topper.scale.set(3.4, 3.4 * 640 / 512, 1);
topper.position.set(0, TREE_Y0 + TREE_H + 1.3, 0);
scene.add(topper);

// ---------------- 照片 ----------------
const loader = new THREE.TextureLoader();
const cards = PHOTOS.map((def, i) => new Card(def, loader, i));
const tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpS = new THREE.Vector3(), tmpM = new THREE.Matrix4();
cards.forEach((card, i) => {
  const n = cards.length, t = i / (n - 1);
  const yy = -4.7 + t * 8.6, tt = (yy - TREE_Y0) / TREE_H;
  const a = i * 2.39996 + 0.4;
  const r = R(tt) + 0.75;
  card.treePos = new THREE.Vector3(Math.sin(a) * r, yy, Math.cos(a) * r);
  card.treeQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.12, a, rnd(-0.12, 0.12), 'YXZ'));
  card.treeScale = (1.15 - t * 0.25) * 1.4; // 树上的照片放大 1.4 倍
  const sa = (i / n) * Math.PI * 2;
  card.scPos = new THREE.Vector3(Math.sin(sa) * 9, Math.sin(sa * 3) * 2.2 + rnd(-0.6, 0.6), Math.cos(sa) * 9);
  // 竖屏画面窄：炸开时圈子收小，上下拉开成三层，免得卡片都飞出画面
  card.scPosTall = new THREE.Vector3(Math.sin(sa) * 5.2, ((i % 3) - 1) * 3.4 + Math.sin(sa * 2) * 0.8 + 0.6, Math.cos(sa) * 5.2);
  card.scScale = 2.3;
  card.seed = Math.random();
  card.group.position.copy(card.treePos); card.group.quaternion.copy(card.treeQuat); card.group.scale.setScalar(card.treeScale);
  treeGroup.add(card.group);
});

// ---------------- 状态 ----------------
const S = {
  mix: 0, mixTarget: 0, mode: 'tree', rotV: 0.12, rotTarget: 0.12, rot: 0,
  focus: null, focusT: 0, leaving: [], words: 'light', glow: 1, glowUntil: 0,
  dragging: false, lastX: 0, downX: 0, downY: 0, moved: 0,
};
function setMode(m) {
  if (S.mode === m) return;
  S.mode = m; S.mixTarget = m === 'scatter' ? 1 : 0;
  audio.whoosh(m === 'scatter');
  if (m === 'scatter') audio.play('ahh', 0.8); else audio.play('gulp', 0.8);
  updateButtons();
}

// 抓一张照片到面前
const dimMat = new THREE.MeshBasicMaterial({ color: 0x0a0208, transparent: true, opacity: 0, depthWrite: false, depthTest: false });
const dim = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), dimMat); dim.renderOrder = -1; overlay.add(dim);
function focusTarget(card) {
  const D = 7.5;
  const vh = 2 * D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), vw = vh * camera.aspect;
  const f = card.frameSize;
  const portrait = camera.aspect < 0.9; // 竖屏：卡片尽量撑满宽度，但上下给标题和按钮留位置
  const s = Math.min((vh * (portrait ? 0.62 : 0.7)) / f.h, (vw * (portrait ? 0.86 : 0.78)) / f.w);
  const dir = new THREE.Vector3(); camera.getWorldDirection(dir);
  const pos = camera.position.clone().addScaledVector(dir, D);
  pos.addScaledVector(camera.up, vh * (portrait ? -0.01 : 0.035));
  return { pos, quat: camera.quaternion.clone(), scale: s };
}
// 不重复：这一轮抓过的英雄先不再出现，15 张都抓过一遍才重新开始（新一轮的第一张也不会是刚放回去那张）
// 手势捏、点卡片、遥控器 OK 都按这个挑；数字键、= / - 是点名，照样能点到
const used = new Set();
const fresh = (c) => !used.has(c);
function markUsed(c) { used.add(c); if (cards.every(x => used.has(x))) { used.clear(); used.add(c); } }
// 挑离画面某个位置最近、这一轮还没抓过的一张（先挑朝向镜头的，没有再挑背面的）
function nearestFresh(score) {
  let best = null, bd = 1e9, back = null, bb = 1e9;
  for (const c of cards) {
    if (c.group.parent !== treeGroup || !fresh(c)) continue;
    c.group.getWorldPosition(tmpV);
    const facing = tmpV.clone().sub(camera.position).normalize().dot(new THREE.Vector3(0, 0, 1).applyQuaternion(c.group.getWorldQuaternion(tmpQ)));
    const z = tmpV.distanceTo(camera.position); tmpV.project(camera);
    const dd = score(tmpV, z);
    if (facing > 0.1) { if (dd < bb) { bb = dd; back = c; } continue; }
    if (dd < bd) { bd = dd; best = c; }
  }
  return best || back;
}
const nearNdc = (ndc) => (p) => Math.hypot(p.x - ndc.x, p.y - ndc.y) + (p.z > 0.999 ? 9 : 0);
function focus(card) {
  if (S.focus === card) { card.play(); return; }
  markUsed(card);
  if (S.focus) unfocus();
  S.leaving = S.leaving.filter(l => l.card !== card);
  card.group.updateWorldMatrix(true, false);
  card.group.matrixWorld.decompose(tmpV, tmpQ, tmpS);
  treeGroup.remove(card.group); overlay.add(card.group);
  card.group.position.copy(tmpV); card.group.quaternion.copy(tmpQ); card.group.scale.copy(tmpS);
  card.from = { pos: tmpV.clone(), quat: tmpQ.clone(), scale: tmpS.x };
  card.frameMat.color.setScalar(1); card.uniforms.uBright.value = 1;
  S.focus = card; S.focusT = 0; card.played = false;
  audio.bellUp?.();
  setHint(TV ? HINTS.tvFocus : TOUCH ? HINTS.touchFocus : HINTS.pinch);
}
function unfocus() {
  const card = S.focus; if (!card) return;
  S.focus = null; card.stop();
  card.group.updateWorldMatrix(true, false);
  card.group.matrixWorld.decompose(tmpV, tmpQ, tmpS);
  S.leaving.push({ card, t: 0, from: { pos: tmpV.clone(), quat: tmpQ.clone(), scale: tmpS.x } });
}

// 卡片在树上/散开时的位置（treeGroup 本地坐标）
const camQLocal = new THREE.Quaternion();
function slotLocal(card, time, out) {
  const d = card.seed * 0.3, k = E.inOut(THREE.MathUtils.smoothstep(S.mix, d, d + 0.7));
  out.pos.lerpVectors(card.treePos, camera.aspect < 0.9 ? card.scPosTall : card.scPos, k);
  out.pos.y += Math.sin(time * 0.8 + card.seed * 10) * (0.06 + 0.25 * k);
  // 散开时面向镜头
  treeGroup.getWorldQuaternion(camQLocal).invert().multiply(camera.quaternion);
  out.quat.copy(card.treeQuat).slerp(camQLocal, k);
  out.scale = THREE.MathUtils.lerp(card.treeScale, card.scScale, k);
  const w = ringW(card);
  if (w > 0) {
    ringPos(card.idx / cards.length, ringTmp);
    ringTmp.applyAxisAngle(Y_AXIS, -treeGroup.rotation.y); // 圈是固定在画面里的，换算回树的本地坐标
    out.pos.lerp(ringTmp, w); out.quat.slerp(camQLocal, w);
    out.scale = THREE.MathUtils.lerp(out.scale, camera.aspect < 0.9 ? 2.0 : 2.2, w);
  }
  return out;
}
const slot = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), scale: 1 };

// ---------------- 🤘 或食指画圈：所有英雄连成一圈绕着树飞 ----------------
const RING_DUR = 6.5, Y_AXIS = new THREE.Vector3(0, 1, 0), ringTmp = new THREE.Vector3();
cards.forEach((c, i) => { c.idx = i; });
function ringGo(dir = 1) {
  if (S.ring && S.ring.t < RING_DUR - 1.5) return;
  if (S.focus) unfocus();
  S.ring = { t: 0, dir };
  audio.whoosh(true); audio.play('oh-my-god', 0.9);
  if (audio.ctx && audio.sfxOn) { // 雪橇铃一串
    const t0 = audio.ctx.currentTime;
    for (let i = 0; i < 16; i++) audio.bell([1568, 1760, 2093, 2349][i % 4] * (i % 8 < 4 ? 1 : 1.122), t0 + 0.25 + i * 0.1, 0.06, 0.5);
  }
  setHint(HINTS.circle); showGesture('circle');
}
// 每张卡在圈里的程度 0~1：一张接一张飞进去，最后一张接一张飞回原位
function ringW(card) {
  if (!S.ring) return 0;
  const t = S.ring.t, i = card.idx, c01 = THREE.MathUtils.clamp;
  const kin = E.inOut(c01((t - i * 0.06) / 0.9, 0, 1));
  const kout = E.inOut(c01((t - (RING_DUR - 1.6) - i * 0.05) / 0.9, 0, 1));
  return kin * (1 - kout);
}
// 圈上的位置（画面坐标，不跟树转）：前低后高的斜圈，上下起伏像过山车，转 1.25 圈
function ringPos(u, out) {
  const r = S.ring, tall = camera.aspect < 0.9;
  const R = tall ? 5.6 : 8.6;
  const spin = -r.dir * Math.PI * 2 * 1.25 * E.inOut(THREE.MathUtils.clamp(r.t / RING_DUR, 0, 1)) - r.dir * r.t * 0.25;
  const a = u * Math.PI * 2 + spin;
  const rr = R * (1 + 0.06 * Math.sin(r.t * 2.2));
  out.set(Math.sin(a) * rr, (tall ? 0.9 : 0.9) - Math.cos(a) * rr * (tall ? 0.6 : 0.32) + Math.sin(a * 3 + r.t * 2.5) * 0.45, Math.cos(a) * rr);
  return out;
}
// 连成圈的金色光点（串在卡片中间）
const garland = (() => {
  const N = 260, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const m = new THREE.PointsMaterial({ map: TX.dotTex(), color: 0xffd27a, size: 0.32, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const p = new THREE.Points(g, m); p.frustumCulled = false; scene.add(p);
  return { N, g, m, p };
})();
function updateRing(dt, time) {
  if (!S.ring) { garland.m.opacity = 0; return; }
  S.ring.t += dt;
  if (S.ring.t > RING_DUR + 0.6) { S.ring = null; garland.m.opacity = 0; return; }
  const t = S.ring.t, c01 = THREE.MathUtils.clamp;
  garland.m.opacity = c01(t / 0.8, 0, 1) * (1 - c01((t - (RING_DUR - 1.2)) / 0.9, 0, 1)) * (0.75 + 0.25 * Math.sin(time * 9));
  const a = garland.g.attributes.position.array;
  for (let i = 0; i < garland.N; i++) { ringPos(i / garland.N, ringTmp); a[i * 3] = ringTmp.x; a[i * 3 + 1] = ringTmp.y; a[i * 3 + 2] = ringTmp.z; }
  garland.g.attributes.position.needsUpdate = true;
}

// ---------------- 音频、手势 ----------------
const audio = new Audio();
audio.bellUp = () => { if (!audio.ctx || !audio.sfxOn) return; const t = audio.ctx.currentTime; [1568, 2093, 2637].forEach((f, i) => audio.bell(f, t + i * 0.05, 0.12, 0.6)); };
// 名场面视频卡：原声开关跟「🔊 原声」走，播的时候音乐让一让
ACTS.clip.hooks = { sfxOn: () => audio.sfxOn, duck: (d) => audio.duck(d) };
const hands = new Hands($('#video'), $('#preview'));
hands.onGesture = (g) => {
  // 刚抓到照片的 1.5 秒里，手自然松开不算「张开手」
  if (S.focus && (g === 'open' || g === 'fist') && S.focusT < 1.5) { hands.stable = 'none'; return; }
  if (g === 'open') { if (S.focus) unfocus(); setMode('scatter'); setHint(HINTS.open); }
  else if (g === 'fist') { if (S.focus) unfocus(); setMode('tree'); setHint(HINTS.fist); }
  else if (g === 'pinch') { pinchPick(); }
  else if (g === 'victory') { letItSnow(); setHint(HINTS.victory); }
  else if (g === 'thumb') { lightsUp(); setHint(HINTS.thumb); }
  else if (g === 'rock') { ringGo(1); return; } // 🤘 比一下就连成一圈飞（比画圈好认）
  else if (g === 'none' && !hands.state.present) setHint(HINTS.noHand);
  showGesture(g);
};
hands.onCircle = (dir) => ringGo(dir);
function pinchPick() {
  const st = hands.state;
  if (S.focus) { S.focus.play(); return; }
  const ndc = new THREE.Vector2(st.px * 2 - 1, -(st.py * 2 - 1));
  const hit = raycastCard(ndc);
  if (hit && fresh(hit)) return focus(hit);
  // 没捏中，或捏中的是这一轮抓过的：换离手最近、还没抓过的那张
  const best = nearestFresh(nearNdc(ndc));
  if (best) focus(best);
}
const ray = new THREE.Raycaster();
function raycastCard(ndc) {
  ray.setFromCamera(ndc, camera);
  const objs = []; cards.forEach(c => { if (c.group.parent === treeGroup) objs.push(c.frame); });
  const hits = ray.intersectObjects(objs, false);
  return hits[0]?.object.userData.card || null;
}
function letItSnow() { snow.on = true; snow.until = performance.now() + 9000; updateButtons(); }
function lightsUp() {
  S.glowUntil = performance.now() + 3500;
  if (audio.ctx && audio.sfxOn) { const t = audio.ctx.currentTime; for (let i = 0; i < 10; i++) audio.bell(1046 * Math.pow(1.122, i % 8), t + i * 0.07, 0.15, 0.8); }
}

// ---------------- 界面 ----------------
function setWords(w) {
  S.words = w;
  cards.forEach(c => c.setCaption(c.def[w]));
  $('#title .t').textContent = TEXT[w].title; $('#title .s').textContent = TEXT[w].sub;
  updateButtons();
}
let hintTimer;
function setHint(h) { $('#hint').textContent = h; }
function showGesture(g) {
  const map = { open: '🖐', fist: '✊', pinch: '🤏', victory: '✌️', thumb: '👍', point: '☝️', rock: '🤘', circle: '🌀', none: '' };
  const el = $('#gest'); el.textContent = map[g] || ''; el.classList.toggle('on', !!map[g]);
}
function updateButtons() {
  $('#b-mode').innerHTML = S.mode === 'tree' ? '✨ 炸开' : '🎄 收回';
  $('#b-snow').classList.toggle('on', snow.on);
  $('#b-cam').classList.toggle('on', !!hands.camOn);
  $('#b-music').classList.toggle('on', audio.musicOn);
  $('#b-sfx').classList.toggle('on', audio.sfxOn);
  $('#b-words').innerHTML = S.words === 'light' ? '轻口' : '重口';
  $('#b-words').classList.toggle('heavy', S.words === 'heavy');
  $('#b-frame').classList.toggle('on', document.body.classList.contains('frame916'));
}
$('#b-mode').onclick = () => { if (S.focus) unfocus(); setMode(S.mode === 'tree' ? 'scatter' : 'tree'); };
$('#b-snow').onclick = () => { snow.on = !snow.on; snow.until = snow.on ? performance.now() + 1e9 : 0; updateButtons(); };
$('#b-music').onclick = () => { audio.setMusic(!audio.musicOn); updateButtons(); };
$('#b-sfx').onclick = () => { audio.sfxOn = !audio.sfxOn; cards.forEach(c => c.video && (c.video.muted = !audio.sfxOn)); updateButtons(); };
$('#b-words').onclick = () => setWords(S.words === 'light' ? 'heavy' : 'light');
$('#b-cam').onclick = () => toggleCam();
$('#b-frame').onclick = () => { // 竖屏框：记住选择，刷新后还是竖的
  const on = document.body.classList.toggle('frame916');
  try { localStorage.setItem('frame916', on ? '1' : ''); } catch (e) { /* 无痕模式存不了 */ }
  updateButtons();
};
try { if (localStorage.getItem('frame916')) document.body.classList.add('frame916'); } catch (e) { /* 无痕模式 */ }
$('#b-full').onclick = () => {
  const d = document, el = d.documentElement;
  if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  else (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el);
};
if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) $('#b-full').style.display = 'none'; // iPhone 不支持网页全屏
async function toggleCam() {
  if (hands.loading) return; // 正在开，别重复点
  if (hands.camOn) { hands.stop(); $('#cam').classList.remove('on'); setHint(HINTS.noCam); updateButtons(); return; }
  try {
    await hands.start((step) => {
      if (step === 'camera') setHint('浏览器会问能不能用摄像头，点「允许」');
      if (step === 'model') { $('#cam').classList.add('on'); setHint('摄像头开了，手势模型加载中…'); }
    });
    setHint(HINTS.noHand);
  } catch (e) {
    console.error(e);
    $('#cam').classList.remove('on');
    const n = e && e.name;
    setHint(n === 'NotAllowedError' ? '摄像头被拒绝了：点地址栏左边的图标，把摄像头改成「允许」再点一次'
      : n === 'NotFoundError' ? '没找到摄像头 · 鼠标照样能玩'
      : n === 'NotReadableError' ? '摄像头被别的软件占着（会议软件之类），关掉再试'
      : location.protocol === 'file:' ? '摄像头打不开：请用「双击打开.command」启动'
      : '手势模型加载失败 · 鼠标照样能玩');
  }
  updateButtons();
}
addEventListener('keydown', (e) => {
  unlockVideos();
  const back = e.key === 'Backspace' || e.key === 'GoBack' || e.key === 'BrowserBack' || e.keyCode === 461 || e.keyCode === 10009 || e.keyCode === 8;
  if (!$('#start').classList.contains('gone')) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#start').click(); } return; }
  if (e.key === 'Enter') { e.preventDefault(); if (S.focus) S.focus.play(); else grabFront(); return; } // 遥控器 OK：抓 / 重播
  if (back) { e.preventDefault(); unfocus(); return; } // 遥控器返回：放回去
  if (e.key === 'ArrowUp') { e.preventDefault(); $('#b-mode').click(); return; } // ↑ 炸开 / 收回
  if (e.key === 'ArrowDown') { e.preventDefault(); ringGo(1); return; } // ↓ 连成一圈飞
  if (S.focus && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); const i = cards.indexOf(S.focus); focus(cards[(i + (e.key === 'ArrowRight' ? 1 : -1) + cards.length) % cards.length]); return; } // 抓着的时候 ←→ 换人
  if (e.key === ' ') { e.preventDefault(); $('#b-mode').click(); }
  else if (e.key === 's' || e.key === 'S') $('#b-snow').click();
  else if (e.key === 'm' || e.key === 'M') $('#b-music').click();
  else if (e.key === 'l' || e.key === 'L') $('#b-words').click();
  else if (e.key === 'c' || e.key === 'C') $('#b-cam').click();
  else if (e.key === 'h' || e.key === 'H') document.body.classList.toggle('clean');
  else if (e.key === 'v' || e.key === 'V') $('#b-frame').click();
  else if (e.key === 'Escape') unfocus();
  else if (e.key === 'ArrowLeft') S.rot -= 0.4;
  else if (e.key === 'ArrowRight') S.rot += 0.4;
  else if (e.key === 't' || e.key === 'T') lightsUp();
  else if (e.key === 'r' || e.key === 'R') ringGo(e.shiftKey ? -1 : 1);
  else if (/^[0-9]$/.test(e.key)) { const i = (+e.key + 9) % 10; cards[i] && focus(cards[i]); }
  else if (e.key === '-' || e.key === '=') { const i = cards.indexOf(S.focus); const j = (i + (e.key === '=' ? 1 : -1) + cards.length) % cards.length; focus(cards[j]); }
});
// 鼠标 / 触屏
const cv = renderer.domElement;
const touches = new Map();
cv.addEventListener('pointerdown', (e) => { unlockVideos(); touches.set(e.pointerId, [e.clientX, e.clientY]); if (touches.size === 2) { S.pinch0 = { d: pinchDist(), dist: CAM.targetDist }; S.moved = 99; } S.dragging = true; S.lastX = e.clientX; S.downX = e.clientX; S.downY = e.clientY; S.moved = 0; cv.setPointerCapture(e.pointerId); });
function pinchDist() { const [a, b] = [...touches.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; }
cv.addEventListener('pointermove', (e) => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, [e.clientX, e.clientY]);
  if (touches.size >= 2 && S.pinch0) { CAM.targetDist = THREE.MathUtils.clamp(S.pinch0.dist * S.pinch0.d / pinchDist(), 12, 32); return; } // 两指捏合缩放
  if (!S.dragging) return;
  const dx = e.clientX - S.lastX; S.lastX = e.clientX; S.moved += Math.abs(dx);
  S.rot += dx * 0.006; S.rotV = dx * 0.35;
});
const touchEnd = (e) => { touches.delete(e.pointerId); if (touches.size < 2) S.pinch0 = null; };
cv.addEventListener('pointercancel', (e) => { touchEnd(e); S.dragging = false; });
cv.addEventListener('pointerup', (e) => {
  touchEnd(e); if (touches.size) return;
  S.dragging = false;
  if (S.moved < 6 && Math.hypot(e.clientX - S.downX, e.clientY - S.downY) < 6) {
    const rc = cv.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rc.left) / rc.width) * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1);
    if (S.focus) {
      ray.setFromCamera(ndc, camera);
      const h = ray.intersectObjects([S.focus.frame, S.focus.photo], false);
      if (h.length) S.focus.play(); else unfocus();
    } else {
      const c = raycastCard(ndc); if (c) { const f = fresh(c) ? c : nearestFresh(nearNdc(ndc)); if (f) focus(f); } // 点到这一轮抓过的，换旁边没抓过的
    }
  }
});
cv.addEventListener('wheel', (e) => { CAM.targetDist = THREE.MathUtils.clamp(CAM.targetDist + e.deltaY * 0.01, 12, 32); }, { passive: true });
// iPhone 的 Safari 只让「手点过之后」的视频出声：第一次碰屏幕 / 按键时把每段视频都点一下（马上停），之后抓卡就能带原声
let unlocked = false;
function unlockVideos() {
  if (unlocked) return; unlocked = true;
  for (const c of cards) { const v = c.video; if (!v) continue; v.muted = false; const p = v.play(); v.pause(); p?.catch?.(() => {}); }
}
// 电视遥控器 / 键盘：抓离画面中间最近的一张
function grabFront() {
  const best = nearestFresh((p, z) => Math.hypot(p.x * 0.6, p.y) + z * 0.02);
  if (best) focus(best);
}
function onResize() { // 窗口变了、切了竖屏框都会到这
  view.w = app.clientWidth; view.h = app.clientHeight;
  renderer.setSize(view.w, view.h); composer.setSize(view.w, view.h);
  camera.aspect = view.w / view.h; camera.updateProjectionMatrix(); placeCamera();
  document.body.classList.toggle('portrait', camera.aspect < 0.9);
}
new ResizeObserver(onResize).observe(app);
onResize();

// ---------------- 主循环 ----------------
const clock = new THREE.Clock();
const sound = (n) => audio.play(n);
let simTime = 0;
function loop() {
  frame(Math.min(clock.getDelta(), 0.05), true);
  requestAnimationFrame(loop);
}
function frame(dt, render) {
  simTime += dt; const time = simTime;
  hands.tick();
  // 手的左右位置 → 转圈
  // 手放在画面偏左 / 偏右 → 树往那边转，越靠边越快；手回到中间就慢慢停回自己慢转
  // 手掌往前推（离镜头近，手在画面里变大）→ 放大；往后收 → 缩小；手不动就停在那
  if (hands.running && hands.state.present && !S.focus && hands.state.size > 0) {
    if (!S.zoomBase) S.zoomBase = { size: hands.state.size, dist: CAM.targetDist };
    const r = hands.state.size / S.zoomBase.size, dz = 0.08; // 前后 8% 以内算手抖，不动
    const rr = r > 1 + dz ? r - dz : r < 1 - dz ? r + dz : 1;
    CAM.targetDist = THREE.MathUtils.clamp(S.zoomBase.dist / Math.pow(rr, 2.2), 12, 32);
  } else S.zoomBase = null;
  if (hands.running && hands.state.present && !S.focus) {
    const off = hands.state.x - 0.5;
    S.rotTarget = Math.abs(off) > 0.08 ? (off - Math.sign(off) * 0.08) * 3.84 : 0.06; // 最初是 3.2，他要快 1.2 倍
  } else S.rotTarget = S.mode === 'tree' ? 0.12 : 0.05;
  if (!S.dragging) S.rotV += (S.rotTarget - S.rotV) * Math.min(1, dt * 2.5);
  S.rot += S.rotV * dt * (S.focus ? 0.2 : 1);
  treeGroup.rotation.y = S.rot;

  S.mix += (S.mixTarget - S.mix) * Math.min(1, dt * 1.6);
  treeMat.uniforms.uMix.value = S.mix; treeMat.uniforms.uTime.value = time;
  const glowK = performance.now() < S.glowUntil ? 1 : 0;
  S.glow += ((1 + glowK * 0.6) - S.glow) * Math.min(1, dt * 4);
  treeMat.uniforms.uGlow.value = S.glow;
  bloom.strength = 0.7 + (S.glow - 1) * 1.2;
  ornaments.update(S.mix, time); gifts.update(S.mix, time); treeBody.update(S.mix);
  bulbMat.uniforms.uMix.value = S.mix; bulbMat.uniforms.uTime.value = time; bulbMat.uniforms.uGlow.value = S.glow;
  ornaments.mats.forEach(m => m.emissiveIntensity = glowK);
  topper.position.y = THREE.MathUtils.lerp(TREE_Y0 + TREE_H + 1.3, TREE_Y0 + TREE_H + 2.9, S.mix) + Math.sin(time * 1.2) * 0.12;
  topper.material.rotation = Math.sin(time * 0.9) * 0.08;
  groundMat.opacity = 0.9 * (1 - S.mix * 0.6);

  // 雪
  if (snow.on && performance.now() > snow.until) { snow.on = false; updateButtons(); }
  snow.m.opacity += ((snow.on ? 1 : 0.5) - snow.m.opacity) * Math.min(1, dt * 2);
  snow.m.size += ((snow.on ? 0.2 : 0.15) - snow.m.size) * Math.min(1, dt * 2);
  {
    const p = snow.g.attributes.position.array, sp = snow.on ? 1.7 : 1;
    for (let i = 0; i < snow.vel.length; i++) {
      p[i * 3 + 1] -= snow.vel[i] * dt * sp; p[i * 3] += Math.sin(time + i) * 0.004;
      if (p[i * 3 + 1] < -13) p[i * 3 + 1] = 17;
    }
    snow.g.attributes.position.needsUpdate = true;
  }

  updateRing(dt, time);
  scenery.update(dt, time);
  // 卡片
  for (const c of cards) {
    if (c.group.parent === treeGroup) {
      slotLocal(c, time, slot);
      c.group.position.copy(slot.pos); c.group.quaternion.copy(slot.quat); c.group.scale.setScalar(slot.scale);
      c.inner.rotation.z = Math.sin(time * 1.3 + c.seed * 9) * 0.05 * (1 - S.mix);
    }
    c.update(dt, time, sound);
  }
  // 抓到面前的那张
  if (S.focus) {
    const c = S.focus; S.focusT += dt;
    const k = E.out(E.seg(S.focusT, 0, 0.75));
    const tg = focusTarget(c);
    c.group.position.lerpVectors(c.from.pos, tg.pos, k);
    c.group.quaternion.slerpQuaternions(c.from.quat, tg.quat, k);
    c.group.scale.setScalar(THREE.MathUtils.lerp(c.from.scale, tg.scale, E.back(E.seg(S.focusT, 0, 0.75))));
    c.inner.rotation.set(0, (1 - k) * Math.PI * 2, (1 - k) * 0.3);
    if (S.focusT > 0.65 && !c.played) { c.played = true; c.play(); }
  }
  dimMat.opacity += ((S.focus ? 0.62 : 0) - dimMat.opacity) * Math.min(1, dt * 5);
  { // 暗幕贴在镜头前
    const D = 12; const vh = 2 * D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    dim.position.copy(camera.position).addScaledVector(camera.getWorldDirection(tmpV), D);
    dim.quaternion.copy(camera.quaternion); dim.scale.set(vh * camera.aspect * 1.2, vh * 1.2, 1);
  }
  // 放回树上的
  for (let i = S.leaving.length - 1; i >= 0; i--) {
    const L = S.leaving[i]; L.t += dt;
    const k = E.inOut(E.seg(L.t, 0, 0.7));
    slotLocal(L.card, time, slot);
    tmpM.compose(slot.pos, slot.quat, tmpS.setScalar(slot.scale)).premultiply(treeGroup.matrixWorld);
    const to = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), s: new THREE.Vector3() };
    tmpM.decompose(to.pos, to.quat, to.s);
    const g = L.card.group;
    g.position.lerpVectors(L.from.pos, to.pos, k); g.quaternion.slerpQuaternions(L.from.quat, to.quat, k); g.scale.setScalar(THREE.MathUtils.lerp(L.from.scale, to.s.x, k));
    if (L.t >= 0.7) { overlay.remove(g); treeGroup.add(g); L.card.frameMat.color.setScalar(0.66); L.card.uniforms.uBright.value = 0.8; L.card.inner.rotation.set(0, 0, 0); S.leaving.splice(i, 1); }
  }

  CAM.dist += (CAM.targetDist - CAM.dist) * Math.min(1, dt * 4);
  placeCamera();
  treeGroup.updateMatrixWorld();

  if (!render) return;
  composer.render();
  renderer.autoClear = false; renderer.clearDepth(); renderer.render(overlay, camera); renderer.autoClear = true;
}

// ---------------- 启动 ----------------
// 本地打开（localhost）是他自己录屏用的，不显示水印
if (['localhost', '127.0.0.1'].includes(location.hostname)) document.body.classList.add('local');
const SFX = [...new Set(PHOTOS.map(p => p.sfx).filter(Boolean).concat(['ahh', 'gulp', 'jingle-horny-A'], EXTRA_SFX))];
setWords('light');
setHint(HINTS.noCam);
updateButtons();
loader.manager.onLoad = () => $('#loading').classList.add('done');
setTimeout(() => $('#loading').classList.add('done'), 6000);
requestAnimationFrame(loop);
$('#start').onclick = async () => {
  $('#start').classList.add('gone');
  unlockVideos();
  if (TV) setHint(HINTS.tv); else if (TOUCH) setHint(HINTS.touch);
  hands.preload().catch((e) => console.warn('手势模型预加载失败', e));
  await audio.init(SFX); audio.resume();
  updateButtons();
};

// 调试用：在控制台 __app.focus(0) / __app.gesture('open')
// __app.peek(第几张, 第几秒)：把那张卡抓到面前，视频停在那一秒（检查圣诞帽用）
async function peek(i, t = 0) {
  $('#start').classList.add('gone');
  focus(cards[i]); window.__app.advance(1.0);
  const v = cards[i].video;
  if (v) { v.pause(); v.currentTime = t; await new Promise(r => v.addEventListener('seeked', r, { once: true })); }
  window.__app.advance(0.4);
}
window.__app = { pinchPick, grabFront, used, scenery, ringGo, peek, hands, CAM, advance: (sec) => { const n = Math.round(sec * 30); for (let i = 0; i < n; i++) frame(1 / 30, i === n - 1); }, focus: (i) => focus(cards[i]), unfocus, setMode, gesture: (g) => hands.onGesture(g), cards, S, setWords, lightsUp, letItSnow };
