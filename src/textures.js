// 所有道具贴图都用 canvas 现画，不用额外图片
import * as THREE from 'three';

const HAND = "'Hannotate SC','HanziPen SC','Chalkboard SE','Marker Felt','Comic Sans MS',cursive";
export const FONTS = { HAND };

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function tex(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const cache = {};
function once(key, fn) { return cache[key] || (cache[key] = fn()); }

// ---------- 粒子用的小圆点 ----------
export const dotTex = () => once('dot', () => {
  const [c, g] = canvas(64, 64);
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.25, 'rgba(255,255,255,0.85)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return tex(c);
});

// ---------- 拐杖糖 ----------
export const candyCaneTex = () => once('cane', () => {
  const [c, g] = canvas(256, 512);
  g.lineCap = 'round';
  const path = () => { g.beginPath(); g.moveTo(150, 490); g.lineTo(150, 150); g.arc(100, 150, 50, 0, Math.PI, true); g.lineTo(50, 200); };
  g.lineWidth = 44; g.strokeStyle = '#fff'; path(); g.stroke();
  g.save(); path(); g.lineWidth = 44; g.strokeStyle = '#fff'; g.stroke();
  // 红条纹：用裁切画斜线
  g.globalCompositeOperation = 'source-atop';
  g.strokeStyle = '#e3122e'; g.lineWidth = 16; g.lineCap = 'butt';
  for (let y = -200; y < 700; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y - 120); g.stroke(); }
  g.restore();
  // 高光
  g.globalCompositeOperation = 'source-over';
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(140, 470); g.lineTo(140, 155); g.stroke();
  return tex(c);
});

