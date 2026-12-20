// 圣诞夜背景：雪地、远山、小镇房子（窗户亮灯）、挂灯的松树、月亮、金色星星、天上飞过的麋鹿雪橇
// 全部用 canvas 现画，不用额外图片
import * as THREE from 'three';

const GROUND_Y = -6.45;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];

function canvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function tex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// 小灯泡（带光晕）
function bulb(g, x, y, r, color) {
  g.save();
  g.shadowColor = color; g.shadowBlur = r * 4;
  g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(x - r * 0.25, y - r * 0.25, r * 0.4, 0, 7); g.fill();
  g.restore();
}
const LIGHTS = ['#ffd27a', '#ff4d5e', '#6fe08f', '#7ab8ff', '#ff8fd0', '#ffe9b0'];

// ---------- 小房子 ----------
function houseTex(kind, wall) {
  const W = 320, H = 340;
  const [c, g] = canvas(W, H);
  const base = H - 14;
  const win = (x, y, w, h) => {
    g.save();
    g.shadowColor = '#ffb347'; g.shadowBlur = 26;
    const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, '#fff1b8'); gr.addColorStop(1, '#ffb347');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.restore();
    g.strokeStyle = 'rgba(60,30,20,0.85)'; g.lineWidth = 3;
    g.strokeRect(x, y, w, h); g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke();
    // 窗台上的雪
    g.fillStyle = '#c9d6f2'; g.beginPath(); g.ellipse(x + w / 2, y + h + 2, w / 2 + 5, 5, 0, 0, 7); g.fill();
  };
  const door = (x, w, h) => {
    g.fillStyle = '#3a1f1a'; g.beginPath(); g.moveTo(x, base); g.lineTo(x, base - h + w / 2); g.arc(x + w / 2, base - h + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, base); g.fill();
    // 门上的花环
    g.strokeStyle = '#2f8a4a'; g.lineWidth = 7; g.beginPath(); g.arc(x + w / 2, base - h + w * 0.75, w * 0.26, 0, 7); g.stroke();
    g.fillStyle = '#e0283c'; g.beginPath(); g.arc(x + w / 2, base - h + w * 0.75 + w * 0.26, 5, 0, 7); g.fill();
    g.save(); g.shadowColor = '#ffb347'; g.shadowBlur = 18; g.fillStyle = '#ffcf70'; g.fillRect(x + w / 2 - 2, base - h - 14, 4, 6); g.restore();
  };
  // 屋顶 + 雪 + 屋檐彩灯
  const roof = (pts, snowT = 16) => {
    g.fillStyle = '#2a2233'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill();
    g.save(); g.lineJoin = 'round'; g.strokeStyle = '#dbe5fb'; g.lineWidth = snowT;
    g.beginPath(); pts.slice(0, -1).forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.restore();
    // 冰柱
    const [a, , b] = [pts[0], 0, pts[pts.length - 1]];
    g.fillStyle = '#e8f0ff';
    for (let x = Math.min(a[0], b[0]) + 8; x < Math.max(a[0], b[0]) - 6; x += rnd(10, 18)) {
      const y = a[1] + 6, l = rnd(6, 18);
      g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + 3, y); g.lineTo(x, y + l); g.fill();
    }
    // 屋檐彩灯
    const p0 = pts[0], p1 = pts[1], p2 = pts[2] || pts[1];
    const N = 9;
    for (let i = 0; i <= N; i++) {
      const t = i / N, seg = t < 0.5 ? [p0, p1, t * 2] : [p1, p2, (t - 0.5) * 2];
      const x = seg[0][0] + (seg[1][0] - seg[0][0]) * seg[2], y = seg[0][1] + (seg[1][1] - seg[0][1]) * seg[2] + 10;
      bulb(g, x, y, 4, LIGHTS[i % LIGHTS.length]);
    }
  };
  const wallRect = (x, y, w, h) => {
    const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, wall); gr.addColorStop(1, shade(wall, -0.25));
    g.fillStyle = gr; g.fillRect(x, y, w, h);
  };
  if (kind === 0) { // 小木屋：人字顶 + 烟囱
    g.fillStyle = '#3b2b30'; g.fillRect(205, 70, 28, 70);
    g.fillStyle = '#dbe5fb'; g.fillRect(201, 64, 36, 12);
    wallRect(50, 150, 220, base - 150);
    roof([[30, 160], [160, 52], [290, 160]]);
    win(78, 190, 54, 52); win(188, 190, 54, 52); door(138, 44, 84);
  } else if (kind === 1) { // 高瘦的房子：尖顶 + 三扇窗
    wallRect(85, 110, 150, base - 110);
    roof([[68, 120], [160, 18], [252, 120]], 14);
    win(137, 62, 46, 38);
    win(105, 150, 40, 48); win(175, 150, 40, 48);
    win(105, 228, 40, 44); door(175, 40, 74);
  } else { // 宽房子：两个山墙
    wallRect(24, 160, 272, base - 160);
    roof([[14, 168], [90, 82], [166, 168]], 14);
    roof([[150, 168], [226, 92], [302, 168]], 14);
    win(54, 192, 48, 46); win(206, 192, 48, 46); win(124, 250, 36, 30); door(176, 38, 70);
  }
  // 门前的雪堆
  g.fillStyle = '#c3d1f0';
  g.beginPath(); g.moveTo(0, H); g.quadraticCurveTo(60, base - 14, 160, base - 4); g.quadraticCurveTo(260, base - 16, W, H); g.fill();
  return tex(c);
}
function shade(hex, k) {
  const c = new THREE.Color(hex); const hsl = {}; c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.max(0, Math.min(1, hsl.l * (1 + k)))); return '#' + c.getHexString();
}

