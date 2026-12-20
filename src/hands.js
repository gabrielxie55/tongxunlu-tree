// 摄像头手势：握拳 / 张开手 / 捏 / 剪刀手 / 点赞，加上手在画面里的位置
// 模型和库都放在项目里（assets/vendor），不用连国外 CDN，打开就能用
const MP = new URL('assets/vendor/mediapipe/', document.baseURI).href;
const MODEL = MP + 'hand_landmarker.task';

const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z - b.z) * 0.5);

export function classify(lm) {
  const palm = d(lm[0], lm[9]) || 1e-3;
  const ext = (tip, pip, mcp) => d(lm[tip], lm[0]) > d(lm[pip], lm[0]) * 1.08 && d(lm[tip], lm[mcp]) > palm * 0.55;
  const index = ext(8, 6, 5), middle = ext(12, 10, 9), ring = ext(16, 14, 13), pinky = ext(20, 18, 17);
  const thumb = d(lm[4], lm[17]) > palm * 1.05 && d(lm[4], lm[5]) > palm * 0.45;
  const pinchD = d(lm[4], lm[8]) / palm;
  const n = index + middle + ring + pinky;
  let g = 'none';
  if (pinchD < 0.3 && d(lm[8], lm[0]) > palm * 1.15) g = 'pinch'; // 食指要伸出去一点，避免握拳时被当成捏
  else if (n >= 4 && thumb) g = 'open';
  else if (n >= 4) g = 'open';
  else if (index && middle && !ring && !pinky) g = 'victory';
  else if (n === 0 && thumb && lm[4].y < lm[3].y && lm[4].y < lm[6].y - palm * 0.2) g = 'thumb';
  else if (n === 0) g = 'fist';
  else if (index && !middle && !ring && !pinky) g = 'point';
  return { g, pinchD };
}