// ---------- 圣诞帽 ----------
export const santaHatTex = () => once('hat', () => {
  const [c, g] = canvas(512, 420);
  // 帽身
  g.fillStyle = '#d4142f';
  g.beginPath(); g.moveTo(70, 330); g.bezierCurveTo(110, 120, 260, 40, 420, 70); g.bezierCurveTo(400, 150, 430, 250, 450, 330); g.closePath(); g.fill();
  const sh = g.createLinearGradient(70, 0, 450, 0); sh.addColorStop(0, 'rgba(0,0,0,0.25)'); sh.addColorStop(0.5, 'rgba(255,255,255,0.08)'); sh.addColorStop(1, 'rgba(0,0,0,0.3)');
  g.fillStyle = sh; g.fill();
  // 毛边
  const fur = (x, y, r) => { const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#e8e2e6'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  for (let x = 50; x <= 470; x += 26) fur(x, 345 + Math.sin(x) * 6, 42);
  fur(430, 72, 52);
  return tex(c);
});

// ---------- 槲寄生 ----------
export const mistletoeTex = () => once('mist', () => {
  const [c, g] = canvas(320, 300);
  g.strokeStyle = '#c9a24a'; g.lineWidth = 3; g.beginPath(); g.moveTo(160, 0); g.lineTo(160, 90); g.stroke();
  const leaf = (x, y, a, s) => { g.save(); g.translate(x, y); g.rotate(a); const gr = g.createLinearGradient(0, -20 * s, 0, 20 * s); gr.addColorStop(0, '#5fbf4a'); gr.addColorStop(1, '#2f7d2b'); g.fillStyle = gr; g.beginPath(); g.ellipse(55 * s, 0, 60 * s, 20 * s, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(5, 0); g.lineTo(105 * s, 0); g.stroke(); g.restore(); };
  leaf(160, 110, Math.PI * 0.85, 1); leaf(160, 110, Math.PI * 0.15, 1); leaf(160, 120, Math.PI * 0.65, 0.85); leaf(160, 120, Math.PI * 0.35, 0.85);
  // 蝴蝶结
  g.fillStyle = '#e3122e';
  g.beginPath(); g.ellipse(130, 95, 30, 16, -0.4, 0, 7); g.fill(); g.beginPath(); g.ellipse(190, 95, 30, 16, 0.4, 0, 7); g.fill();
  g.beginPath(); g.arc(160, 100, 11, 0, 7); g.fill();
  // 红果
  for (const [x, y] of [[148, 140], [170, 145], [158, 160], [180, 128], [140, 125]]) {
    const gr = g.createRadialGradient(x - 4, y - 4, 1, x, y, 11); gr.addColorStop(0, '#ff8a8a'); gr.addColorStop(1, '#b0001a');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill();
  }
  return tex(c);
});

// ---------- 光环、恶魔角 ----------
export const haloTex = () => once('halo', () => {
  const [c, g] = canvas(512, 160);
  g.shadowColor = '#ffe27a'; g.shadowBlur = 30;
  g.strokeStyle = '#ffd84a'; g.lineWidth = 22;
  g.beginPath(); g.ellipse(256, 80, 200, 45, 0, 0, 7); g.stroke();
  g.shadowBlur = 0; g.strokeStyle = '#fff6c8'; g.lineWidth = 6; g.beginPath(); g.ellipse(256, 76, 200, 45, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
  return tex(c);
});
export const hornsTex = () => once('horns', () => {
  const [c, g] = canvas(512, 220);
  const horn = (x, dir) => {
    const gr = g.createLinearGradient(x, 220, x + dir * 60, 0); gr.addColorStop(0, '#b5001e'); gr.addColorStop(1, '#ff3b4e');
    g.fillStyle = gr; g.beginPath(); g.moveTo(x - 45, 215); g.quadraticCurveTo(x - 30 * dir, 90, x + dir * 70, 8); g.quadraticCurveTo(x + dir * 20, 110, x + 45, 215); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(x - dir * 8, 150, 8, 40, -dir * 0.4, 0, 7); g.fill();
  };
  horn(110, -1); horn(402, 1);
  return tex(c);
});

// ---------- 樱桃、奶油、巧克力滴 ----------
export const cherryTex = () => once('cherry', () => {
  const [c, g] = canvas(128, 160);
  g.strokeStyle = '#3d7a1e'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(64, 80); g.quadraticCurveTo(70, 30, 100, 10); g.stroke();
  const gr = g.createRadialGradient(50, 90, 4, 64, 105, 48); gr.addColorStop(0, '#ff6b7a'); gr.addColorStop(0.5, '#e00b2e'); gr.addColorStop(1, '#7d0016');
  g.fillStyle = gr; g.beginPath(); g.arc(64, 108, 46, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(46, 90, 10, 6, -0.6, 0, 7); g.fill();
  return tex(c);
});
export const creamTex = () => once('cream', () => {
  const [c, g] = canvas(128, 128);
  const gr = g.createRadialGradient(54, 50, 4, 64, 64, 60); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.7, '#fff3f7'); gr.addColorStop(1, 'rgba(255,230,238,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill();
  return tex(c);
});
export const chocoTex = () => once('choco', () => {
  const [c, g] = canvas(96, 140);
  const gr = g.createRadialGradient(40, 90, 3, 48, 95, 40); gr.addColorStop(0, '#8a4a2a'); gr.addColorStop(1, '#3b1a0c');
  g.fillStyle = gr; g.beginPath(); g.moveTo(48, 5); g.bezierCurveTo(60, 50, 88, 70, 88, 98); g.arc(48, 98, 40, 0, Math.PI); g.bezierCurveTo(8, 70, 36, 50, 48, 5); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(34, 92, 6, 12, 0.3, 0, 7); g.fill();
  return tex(c);
});

// ---------- 闪光、雪花、声波 ----------
export const sparkleTex = () => once('sparkle', () => {
  const [c, g] = canvas(128, 128);
  g.translate(64, 64);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,240,200,0.6)'); gr.addColorStop(1, 'rgba(255,200,230,0)');
  g.fillStyle = gr;
  for (let i = 0; i < 2; i++) { g.rotate(Math.PI / 4 * i); g.beginPath(); g.moveTo(0, -64); g.quadraticCurveTo(6, -6, 64, 0); g.quadraticCurveTo(6, 6, 0, 64); g.quadraticCurveTo(-6, 6, -64, 0); g.quadraticCurveTo(-6, -6, 0, -64); g.fill(); }
  return tex(c);
});
export const ringTex = () => once('ring', () => {
  const [c, g] = canvas(256, 256);
  g.strokeStyle = 'rgba(255,180,220,0.95)'; g.lineWidth = 10; g.shadowColor = '#ff7ac0'; g.shadowBlur = 16;
  g.beginPath(); g.arc(128, 128, 100, 0, 7); g.stroke();
  return tex(c);
});
export const flashTex = () => once('flash', () => {
  const [c, g] = canvas(64, 64); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); return tex(c);
});
export const featherTex = () => once('feather', () => {
  const [c, g] = canvas(160, 160);
  g.translate(80, 80);
  for (let i = 0; i < 60; i++) {
    const a = Math.random() * Math.PI * 2, r = 20 + Math.random() * 55;
    g.strokeStyle = `rgba(255,${170 + Math.random() * 60 | 0},${210 + Math.random() * 40 | 0},${0.35 + Math.random() * 0.4})`;
    g.lineWidth = 2 + Math.random() * 3; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a + 0.4) * r * 0.5, Math.sin(a + 0.4) * r * 0.5, Math.cos(a) * r, Math.sin(a) * r); g.stroke();
  }
  return tex(c);
});