// ---------- 挂灯的松树 ----------
function pineTex(seed = 0) {
  const W = 256, H = 460;
  const [c, g] = canvas(W, H);
  g.fillStyle = '#3a2418'; g.fillRect(W / 2 - 12, H - 60, 24, 50);
  const tiers = 5, top = 40, bot = H - 50;
  const tierPts = [];
  for (let i = 0; i < tiers; i++) {
    const t0 = i / tiers, t1 = (i + 1.35) / tiers;
    const y0 = top + (bot - top) * t0, y1 = Math.min(bot, top + (bot - top) * t1);
    const hw = 24 + (W / 2 - 14) * ((i + 1) / tiers);
    const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#1f6a45'); gr.addColorStop(1, '#0d3a27');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(W / 2, y0 - 14);
    const n = 7;
    for (let k = 0; k <= n; k++) { const x = W / 2 + hw - (2 * hw * k) / n, y = y1 + (k % 2 ? -10 : 0); g.lineTo(x, y); }
    g.closePath(); g.fill();
    // 雪
    g.strokeStyle = '#dbe5fb'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); for (let k = 0; k <= n; k++) { const x = W / 2 + hw - (2 * hw * k) / n, y = y1 + (k % 2 ? -10 : 0); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    tierPts.push([y0, y1, hw]);
  }
  // 彩灯：斜着绕几圈
  const rand = mulberry(seed + 1);
  for (let i = 0; i < 46; i++) {
    const t = i / 46, y = top + 20 + (bot - top - 40) * t;
    const hw = 20 + (W / 2 - 24) * t;
    const x = W / 2 + Math.sin(t * Math.PI * 7 + seed) * hw * 0.85;
    bulb(g, x, y, 4.5, LIGHTS[(rand() * LIGHTS.length) | 0]);
  }
  // 顶上的星星
  g.save(); g.shadowColor = '#ffd27a'; g.shadowBlur = 20; g.fillStyle = '#ffd27a'; starPath(g, W / 2, top - 12, 18, 8, 5); g.fill(); g.restore();
  return tex(c);
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function starPath(g, x, y, R, r, n) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n, rr = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath();
}