export class Hands {
  constructor(video, preview) {
    this.video = video; this.preview = preview; this.pctx = preview.getContext('2d');
    this.landmarker = null; this.running = false;
    this.state = { present: false, gesture: 'none', x: 0.5, y: 0.5, px: 0.5, py: 0.5, vx: 0, size: 0 };
    this.hist = []; this.stable = 'none';
    this.onGesture = () => {};
    this.onCircle = () => {}; // 食指画圈：参数 1 顺时针 / -1 逆时针
    this.trail = []; this.circleCool = 0;
    this.lastTs = -1;
  }
  // 提前把模型加载好（点开始时就在后台加载）
  preload() {
    if (!this._lm) {
      this._lm = (async () => {
        const vision = await import(`${MP}vision_bundle.mjs`);
        const fileset = await vision.FilesetResolver.forVisionTasks(`${MP}wasm`);
        const make = (delegate) => vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: 'VIDEO', numHands: 1,
          minHandDetectionConfidence: 0.5, minHandPresenceConfidence: 0.4, minTrackingConfidence: 0.4,
        });
        try { return await make('GPU'); } catch { return await make('CPU'); }
      })();
      this._lm.catch(() => { this._lm = null; });
    }
    return this._lm;
  }
  // 先开摄像头（马上弹权限），再等模型
  async start(onStep = () => {}) {
    if (this.loading) return;
    this.loading = true;
    try {
      onStep('camera');
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false });
      this.video.srcObject = stream; await this.video.play();
      this.camOn = true;
      onStep('model');
      this.landmarker = await this.preload();
      this.running = true;
    } catch (e) {
      this.stop(); throw e;
    } finally { this.loading = false; }
  }
  stop() {
    this.running = false; this.camOn = false;
    this.video.srcObject?.getTracks().forEach(t => t.stop());
    this.video.srcObject = null;
    this.state.present = false;
  }
  // 每帧调用
  tick() {
    if (!this.camOn || this.video.readyState < 2) return;
    if (!this.running) { this.draw(null); return; } // 模型还在加载，先只显示画面
    const ts = performance.now();
    if (ts - this.lastTs < 30) return; // ~33fps 就够
    const dtS = (ts - this.lastTs) / 1000; this.lastTs = ts;
    const res = this.landmarker.detectForVideo(this.video, ts);
    const lm = res.landmarks?.[0];
    this.draw(lm);
    const s = this.state;
    if (!lm) {
      // 手短暂丢了（挥太快会糊）不算放下，超过 0.8 秒才算手离开
      this.lost = (this.lost || 0) + 1; this.prevX = null;
      s.vx *= 0.5;
      if (this.lost > 24) { s.present = false; s.vx = 0; s.size = 0; if (this.stable !== 'none') { this.hist = []; const prev = this.stable; this.stable = 'none'; s.gesture = 'none'; this.onGesture('none', prev); } }
      return;
    }
    this.lost = 0; s.present = true;
    // 手掌大小（手腕 + 食指根 + 小指根三角形，握拳张手都不怎么变）：离镜头越近越大，用来放大缩小
    const P = (i) => [lm[i].x * 4, lm[i].y * 3];
    const dd = (a, b) => Math.hypot(P(a)[0] - P(b)[0], P(a)[1] - P(b)[1]);
    const size = (dd(0, 5) + dd(0, 17) + dd(5, 17)) / 3;
    s.size = s.size ? s.size + (size - s.size) * 0.35 : size;
    // 手掌中心（手腕 + 四个指根），什么手势都能算位置；镜像后屏幕左右 = 人的左右
    const ids = [0, 5, 9, 13, 17];
    const cx = 1 - ids.reduce((a, i) => a + lm[i].x, 0) / ids.length, cy = ids.reduce((a, i) => a + lm[i].y, 0) / ids.length;
    const px = 1 - (lm[4].x + lm[8].x) / 2, py = (lm[4].y + lm[8].y) / 2;
    // 左右挥的速度（屏幕宽度/秒）
    if (this.prevX != null && dtS > 0 && dtS < 0.2) {
      const v = (cx - this.prevX) / dtS;
      s.vx += (v - s.vx) * 0.5;
    } else s.vx = 0;
    this.prevX = cx;
    s.x += (cx - s.x) * 0.4; s.y += (cy - s.y) * 0.4;
    s.px += (px - s.px) * 0.5; s.py += (py - s.py) * 0.5;
    const g = classify(lm).g;
    this.trackCircle(lm, g, ts);
    // 手在快速挥动时不认手势，免得挥着挥着就「炸开」
    if (Math.abs(s.vx) > 0.6) { this.hist = []; return; }
    this.push(g);
  }
  // 画圈：食指尖在 1.8 秒内绕着中心转满将近一圈，圈不能太小、要大致是圆的
  // 手指对着屏幕时食指看起来很短，可能被认成握拳，所以除了张开手、捏、剪刀手，其它都跟踪
  trackCircle(lm, g, ts) {
    const T = this.trail;
    if (g === 'open' || g === 'pinch' || g === 'victory') { T.length = 0; return; }
    T.push({ x: (1 - lm[8].x) * 4, y: lm[8].y * 3, ts }); // 横 4 竖 3，跟摄像头画面比例一样
    while (T.length && ts - T[0].ts > 1800) T.shift();
    if (T.length < 12 || ts < this.circleCool) return;
    const cx = T.reduce((a, p) => a + p.x, 0) / T.length, cy = T.reduce((a, p) => a + p.y, 0) / T.length;
    const rs = T.map(p => Math.hypot(p.x - cx, p.y - cy)), rm = rs.reduce((a, b) => a + b, 0) / rs.length;
    if (rm < 0.2) return; // 圈太小（手抖）不算
    const sd = Math.sqrt(rs.reduce((a, r) => a + (r - rm) ** 2, 0) / rs.length) / rm;
    if (sd > 0.45) return; // 不够圆（左右挥手）不算
    let sum = 0;
    for (let i = 1; i < T.length; i++) {
      let da = Math.atan2(T[i].y - cy, T[i].x - cx) - Math.atan2(T[i - 1].y - cy, T[i - 1].x - cx);
      if (da > Math.PI) da -= Math.PI * 2; else if (da < -Math.PI) da += Math.PI * 2;
      sum += da;
    }
    if (Math.abs(sum) > Math.PI * 1.7) { this.circleCool = ts + 2500; T.length = 0; this.hist = []; this.onCircle(sum > 0 ? 1 : -1); }
  }
  push(g) {
    this.hist.push(g); if (this.hist.length > 6) this.hist.shift();
    const need = g === 'pinch' ? 3 : 5;
    const recent = this.hist.slice(-need);
    if (recent.length === need && recent.every(x => x === g) && g !== this.stable) {
      const prev = this.stable; this.stable = g; this.state.gesture = g;
      this.onGesture(g, prev);
    }
  }
  draw(lm) {
    const c = this.preview, g = this.pctx, W = c.width, H = c.height;
    g.save(); g.clearRect(0, 0, W, H);
    g.translate(W, 0); g.scale(-1, 1);
    g.drawImage(this.video, 0, 0, W, H);
    if (lm) {
      const P = (i) => [lm[i].x * W, lm[i].y * H];
      const bones = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20], [0, 17]];
      g.strokeStyle = 'rgba(255,120,190,0.95)'; g.lineWidth = 3; g.lineCap = 'round';
      for (const b of bones) { g.beginPath(); b.forEach((i, k) => k ? g.lineTo(...P(i)) : g.moveTo(...P(i))); g.stroke(); }
      g.fillStyle = '#fff';
      for (let i = 0; i < 21; i++) { g.beginPath(); g.arc(...P(i), i % 4 === 0 ? 4 : 2.5, 0, 7); g.fill(); }
    }
    g.restore();
    // 食指画过的轨迹（金色），画圈时看得到自己画到哪了
    const T = this.trail;
    if (T.length > 1) {
      g.strokeStyle = 'rgba(255,210,122,0.9)'; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); T.forEach((p, i) => { const x = p.x / 4 * W, y = p.y / 3 * H; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
    }
  }
}