// ---------- emoji ----------
export const emojiTex = (ch) => once('e' + ch, () => {
  const [c, g] = canvas(128, 128);
  g.font = "100px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 64, 70);
  return tex(c);
});

// ---------- 文字气泡（HO HO 之类） ----------
export const wordTex = (word, color = '#ff3d8b') => once('w' + word + color, () => {
  const [c, g] = canvas(512, 200);
  g.font = `900 120px ${HAND}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 18; g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.strokeText(word, 256, 105);
  g.fillStyle = color; g.fillText(word, 256, 105);
  return tex(c);
});

// ---------- 树顶的杯子蛋糕 ----------
export const cupcakeTopperTex = () => once('topper', () => {
  const [c, g] = canvas(512, 600);
  // 光晕
  const halo = g.createRadialGradient(256, 300, 40, 256, 300, 260); halo.addColorStop(0, 'rgba(255,150,200,0.55)'); halo.addColorStop(1, 'rgba(255,120,190,0)');
  g.fillStyle = halo; g.fillRect(0, 0, 512, 600);
  // 纸杯
  const cup = g.createLinearGradient(140, 0, 372, 0); cup.addColorStop(0, '#c96fa0'); cup.addColorStop(0.5, '#ffb3d6'); cup.addColorStop(1, '#c96fa0');
  g.fillStyle = cup; g.beginPath(); g.moveTo(130, 340); g.lineTo(382, 340); g.lineTo(350, 520); g.lineTo(162, 520); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 5;
  for (let x = 150; x <= 362; x += 26) { g.beginPath(); g.moveTo(x, 345); g.lineTo(162 + (x - 130) * 0.745, 518); g.stroke(); }
  // 奶油三层
  const cream = (y, w, h) => { const gr = g.createLinearGradient(0, y - h, 0, y + h); gr.addColorStop(0, '#fff4fa'); gr.addColorStop(1, '#ff9fcb'); g.fillStyle = gr; g.beginPath(); g.ellipse(256, y, w, h, 0, 0, 7); g.fill(); };
  cream(330, 150, 50); cream(270, 115, 45); cream(215, 78, 40); cream(170, 40, 34);
  // 糖针
  const cols = ['#ffe066', '#7ad7ff', '#ffffff', '#b78cff', '#7dffb0'];
  for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, r = Math.random(); const x = 256 + Math.cos(a) * r * 130, y = 290 + Math.sin(a) * r * 60 - (1 - r) * 80; g.save(); g.translate(x, y); g.rotate(Math.random() * 3); g.fillStyle = cols[i % 5]; g.fillRect(-7, -2.5, 14, 5); g.restore(); }
  // 樱桃
  g.strokeStyle = '#3d7a1e'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(262, 110); g.quadraticCurveTo(275, 50, 320, 30); g.stroke();
  const ch = g.createRadialGradient(240, 118, 5, 256, 132, 46); ch.addColorStop(0, '#ff7a88'); ch.addColorStop(0.5, '#e8002a'); ch.addColorStop(1, '#80001a');
  g.fillStyle = ch; g.beginPath(); g.arc(256, 135, 44, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(238, 118, 11, 7, -0.6, 0, 7); g.fill();
  return tex(c);
});

// ---------- 拍立得相框（奶白边 + 底部手写字 + 右下角署名） ----------
// 返回 {texture, draw(text, who)}，换轻口/重口时重画字
export function polaroid(pw, ph, frame) {
  const k = 420; // 每个世界单位多少像素
  const W = Math.round(frame.w * k), H = Math.round(frame.h * k);
  const [c, g] = canvas(W, H);
  const t = tex(c);
  function draw(text, who) {
    g.clearRect(0, 0, W, H);
    // 纸张
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#fffdf8'); gr.addColorStop(1, '#f4ede2');
    g.fillStyle = gr; roundRect(g, 0, 0, W, H, 10); g.fill();
    // 红绿细边（圣诞包装纸那种）
    g.lineWidth = 5; g.strokeStyle = '#c8102e'; roundRect(g, 7, 7, W - 14, H - 14, 7); g.stroke();
    g.lineWidth = 2.5; g.strokeStyle = '#1f7a3f'; roundRect(g, 14, 14, W - 28, H - 28, 5); g.stroke();
    // 照片位置留一块深色底，防止透明边
    g.fillStyle = '#222';
    g.fillRect(frame.side * k - 1, frame.top * k - 1, pw * k + 2, ph * k + 2);
    // 字
    const sig = who ? Math.round((frame.bottom * k) * 0.2) : 0; // 署名占的高度
    const lines = text.split('\n');
    const areaTop = (frame.top + ph) * k, areaH = H - areaTop - sig;
    let size = areaH * (lines.length > 1 ? 0.36 : 0.5);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#c8102e';
    const fit = () => { g.font = `700 ${size}px ${HAND}`; return Math.max(...lines.map(l => g.measureText(l).width)); };
    while (fit() > W * 0.88 && size > 8) size *= 0.94;
    const lh = size * 1.12, y0 = areaTop + areaH / 2 - (lh * (lines.length - 1)) / 2 + sig * 0.15;
    lines.forEach((l, i) => g.fillText(l, W / 2, y0 + i * lh));
    if (who) {
      g.font = `700 ${sig * 0.95}px ${HAND}`; g.textAlign = 'right'; g.fillStyle = '#1f7a3f';
      g.fillText(`— ${who}`, W - 30, H - sig * 0.5 - 20);
    }
    t.needsUpdate = true;
  }
  return { texture: t, draw };
}

// ---------- 白袜：经典白色中筒运动袜 + 黑色对勾 ----------
export const sockTex = () => once('sock', () => {
  const [c, g] = canvas(256, 420);
  const path = () => {
    g.beginPath(); g.moveTo(66, 22); g.lineTo(186, 22); g.lineTo(186, 288);
    g.quadraticCurveTo(190, 318, 222, 334); g.quadraticCurveTo(254, 352, 244, 386); g.quadraticCurveTo(232, 414, 160, 410);
    g.quadraticCurveTo(96, 408, 76, 368); g.quadraticCurveTo(64, 340, 66, 300); g.closePath();
  };
  g.save(); path(); g.clip();
  // 圆柱一样的明暗
  const gr = g.createLinearGradient(66, 0, 250, 0);
  gr.addColorStop(0, '#d9dee7'); gr.addColorStop(0.32, '#ffffff'); gr.addColorStop(0.62, '#f3f5f9'); gr.addColorStop(1, '#c9cfda');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 420);
  // 罗纹：整条袜筒的竖纹，袜口更密更深
  for (let x = 72; x < 186; x += 8) {
    g.strokeStyle = 'rgba(140,150,170,0.16)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 22); g.lineTo(x, 290); g.stroke();
    g.strokeStyle = 'rgba(140,150,170,0.22)'; g.beginPath(); g.moveTo(x + 4, 22); g.lineTo(x + 4, 70); g.stroke();
  }
  // 袜口翻边的一道阴影
  const cuff = g.createLinearGradient(0, 22, 0, 76); cuff.addColorStop(0, 'rgba(255,255,255,0)'); cuff.addColorStop(0.85, 'rgba(255,255,255,0)'); cuff.addColorStop(1, 'rgba(150,160,180,0.35)');
  g.fillStyle = cuff; g.fillRect(0, 22, 256, 56);
  // 脚跟、脚尖稍微灰一点（穿过的样子）
  g.fillStyle = 'rgba(160,168,186,0.28)';
  g.beginPath(); g.ellipse(74, 350, 26, 44, 0.3, 0, 7); g.fill();
  g.beginPath(); g.ellipse(242, 372, 30, 44, 0, 0, 7); g.fill();
  // 黑色对勾
  g.save(); g.translate(84, 108); g.rotate(-0.08); g.scale(1.05, 1.05);
  g.fillStyle = '#111';
  g.beginPath(); g.moveTo(0, 20);
  g.bezierCurveTo(0, 31, 10, 37, 23, 35); g.bezierCurveTo(42, 32, 72, 15, 94, 2);
  g.bezierCurveTo(72, 10, 42, 22, 27, 24); g.bezierCurveTo(16, 26, 9, 21, 12, 11);
  g.bezierCurveTo(6, 13, 0, 16, 0, 20); g.closePath(); g.fill();
  g.restore();
  g.restore();
  g.strokeStyle = 'rgba(120,128,148,0.6)'; g.lineWidth = 3; path(); g.stroke();
  // 红丝带挂绳
  g.strokeStyle = '#d4142f'; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(76, 26); g.quadraticCurveTo(62, -6, 96, 4); g.quadraticCurveTo(116, 12, 98, 28); g.stroke();
  return tex(c);
});

// ---------- 树顶：金茄子 + 星芒 ----------
export const eggplantTopperTex = () => once('eggTopper', () => {
  const [c, g] = canvas(512, 640);
  const cx = 256, cy = 330;
  // 光晕
  const halo = g.createRadialGradient(cx, cy, 30, cx, cy, 256); halo.addColorStop(0, 'rgba(255,215,120,0.6)'); halo.addColorStop(1, 'rgba(255,190,80,0)');
  g.fillStyle = halo; g.fillRect(0, 0, 512, 640);
  // 星芒：12 道，长短交替
  g.save(); g.translate(cx, cy);
  for (let i = 0; i < 12; i++) {
    const L = i % 2 ? 170 : 250, w = i % 2 ? 14 : 22;
    g.save(); g.rotate(i * Math.PI / 6);
    const rg = g.createLinearGradient(0, 0, 0, -L); rg.addColorStop(0, 'rgba(255,240,180,0.95)'); rg.addColorStop(1, 'rgba(255,200,80,0)');
    g.fillStyle = rg; g.beginPath(); g.moveTo(-w, 0); g.lineTo(0, -L); g.lineTo(w, 0); g.closePath(); g.fill();
    g.restore();
  }
  // 金茄子（斜一点）
  g.rotate(0.35);
  const body = () => {
    g.beginPath(); g.moveTo(0, -160);
    g.bezierCurveTo(62, -160, 64, -60, 92, 20); g.bezierCurveTo(128, 122, 84, 200, 0, 204);
    g.bezierCurveTo(-84, 200, -128, 122, -92, 20); g.bezierCurveTo(-64, -60, -62, -160, 0, -160); g.closePath();
  };
  const gold = g.createLinearGradient(-120, 0, 120, 0);
  gold.addColorStop(0, '#8a5a0a'); gold.addColorStop(0.25, '#d9a521'); gold.addColorStop(0.45, '#fff3b0'); gold.addColorStop(0.6, '#ffd54a'); gold.addColorStop(1, '#9a6510');
  g.fillStyle = gold; body(); g.fill();
  g.strokeStyle = 'rgba(120,70,0,0.6)'; g.lineWidth = 4; body(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(-30, 40, 16, 70, 0.15, 0, 7); g.fill();
  // 绿帽（萼片）+ 梗
  g.fillStyle = '#2e9a3e'; g.strokeStyle = '#17602a'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(-78, -128);
  g.quadraticCurveTo(-50, -200, 0, -204); g.quadraticCurveTo(50, -200, 78, -128);
  g.lineTo(46, -146); g.lineTo(30, -110); g.lineTo(12, -146); g.lineTo(-8, -108); g.lineTo(-24, -146); g.lineTo(-44, -112); g.lineTo(-52, -146); g.closePath();
  g.fill(); g.stroke();
  g.fillStyle = '#3f7d22'; g.beginPath(); g.moveTo(-10, -200); g.quadraticCurveTo(-6, -250, 22, -262); g.lineTo(30, -248); g.quadraticCurveTo(10, -236, 10, -200); g.closePath(); g.fill();
  g.restore();
  // 小星星点点
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * 6.28, r = 150 + Math.random() * 90, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 1.1;
    const sg = g.createRadialGradient(x, y, 0, x, y, 10); sg.addColorStop(0, 'rgba(255,255,255,1)'); sg.addColorStop(1, 'rgba(255,230,150,0)');
    g.fillStyle = sg; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill();
  }
  return tex(c);
});

// ---------- 礼物吊牌（红底白字写名字） ----------
export const nameTagTex = (name) => once('tag' + name, () => {
  const h = 120, fs = 64;
  const [m, mg] = canvas(8, 8); mg.font = `700 ${fs}px ${HAND}`;
  const tw = mg.measureText(name).width;
  const W = Math.round(tw + 140), [c, g] = canvas(W, h);
  // 吊牌形状：左边切两个角，打个孔
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e3203a'); gr.addColorStop(1, '#a80c22');
  g.fillStyle = gr; g.beginPath();
  g.moveTo(40, 6); g.lineTo(W - 14, 6); g.quadraticCurveTo(W - 6, 6, W - 6, 14); g.lineTo(W - 6, h - 14); g.quadraticCurveTo(W - 6, h - 6, W - 14, h - 6);
  g.lineTo(40, h - 6); g.lineTo(6, h / 2); g.closePath(); g.fill();
  g.strokeStyle = '#ffd27a'; g.lineWidth = 4; g.setLineDash([10, 7]);
  g.beginPath(); g.moveTo(46, 16); g.lineTo(W - 16, 16); g.lineTo(W - 16, h - 16); g.lineTo(46, h - 16); g.lineTo(18, h / 2); g.closePath(); g.stroke();
  g.setLineDash([]);
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(36, h / 2, 9, 0, 7); g.fill();
  g.globalCompositeOperation = 'source-over';
  g.strokeStyle = '#ffd27a'; g.lineWidth = 3; g.beginPath(); g.arc(36, h / 2, 11, 0, 7); g.stroke();
  g.font = `700 ${fs}px ${HAND}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
  g.fillText(name, (W + 50) / 2, h / 2 + 3);
  return tex(c);
});