// ---------- 远山 ----------
function mountainTex() {
  const W = 2048, H = 512;
  const [c, g] = canvas(W, H);
  const range = (seed, baseY, amp, col, cap, n) => {
    const rand = mulberry(seed);
    const pts = []; let x = -40;
    while (x < W + 80) { pts.push([x, baseY - amp * (0.35 + rand() * 0.65)]); x += W / n * (0.6 + rand() * 0.8); }
    g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
    pts.forEach(([px, py], i) => { if (!i) g.lineTo(px, py); else { const [qx, qy] = pts[i - 1]; g.lineTo((qx + px) / 2, Math.max(qy, py) + amp * 0.35 * rand()); g.lineTo(px, py); } });
    g.lineTo(W, H); g.closePath(); g.fill();
    // 雪顶
    g.fillStyle = cap;
    pts.forEach(([px, py]) => { const s = amp * 0.22; g.beginPath(); g.moveTo(px, py); g.lineTo(px - s * 0.9, py + s); g.lineTo(px - s * 0.3, py + s * 0.8); g.lineTo(px, py + s * 1.1); g.lineTo(px + s * 0.4, py + s * 0.75); g.lineTo(px + s * 0.9, py + s); g.closePath(); g.fill(); });
  };
  range(7, 330, 230, '#1c2452', 'rgba(120,135,185,0.6)', 9);
  range(11, 400, 170, '#141b40', 'rgba(105,120,170,0.55)', 13);
  // 山脚的雾
  const fog = g.createLinearGradient(0, 330, 0, H); fog.addColorStop(0, 'rgba(40,36,86,0)'); fog.addColorStop(1, 'rgba(22,28,62,1)');
  g.fillStyle = fog; g.fillRect(0, 330, W, H - 330);
  return tex(c);
}

// ---------- 雪地 ----------
function groundTex() {
  const W = 1024, H = 1024;
  const [c, g] = canvas(W, H);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#161c3e'); gr.addColorStop(0.55, '#1c2550'); gr.addColorStop(1, '#253264');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // 树底下的暖光
  g.save(); g.translate(W / 2, H * 0.864); g.scale(1, 1.35);
  const wg = g.createRadialGradient(0, 0, 0, 0, 0, 90); wg.addColorStop(0, 'rgba(255,190,120,0.45)'); wg.addColorStop(1, 'rgba(255,190,120,0)');
  g.fillStyle = wg; g.fillRect(-200, -200, 400, 400); g.restore();
  // 雪地上闪闪的冰晶
  for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(220,232,255,${rnd(0.06, 0.25)})`; g.fillRect(rnd(0, W), rnd(0, H), 1.4, 1.4); }
  const t = tex(c); return t;
}

// ---------- 月亮 ----------
function moonTex() {
  const S = 512; const [c, g] = canvas(S, S);
  const gr = g.createRadialGradient(S * 0.42, S * 0.4, 10, S / 2, S / 2, S * 0.45);
  gr.addColorStop(0, '#fffbe8'); gr.addColorStop(0.7, '#fbeec0'); gr.addColorStop(1, '#f0d890');
  g.save(); g.shadowColor = 'rgba(255,236,170,0.9)'; g.shadowBlur = 40; g.fillStyle = gr; g.beginPath(); g.arc(S / 2, S / 2, S * 0.4, 0, 7); g.fill(); g.restore();
  g.save(); g.beginPath(); g.arc(S / 2, S / 2, S * 0.4, 0, 7); g.clip();
  const rand = mulberry(3);
  for (let i = 0; i < 14; i++) {
    const x = S * (0.2 + rand() * 0.6), y = S * (0.2 + rand() * 0.6), r = S * (0.02 + rand() * 0.06);
    g.fillStyle = 'rgba(205,180,120,0.35)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,250,230,0.35)'; g.beginPath(); g.arc(x - r * 0.2, y - r * 0.2, r * 0.7, 0, 7); g.fill();
  }
  g.restore();
  return tex(c);
}
function haloTex() {
  const S = 256; const [c, g] = canvas(S, S);
  const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, 'rgba(255,240,200,0.9)'); gr.addColorStop(0.3, 'rgba(255,225,170,0.35)'); gr.addColorStop(1, 'rgba(255,220,160,0)');
  g.fillStyle = gr; g.fillRect(0, 0, S, S); return tex(c);
}
// ---------- 金色四角星 ----------
function sparkTex() {
  const S = 128; const [c, g] = canvas(S, S);
  const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, 'rgba(255,240,190,0.9)'); gr.addColorStop(0.25, 'rgba(255,210,122,0.3)'); gr.addColorStop(1, 'rgba(255,210,122,0)');
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  g.fillStyle = '#ffe2a0';
  g.beginPath(); const m = S / 2;
  g.moveTo(m, 4); g.quadraticCurveTo(m + 6, m - 6, S - 4, m); g.quadraticCurveTo(m + 6, m + 6, m, S - 4); g.quadraticCurveTo(m - 6, m + 6, 4, m); g.quadraticCurveTo(m - 6, m - 6, m, 4); g.fill();
  return tex(c);
}

// ---------- 麋鹿拉雪橇（金色剪影，朝右飞） ----------
function sleighTex(flip) {
  const W = 1400, H = 420;
  const [c, g] = canvas(W, H);
  if (flip) { g.translate(W, 0); g.scale(-1, 1); }
  const gold = (y0, y1) => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#fff0b8'); gr.addColorStop(0.5, '#ffd27a'); gr.addColorStop(1, '#e0a63a'); return gr; };
  g.shadowColor = 'rgba(255,200,110,0.95)'; g.shadowBlur = 22;
  // 缰绳
  const deer = [[1210, 205], [990, 225], [770, 210]];
  g.strokeStyle = '#ffd27a'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(520, 250); deer.slice().reverse().forEach(([x, y]) => g.lineTo(x + 50, y - 30)); g.stroke();
  // 麋鹿
  deer.forEach(([x, y], i) => reindeer(g, x, y, 1.12, gold, i));
  // 雪橇
  g.fillStyle = gold(200, 330);
  g.beginPath();
  g.moveTo(250, 220); g.lineTo(520, 220); g.quadraticCurveTo(560, 220, 560, 180); g.quadraticCurveTo(600, 175, 590, 225);
  g.quadraticCurveTo(580, 300, 470, 305); g.lineTo(290, 305); g.quadraticCurveTo(230, 300, 240, 250); g.closePath(); g.fill();
  // 雪橇上的卷花
  g.strokeStyle = '#fff5d0'; g.lineWidth = 5; g.beginPath(); g.arc(300, 262, 22, 0.5, 5.5); g.stroke(); g.beginPath(); g.arc(470, 262, 18, -2.4, 2.6); g.stroke();
  // 滑板
  g.strokeStyle = gold(300, 350); g.lineWidth = 9; g.lineCap = 'round';
  g.beginPath(); g.moveTo(230, 340); g.lineTo(560, 340); g.quadraticCurveTo(630, 340, 625, 300); g.quadraticCurveTo(620, 272, 598, 285); g.stroke();
  g.lineWidth = 7; [300, 400, 500].forEach(x => { g.beginPath(); g.moveTo(x, 305); g.lineTo(x - 10, 340); g.stroke(); });
  // 圣诞老人
  g.fillStyle = gold(110, 230);
  g.beginPath(); g.ellipse(430, 190, 58, 48, 0, 0, 7); g.fill(); // 身子
  g.beginPath(); g.arc(452, 128, 30, 0, 7); g.fill(); // 头
  g.beginPath(); g.moveTo(425, 115); g.quadraticCurveTo(440, 60, 400, 52); g.quadraticCurveTo(450, 70, 482, 112); g.closePath(); g.fill(); // 帽子
  g.fillStyle = '#fff8e0'; g.beginPath(); g.arc(398, 54, 11, 0, 7); g.fill();
  g.fillRect(420, 108, 66, 12);
  g.beginPath(); g.moveTo(452, 140); g.quadraticCurveTo(486, 150, 470, 190); g.quadraticCurveTo(450, 170, 440, 150); g.fill(); // 胡子
  g.strokeStyle = '#ffd27a'; g.lineWidth = 10; g.beginPath(); g.moveTo(470, 185); g.quadraticCurveTo(510, 200, 530, 245); g.stroke(); // 手拉缰绳
  // 礼物袋
  g.fillStyle = gold(100, 230);
  g.beginPath(); g.moveTo(290, 222); g.quadraticCurveTo(250, 150, 300, 110); g.quadraticCurveTo(350, 85, 370, 135); g.quadraticCurveTo(395, 190, 370, 222); g.closePath(); g.fill();
  g.fillStyle = '#e0283c'; g.fillRect(322, 100, 20, 12);
  return tex(c);
}
function reindeer(g, x, y, s, gold, k) {
  g.save(); g.translate(x, y); g.scale(s, s);
  const ph = k * 0.7;
  g.fillStyle = gold(-110, 60); g.strokeStyle = gold(-110, 60);
  g.beginPath(); g.ellipse(0, 0, 58, 24, -0.08, 0, 7); g.fill(); // 身子
  g.beginPath(); g.moveTo(32, -14); g.lineTo(62, -62); g.lineTo(80, -56); g.lineTo(52, 4); g.closePath(); g.fill(); // 脖子
  g.beginPath(); g.ellipse(84, -66, 22, 12, 0.35, 0, 7); g.fill(); // 头
  g.beginPath(); g.ellipse(103, -56, 7, 6, 0, 0, 7); g.fill();
  g.beginPath(); g.moveTo(70, -76); g.lineTo(60, -92); g.lineTo(80, -80); g.fill(); // 耳朵
  // 鹿角
  g.lineCap = 'round'; g.lineWidth = 6;
  const antler = (ox, sc) => {
    g.beginPath(); g.moveTo(78, -76); g.quadraticCurveTo(70 + ox, -120, 46 + ox, -134 * sc); g.stroke();
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(72 + ox * 0.5, -104); g.lineTo(88 + ox, -122 * sc); g.stroke();
    g.beginPath(); g.moveTo(62 + ox * 0.8, -120); g.lineTo(70 + ox, -142 * sc); g.stroke();
    g.beginPath(); g.moveTo(74 + ox * 0.3, -92); g.lineTo(58 + ox, -100); g.stroke();
    g.lineWidth = 6;
  };
  antler(0, 1); antler(-14, 0.92);
  // 飞奔的腿：前腿往前伸，后腿往后蹬
  g.lineWidth = 9;
  const leg = (sx, sy, mx, my, ex, ey) => { g.beginPath(); g.moveTo(sx, sy); g.lineTo(mx, my); g.lineTo(ex, ey); g.stroke(); };
  leg(38, 10, 68, 22 + Math.sin(ph) * 4, 88, 12);
  leg(30, 14, 56, 36, 72, 30);
  leg(-40, 8, -70, 26, -94, 22 + Math.sin(ph) * 4);
  leg(-34, 14, -58, 40, -80, 40);
  // 尾巴
  g.beginPath(); g.ellipse(-60, -10, 10, 6, -0.5, 0, 7); g.fill();
  // 鲁道夫的红鼻子（领头那只）
  if (k === 0) { g.shadowColor = '#ff3344'; g.shadowBlur = 24; g.fillStyle = '#ff3344'; g.beginPath(); g.arc(110, -56, 7, 0, 7); g.fill(); }
  g.restore();
}

// ================== 搭场景 ==================
export function buildScenery(scene, camera, dotTex) {
  const root = new THREE.Group(); scene.add(root);
  const plane = (t, w, h, opts = {}) => {
    const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
    const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, color: opts.color ?? 0xffffff, fog: false });
    const mesh = new THREE.Mesh(geo, m); return mesh;
  };

  // 雪地
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 220), new THREE.MeshBasicMaterial({ map: groundTex() }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, GROUND_Y, -80); ground.renderOrder = -10; root.add(ground);

  // 远山
  const mt = plane(mountainTex(), 520, 64); mt.position.set(0, GROUND_Y - 14, -170); mt.renderOrder = -12;
  mt.material.depthWrite = true; mt.material.alphaTest = 0.5; root.add(mt); // 写深度：后面的星星被山挡住

  // 房子和松树（远的先画）
  const walls = ['#6b2f35', '#2e3d6b', '#4f2f5a', '#2a4a40', '#6a4a2e', '#7a3a2a'];
  const houseT = [];
  for (let i = 0; i < 9; i++) houseT.push(houseTex(i % 3, walls[i % walls.length]));
  const pineT = [pineTex(1), pineTex(2), pineTex(3)];
  const items = [];
  const put = (t, w, h, x, z, dim = 1) => {
    const m = plane(t, w, h, { color: new THREE.Color().setScalar(dim) }); m.position.set(x, GROUND_Y - 0.15, z); root.add(m); items.push(m); return m;
  };
  // 后排小房子（远，暗一点）
  const rand = mulberry(42);
  for (let i = 0; i < 16; i++) {
    const x = -60 + i * 8 + (rand() - 0.5) * 4, z = -46 - rand() * 10, s = 3.6 + rand() * 1.4;
    if (Math.abs(x) < 6) continue;
    put(houseT[i % houseT.length], s, s * 340 / 320, x, z, 0.78);
    if (rand() < 0.7) { const ps = 4 + rand() * 3; put(pick(pineT), ps * 256 / 460, ps, x + s * 0.6 + 1, z + 1.5, 0.8); }
  }
  // 中排
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1, k = (i >> 1);
    const x = side * (8 + k * 6.2 + rand() * 2), z = -24 - rand() * 8, s = 3.8 + rand() * 1.2;
    put(houseT[(i + 3) % houseT.length], s, s * 340 / 320, x, z, 0.9);
    const ps = 4.5 + rand() * 3; put(pick(pineT), ps * 256 / 460, ps, x + side * (s * 0.5 + 1.4), z + 2, 0.95);
  }
  // 前排靠两边：几栋房子 + 大松树（竖屏时贴着画面两边露半棵）
  const edge = [];
  for (const side of [-1, 1]) {
    const h1 = put(houseT[side < 0 ? 0 : 2], 4.6, 4.6 * 340 / 320, side * 13, -12);
    const p1 = put(pineT[side < 0 ? 0 : 1], 7.5 * 256 / 460, 7.5, side * 17, -6);
    const p2 = put(pineT[2], 5.2 * 256 / 460, 5.2, side * 10.5, -9);
    edge.push({ side, h1, p1, p2 });
  }
  items.forEach(m => { m.renderOrder = -8 + (m.position.z + 60) / 100; });

  // 月亮 + 光晕
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex(), transparent: true, depthWrite: false, fog: false, color: 0xb8b0a0 })); // 压暗一点，不然光晕糊一片
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.3 }));
  moon.renderOrder = -11; halo.renderOrder = -11; root.add(halo, moon);

  // 金色星星
  const sparkT = sparkTex();
  const SPARK = [];
  const srand = mulberry(9);
  for (let i = 0; i < 22; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.renderOrder = -11; root.add(s);
    SPARK.push({ s, x: srand() * 2 - 1, y: 0.12 + srand() * 0.85, k: 0.5 + srand() * 0.9, f: 0.6 + srand() * 1.6, ph: srand() * 6 });
  }

  // 雪橇
  const sleighR = sleighTex(false), sleighL = sleighTex(true);
  const sleigh = new THREE.Sprite(new THREE.SpriteMaterial({ map: sleighR, transparent: true, depthWrite: false }));
  sleigh.renderOrder = -7; root.add(sleigh);
  // 雪橇后面拖的金粉
  const TN = 160, tpos = new Float32Array(TN * 3), tcol = new Float32Array(TN * 3), tvel = new Float32Array(TN * 3), tlife = new Float32Array(TN);
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(tpos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(tcol, 3));
  const trail = new THREE.Points(tg, new THREE.PointsMaterial({ size: 0.9, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  trail.frustumCulled = false; trail.renderOrder = -7; root.add(trail);
  let tHead = 0;

  // 画面坐标 (-1~1) → 某个深度上的世界坐标（天上的东西跟着画面走，不跟着缩放）
  const v = new THREE.Vector3(), dir = new THREE.Vector3();
  function atScreen(nx, ny, dist, out) {
    v.set(nx, ny, 0.5).unproject(camera); dir.copy(v).sub(camera.position).normalize();
    return out.copy(camera.position).addScaledVector(dir, dist);
  }
  function visH(dist) { return 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); }

  const SL = { t: 0, dur: 13, gap: 3, dir: 1 };
  const tmp = new THREE.Vector3(), prev = new THREE.Vector3();

  function layout() {
    // 竖屏画面窄：两边的大松树和房子往里收，贴着画面边露一半
    const tall = camera.aspect < 0.9;
    for (const e of edge) {
      const hw = (z) => visH(camera.position.z - z) * camera.aspect / 2;
      e.p1.position.x = e.side * (tall ? hw(-6) * 0.98 : 17);
      e.p2.position.x = e.side * (tall ? hw(-9) * 0.72 : 10.5);
      e.h1.position.x = e.side * (tall ? hw(-12) * 0.88 : 13);
      e.p1.scale.setScalar(tall ? 1.25 : 1);
    }
  }

  function update(dt, time) {
    const tall = camera.aspect < 0.9;
    layout();
    // 月亮
    const MD = 110;
    atScreen(tall ? 0.56 : 0.68, tall ? 0.6 : 0.62, MD, moon.position);
    const ms = visH(MD) * (tall ? 0.09 : 0.15);
    moon.scale.setScalar(ms); halo.position.copy(moon.position); halo.scale.setScalar(ms * 3.2);
    halo.material.opacity = 0.22 + Math.sin(time * 0.8) * 0.05;
    // 星星一闪一闪
    const SD = 100, sh = visH(SD);
    for (const p of SPARK) {
      atScreen(p.x, p.y, SD, p.s.position);
      const tw = 0.55 + 0.45 * Math.sin(time * p.f * 2 + p.ph);
      p.s.scale.setScalar(sh * 0.024 * p.k * (0.6 + tw * 0.6));
      p.s.material.opacity = 0.35 + tw * 0.45; p.s.material.rotation = Math.sin(time * 0.3 + p.ph) * 0.3;
    }
    // 雪橇：从画面一边飞到另一边，上下起伏，飞完歇一会儿再反方向飞回来
    SL.t += dt;
    if (SL.t > SL.dur + SL.gap) { SL.t = 0; SL.dir *= -1; sleigh.material.map = SL.dir > 0 ? sleighR : sleighL; }
    const SD2 = 60, p = Math.min(1, SL.t / SL.dur);
    const nx = SL.dir * (-1.5 + 3 * p), ny = (tall ? 0.42 : 0.55) + Math.sin(p * Math.PI) * (tall ? 0.1 : 0.16) + Math.sin(time * 2.2) * 0.025;
    prev.copy(sleigh.position);
    atScreen(nx, ny, SD2, sleigh.position);
    const sw = visH(SD2) * camera.aspect * (tall ? 0.62 : 0.3);
    sleigh.scale.set(sw, sw * 420 / 1400, 1);
    sleigh.material.rotation = Math.sin(time * 2.2 + 1) * 0.04 + (Math.cos(p * Math.PI) * -0.1) * SL.dir;
    sleigh.visible = SL.t < SL.dur;
    // 金粉：从雪橇尾巴撒出来，慢慢往下飘、变暗
    if (sleigh.visible) {
      tmp.copy(sleigh.position); tmp.x -= SL.dir * sw * 0.36; tmp.y -= sw * 0.03;
      for (let k = 0; k < 4; k++) {
        const i = tHead; tHead = (tHead + 1) % TN;
        tpos[i * 3] = tmp.x + rnd(-0.4, 0.4); tpos[i * 3 + 1] = tmp.y + rnd(-0.5, 0.3); tpos[i * 3 + 2] = tmp.z;
        tvel[i * 3] = -SL.dir * rnd(0.2, 1.2); tvel[i * 3 + 1] = -rnd(0.3, 1.2); tvel[i * 3 + 2] = 0;
        tlife[i] = 1;
      }
    }
    for (let i = 0; i < TN; i++) {
      if (tlife[i] <= 0) { tcol[i * 3] = tcol[i * 3 + 1] = tcol[i * 3 + 2] = 0; continue; }
      tlife[i] -= dt / 1.6;
      tpos[i * 3] += tvel[i * 3] * dt; tpos[i * 3 + 1] += tvel[i * 3 + 1] * dt;
      const a = Math.max(0, tlife[i]) * (0.6 + 0.4 * Math.sin(time * 20 + i));
      tcol[i * 3] = a; tcol[i * 3 + 1] = a * 0.82; tcol[i * 3 + 2] = a * 0.48;
    }
    tg.attributes.position.needsUpdate = true; tg.attributes.color.needsUpdate = true;
  }
  layout();
  return { update, layout, root };
}