// ---------- 冬青（卡片左上角） ----------
export const hollyTex = () => once('holly', () => {
  const [c, g] = canvas(256, 220);
  const leaf = (x, y, a) => {
    g.save(); g.translate(x, y); g.rotate(a);
    const gr = g.createLinearGradient(0, -26, 0, 26); gr.addColorStop(0, '#3fae4f'); gr.addColorStop(1, '#16602a');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0);
    // 冬青叶的锯齿边
    const n = 4, L = 110;
    for (let i = 1; i <= n; i++) g.quadraticCurveTo(L * (i - 0.5) / n, -34 + (i === n ? 14 : 0), L * i / n, i === n ? 0 : -22);
    for (let i = n - 1; i >= 0; i--) g.quadraticCurveTo(L * (i + 0.5) / n, 34 - (i === n - 1 ? 14 : 0), L * i / n, i === 0 ? 0 : 22);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(6, 0); g.lineTo(L - 10, 0); g.stroke();
    g.restore();
  };
  leaf(118, 110, -2.6); leaf(128, 116, -0.35); leaf(120, 124, 1.9);
  for (const [x, y] of [[112, 102], [136, 106], [122, 126]]) {
    const gr = g.createRadialGradient(x - 5, y - 5, 2, x, y, 17); gr.addColorStop(0, '#ff8080'); gr.addColorStop(0.55, '#e0102a'); gr.addColorStop(1, '#7a0012');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(x - 5, y - 6, 4, 0, 7); g.fill();
  }
  return tex(c);
});

function roundRect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
