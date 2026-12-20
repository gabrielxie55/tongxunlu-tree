// 每张照片被抓到时演的「小动作」
// regions(t) 返回要变形的区域：c 中心、r 半径（照片宽/高的比例）、t 位移、rot 旋转（度，顺时针为正）、s 缩放、p 支点
// idle(t) 是挂在树上时的微微晃动
import * as THREE from 'three';
import { E } from './ease.js';
import * as T from './textures.js';

const S = Math.sin, PI2 = Math.PI * 2;
const breathe = (t, a = 0.006) => ({ c: [0.5, 0.5], r: [6, 6], s: [1 + a * S(t * 1.3), 1 + a * S(t * 1.3)], p: [0.5, 0.7] });
const rnd = (a, b) => a + Math.random() * (b - a);
// 人在照片里太小的，演的时候推近一点
const zoomIn = (t, cx, cy, Z, dur) => { const k = E.inOut(E.seg(t, 0, 0.5)) * (1 - E.inOut(E.seg(t, dur - 0.3, dur + 0.2))); const z = 1 + (Z - 1) * k; return { c: [0.5, 0.5], r: [9, 9], p: [cx, cy], s: [z, z] }; };

export const ACTS = {
  // ① 套娃假发：一顶飞走底下还有一顶（紫 → 粉 → 金 → 圣诞红），最后紫色掉回来
  wigFlew: {
    dur: 3.4, rest: 1.2, sfxAt: 0.1,
    setup(card) {
      const box = [0.3144, 0.0067, 0.3922, 0.5544];
      const [x, y] = card.local(box[0] + box[2] / 2, box[1] + box[3] / 2);
      card.wigHome = [x, y]; card.wigSize = [box[2] * card.pw, box[3] * card.ph];
      card.wigs = ['', '-pink', '-blonde'].map((k, i) => {
        const tex = card.loader.load(`assets/photos/purple-bob-wig${k}.webp`); tex.colorSpace = THREE.SRGBColorSpace;
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
        m.renderOrder = 4 + i; m.scale.set(card.wigSize[0], card.wigSize[1], 1); m.position.set(x, y, 0.004 + i * 0.001);
        m.visible = i === 0;
        card.inner.add(m);
        return m;
      });
      card.wig = card.wigs[0];
    },
    reset(card) {
      card.wigs.forEach((m, i) => { m.position.set(card.wigHome[0], card.wigHome[1], 0.004 + i * 0.001); m.rotation.z = 0; m.scale.set(card.wigSize[0], card.wigSize[1], 1); m.visible = i === 0; });
      card.uniforms.uSwap.value = 0; card.uniforms.map2.value = card.alts[0];
    },
    idle(t, card) {
      card.wig.position.y = card.wigHome[1] + Math.max(0, S(t * 2.2)) * 0.006 * card.ph;
      card.wig.rotation.z = S(t * 1.1) * 0.015;
      return [breathe(t)];
    },
    regions(t) {
      // 每飞一顶，头往下一缩
      const hit = [0.3, 1.0, 1.7].reduce((s, a) => s + E.wob(t - a, 3, 0.35), 0);
      return [{ c: [0.48, 0.32], r: [0.3, 0.34], p: [0.48, 0.62], rot: hit * 2.5, s: [1 + 0.02 * hit, 1 - 0.03 * hit] }];
    },
    frame(t, card) {
      const [hx, hy] = card.wigHome, ph = card.ph, pw = card.pw, [sw, sh] = card.wigSize;
      const flights = [ // 起飞时间、往哪飞、转几圈
        { at: 0.3, dx: 0.55, dy: 1.6, spin: -3.2 },
        { at: 1.0, dx: -0.6, dy: 1.5, spin: 2.8 },
        { at: 1.7, dx: 0.1, dy: 1.9, spin: -4.5 },
      ];
      let shown = 0; // 现在头上是第几顶（0 紫 1 粉 2 金 3 红）
      flights.forEach((f, i) => {
        const m = card.wigs[i];
        if (t < f.at - 0.18) { // 还没轮到：只有最上面那顶看得见
          m.visible = i === shown; m.position.set(hx, hy, 0.004 + i * 0.001); m.rotation.z = 0;
          return;
        }
        if (t < f.at) { // 预备：往上一顶
          const k = E.seg(t, f.at - 0.18, f.at);
          m.visible = true; m.position.set(hx, hy + S(k * Math.PI) * 0.035 * ph, 0.004); m.rotation.z = S(k * Math.PI) * 0.05 * Math.sign(f.spin);
          return;
        }
        shown = i + 1;
        const k = E.out(E.seg(t, f.at, f.at + 0.8));
        m.visible = k < 1;
        m.position.set(hx + f.dx * pw * k, hy + f.dy * ph * k, 0.02 + 0.3 * k + i * 0.01);
        m.rotation.z = k * Math.PI * f.spin;
        m.scale.set(sw * (1 + 0.3 * k), sh * (1 + 0.3 * k), 1);
      });
      const u = card.uniforms;
      if (shown === 0) u.uSwap.value = 0; else { u.uSwap.value = 1; u.map2.value = card.alts[shown - 1]; }
      // 最后紫色那顶从天上掉回来
      const back = E.seg(t, 2.65, 3.2);
      if (back > 0) {
        const w = card.wigs[0], k = E.bounce(back);
        w.visible = true; w.scale.set(sw, sh, 1);
        w.position.set(hx, hy + (1 - k) * 1.3 * ph, 0.05); w.rotation.z = (1 - k) * 0.6;
        if (back >= 1) { u.uSwap.value = 0; w.position.z = 0.004; }
      }
    },
    events: [
      ...[0.3, 1.0, 1.7].map(at => ({ at, fn: (c, sound) => { sound('__pop'); for (let i = 0; i < 7; i++) c.emit(T.sparkleTex(), { u: rnd(0.35, 0.62), v: rnd(0.0, 0.12), vu: rnd(-0.35, 0.35), vv: rnd(-0.7, -0.2), life: 0.8, size: rnd(0.04, 0.08), add: true }); } })),
      { at: 0.45, fn: (c) => c.emit(T.wordTex('MY WIG!'), { u: 0.8, v: 0.22, vv: -0.12, life: 1.3, size: 0.15, grow: 0.3, rot0: 0.15 }) },
      { at: 1.15, fn: (c) => c.emit(T.wordTex('AGAIN?!'), { u: 0.2, v: 0.2, vv: -0.12, life: 1.2, size: 0.13, grow: 0.3, rot0: -0.15 }) },
      { at: 1.85, fn: (c) => c.emit(T.wordTex('MOMMY!', '#e3122e'), { u: 0.8, v: 0.3, vv: -0.12, life: 1.3, size: 0.15, grow: 0.3, rot0: 0.1 }) },
    ],
  },

  // ② 舔拐杖糖：Let it snow → 舔 it slow
  candyLick: {
    dur: 2.8, rest: 1.2, sfxAt: 0.35, sfxRepeat: [0.65, 1.3],
    idle: (t) => [breathe(t), { c: [0.553, 0.408], r: [0.03, 0.04], p: [0.555, 0.39], rot: S(t * 3) * 6 }],
    regions(t) {
      const k = E.env(t, 0.3, 2.4, 0.15);
      const lick = Math.abs(S((t - 0.3) * Math.PI * 3.1)) * k;
      return [
        { c: [0.555, 0.33], r: [0.16, 0.28], p: [0.555, 0.55], rot: 4 * k },
        { c: [0.553, 0.408], r: [0.032, 0.045], p: [0.553, 0.39], t: [0.006 * lick, -0.022 * lick], rot: 12 * lick, s: [1, 1 + 0.25 * lick] },
      ];
    },
    frame(t, card) {
      const k = E.back(E.seg(t, 0, 0.35));
      card.prop('cane', T.candyCaneTex(), { u: 0.6 + (1 - k) * 0.45, v: 0.47, size: 0.34, rot: 18 + S(t * 3) * 3 });
    },
    events: [0.4, 1.05, 1.7].map(at => ({ at, fn: (c) => c.emit(T.emojiTex('💗'), { u: 0.6, v: 0.36, vu: rnd(0.05, 0.2), vv: -0.35, life: 1.1, size: 0.07, wobble: 0.05 }) })),
  },

  // ③ 草莓 gulp
  strawberryGulp: {
    dur: 2.6, rest: 1.2, sfxAt: 0.3,
    idle: (t) => [breathe(t), { c: [0.45, 0.76], r: [0.26, 0.24], p: [0.3, 1], t: [0.004 * S(t * 1.6), -0.006 * Math.max(0, S(t * 1.6))] }],
    regions(t) {
      const beat = (x) => Math.max(0, S(x * Math.PI * 7.1));
      const g = t > 0.3 && t < 2.3 ? beat(t - 0.3) : 0;
      return [
        { c: [0.45, 0.76], r: [0.27, 0.25], p: [0.3, 1.0], t: [0.012 * g, -0.03 * g], rot: -3 * g },
        { c: [0.49, 0.66], r: [0.24, 0.12], s: [1 + 0.035 * g, 1 + 0.05 * g], p: [0.49, 0.6] },
        { c: [0.5, 0.88], r: [0.2, 0.1], s: [1 - 0.04 * g, 1 + 0.03 * g] },
      ];
    },
    frame(t, card, dt) {
      if (t > 0.3 && t < 2.4 && Math.random() < dt * 9) card.emit(T.chocoTex(), { u: rnd(0.3, 0.55), v: rnd(0.8, 0.86), vv: 0.1, g: 1.2, life: 0.5, size: rnd(0.035, 0.06), rot0: 0 });
    },
    events: [
      ...[0.4, 0.7, 1.0, 1.3].map(at => ({ at, fn: (c) => c.emit(T.wordTex('gulp', '#8a3a1a'), { u: rnd(0.68, 0.85), v: rnd(0.55, 0.72), vv: -0.2, life: 0.8, size: 0.09, grow: 0.4 }) })),
      { at: 1.6, fn: (c, sound) => { sound('yum-yum'); c.emit(T.wordTex('yum yum', '#e3122e'), { u: 0.25, v: 0.3, vv: -0.15, life: 1.1, size: 0.1, grow: 0.3, rot0: -0.12 }); } },
    ],
  },

  // ④ 杯子蛋糕帽喷奶油：Cupcakke is coming to town
  creamSquirt: {
    dur: 3.0, rest: 1.2, sfxAt: 0.15,
    idle: (t) => [breathe(t), { c: [0.49, 0.11], r: [0.09, 0.08], p: [0.49, 0.18], rot: S(t * 2.4) * 3 }],
    regions(t) {
      const b = E.env(t, 0.1, 2.7, 0.2) * S(t * PI2 * 2.4);
      const burst = E.env(t, 0.85, 1.9, 0.08);
      return [
        zoomIn(t, 0.5, 0.3, 1.45, 3.0),
        { c: [0.5, 0.55], r: [0.36, 0.6], p: [0.5, 0.97], s: [1 + 0.035 * b, 1 - 0.045 * b] },
        { c: [0.49, 0.11], r: [0.1, 0.08], p: [0.49, 0.17], s: [1 - 0.1 * burst, 1 + 0.25 * burst], rot: S(t * 20) * 6 * burst },
      ];
    },
    frame(t, card, dt) {
      if (t > 0.9 && t < 1.9) {
        const n = Math.random() < dt * 40 ? 2 : 0;
        for (let i = 0; i < n; i++) card.emit(T.creamTex(), { u: 0.49 + rnd(-0.01, 0.01), v: 0.12, vu: rnd(-0.25, 0.25), vv: rnd(-0.85, -0.5), g: 1.9, life: 1.0, size: rnd(0.035, 0.06), spin: rnd(-2, 2) });
      }
    },
    events: [
      { at: 0.92, fn: (c) => c.emit(T.cherryTex(), { u: 0.5, v: 0.1, vu: 0.2, vv: -1.0, g: 2.2, life: 1.3, size: 0.06, spin: 6 }) },
      { at: 1.0, fn: (c) => c.emit(T.wordTex('C!', '#ff3d8b'), { u: 0.78, v: 0.12, vv: -0.15, life: 1.2, size: 0.12, grow: 0.5 }) },
    ],
  },

  // ⑤ 跟着节奏点头：have a 霍尼 holiday
  headBob: {
    dur: 2.8, rest: 1.0, sfxAt: 0.1,
    idle: (t) => [breathe(t), { c: [0.52, 0.36], r: [0.42, 0.42], p: [0.52, 0.72], rot: S(t * 1.8) * 1.2 }],
    regions(t) {
      const k = E.env(t, 0.1, 2.7, 0.2), x = (t - 0.1) * PI2 * 2.1;
      return [
        { c: [0.52, 0.36], r: [0.44, 0.42], p: [0.52, 0.74], rot: 7 * S(x) * k, t: [0, -0.012 * Math.abs(S(x)) * k] },
        { c: [0.52, 0.85], r: [0.5, 0.2], t: [0.006 * S(x) * k, 0] },
      ];
    },
    frame(t, card, dt) {
      if (t > 0.1 && t < 2.6 && Math.random() < dt * 4) {
        const side = Math.random() < 0.5;
        card.emit(T.emojiTex(Math.random() < 0.5 ? '🎵' : '🎶'), { u: side ? rnd(0.04, 0.16) : rnd(0.84, 0.96), v: rnd(0.4, 0.75), vv: -0.35, vu: side ? -0.05 : 0.05, life: 1.4, size: rnd(0.07, 0.1), wobble: 0.08 });
      }
    },
  },

  // ⑥ 跷跷板 + Ahhh：先「up and down like a seesaw」一上一下，再接「A is for Ahhh」
  seesaw: {
    dur: 4.9, rest: 1.0, sfxAt: 0.15,
    idle: (t) => [breathe(t), { c: [0.5, 0.55], r: [0.6, 0.7], p: [0.5, 1.05], rot: S(t * 1.2) * 1.2 }],
    regions(t) {
      // 跷跷板：跟着「up / and down / like a / see / saw」一上一下
      const big = E.env(t, 0.15, 1.95, 0.15) * S((t - 0.32) * PI2 * 1.7);
      // 「A is for…」时慢慢摇，「Ahhh」那一下往后一仰
      const slow = E.env(t, 1.9, 3.9, 0.3) * S((t - 1.9) * PI2 * 0.9);
      const ahh = E.env(t, 3.95, 4.6, 0.12);
      return [
        zoomIn(t, 0.5, 0.4, 1.25, 4.9),
        { c: [0.5, 0.55], r: [0.62, 0.75], p: [0.5, 1.02], rot: 9 * big + 3.5 * slow, t: [0, -0.025 * Math.abs(big) - 0.02 * ahh], s: [1 + 0.03 * ahh, 1 + 0.03 * ahh] },
        { c: [0.48, 0.3], r: [0.16, 0.12], p: [0.48, 0.42], rot: -4 * big - 2 * slow - 6 * ahh },
      ];
    },
    frame(t, card, dt) {
      if (t < 4.5 && Math.random() < dt * 6) card.emit(T.featherTex(), { u: rnd(0.15, 0.85), v: rnd(0.35, 0.95), vv: rnd(-0.35, -0.15), vu: rnd(-0.1, 0.1), life: 2.0, size: rnd(0.07, 0.12), spin: rnd(-1.5, 1.5), wobble: 0.1 });
    },
    events: [
      ...[[0.3, 'UP', 0.25], [0.6, 'DOWN', 0.75], [0.95, 'UP', 0.25], [1.25, 'DOWN', 0.75]].map(([at, w, u]) => ({ at, fn: (c) => c.emit(T.wordTex(w, '#ff3d8b'), { u, v: w === 'UP' ? 0.2 : 0.62, vv: w === 'UP' ? -0.25 : 0.15, life: 0.8, size: 0.1, grow: 0.3, rot0: w === 'UP' ? -0.15 : 0.15 }) })),
      { at: 1.85, fn: (c, sound) => sound('a-is-for-ahh') },
      { at: 3.95, fn: (c) => { c.emit(T.wordTex('Ahhh', '#ff3d8b'), { u: 0.72, v: 0.22, vv: -0.15, life: 1.0, size: 0.12, grow: 0.4, rot0: 0.12 }); for (let i = 0; i < 6; i++) c.emit(T.emojiTex('💗'), { u: rnd(0.3, 0.7), v: rnd(0.25, 0.4), vu: rnd(-0.3, 0.3), vv: rnd(-0.6, -0.3), life: 1.0, size: 0.07, wobble: 0.06 }); } },
    ],
  },

  // ⑦ 粉色下雪 + 发抖：w3t Christmas
  pinkSnow: {
    dur: 3.0, rest: 1.0, sfxAt: 0.5,
    idle: (t) => [breathe(t), { c: [0.53, 0.1], r: [0.16, 0.08], t: [0, -0.004 * Math.max(0, S(t * 2.5))] }],
    regions(t) {
      const sh = E.env(t, 0.5, 2.5, 0.15);
      return [
        { c: [0.5, 0.6], r: [0.65, 0.62], p: [0.5, 1], t: [0.0045 * S(t * PI2 * 13) * sh, 0] },
        { c: [0.53, 0.1], r: [0.17, 0.09], t: [0, -0.018 * Math.abs(S(t * PI2 * 3)) * sh] },
        { c: [0.18, 0.62], r: [0.2, 0.25], s: [1 + 0.04 * S(t * 15) * sh, 1 + 0.04 * S(t * 15 + 1) * sh] },
        { c: [0.83, 0.58], r: [0.2, 0.26], s: [1 + 0.04 * S(t * 15 + 2) * sh, 1 + 0.04 * S(t * 15 + 3) * sh] },
      ];
    },
    frame(t, card, dt) {
      if (t < 2.7 && Math.random() < dt * 22) card.emit(Math.random() < 0.3 ? T.emojiTex('❄️') : T.dotTex(), { u: rnd(0, 1), v: -0.02, vv: rnd(0.25, 0.45), life: 2.6, size: rnd(0.02, 0.05), wobble: 0.06, add: true });
      if (t > 1.9 && t < 2.6 && Math.random() < dt * 6) card.emit(T.emojiTex('💧'), { u: rnd(0.3, 0.7), v: rnd(0.45, 0.6), vv: 0.2, g: 1.2, life: 0.9, size: 0.05, rot0: 0 });
    },
    events: [{ at: 2.1, fn: (c, sound) => sound('wet') }],
  },

  // ⑧ 放大 + 眨眼：All I want for Christmas is D
  glamWink: {
    dur: 3.2, rest: 1.0, sfxAt: 0.3,
    idle: (t) => [breathe(t), { c: [0.15, 0.6], r: [0.2, 0.5], p: [0.2, 0.1], rot: S(t * 1.4) * 1.2 }, { c: [0.85, 0.6], r: [0.2, 0.5], p: [0.8, 0.1], rot: -S(t * 1.4) * 1.2 }],
    regions(t) {
      const z = E.inOut(E.seg(t, 0, 1.3)) * (1 - E.inOut(E.seg(t, 2.7, 3.2)));
      const wink = E.env(t, 1.55, 2.0, 0.07);
      const brow = E.env(t, 1.45, 2.2, 0.12);
      return [
        { c: [0.5, 0.5], r: [8, 8], p: [0.46, 0.5], s: [1 + 0.07 * z, 1 + 0.07 * z] },
        { c: [0.57, 0.425], r: [0.075, 0.05], p: [0.57, 0.43], s: [1, 1 - 0.85 * wink] },
        { c: [0.335, 0.39], r: [0.09, 0.06], t: [0, -0.014 * brow] },
        { c: [0.45, 0.68], r: [0.12, 0.06], s: [1 + 0.05 * brow, 1 - 0.05 * brow] },
        { c: [0.15, 0.6], r: [0.2, 0.5], p: [0.2, 0.1], rot: S(t * 4) * 2.5 * z },
        { c: [0.85, 0.6], r: [0.2, 0.5], p: [0.8, 0.1], rot: -S(t * 4) * 2.5 * z },
      ];
    },
    events: [
      { at: 1.6, fn: (c) => { c.emit(T.sparkleTex(), { u: 0.64, v: 0.38, life: 0.7, size: 0.12, grow: 0.6, add: true, spin: 2 }); c.emit(T.sparkleTex(), { u: 0.68, v: 0.47, life: 0.6, size: 0.07, grow: 0.6, add: true }); } },
      { at: 1.7, fn: (c) => c.emit(T.wordTex('D', '#ff3d8b'), { u: 0.85, v: 0.2, vv: -0.1, life: 1.2, size: 0.16, grow: 0.4 }) },
    ],
  },

  // ⑨ 槲寄生掉下来 + 嘟嘴亲
  mistletoeKiss: {
    dur: 3.0, rest: 1.0, sfxAt: 0.9,
    idle: (t) => [breathe(t), { c: [0.58, 0.43], r: [0.12, 0.06], s: [1 - 0.04 * Math.max(0, S(t * 1.7)), 1 + 0.03 * Math.max(0, S(t * 1.7))] }],
    regions(t) {
      const p = E.env(t, 0.85, 2.4, 0.15) * (0.85 + 0.15 * S(t * 12));
      const lean = E.env(t, 0.6, 2.6, 0.3);
      return [
        { c: [0.54, 0.38], r: [0.48, 0.42], p: [0.54, 0.8], rot: -4 * lean },
        { c: [0.58, 0.43], r: [0.13, 0.065], s: [1 - 0.2 * p, 1 + 0.16 * p], t: [0, 0.004 * p] },
      ];
    },
    frame(t, card) {
      const k = E.back(E.seg(t, 0, 0.55));
      card.prop('mist', T.mistletoeTex(), { u: 0.52, v: -0.42 + 0.5 * k, size: 0.3, rot: S(t * 2.5) * 7 });
    },
    events: [1.1, 1.5, 1.9].map(at => ({ at, fn: (c) => c.emit(T.emojiTex('💋'), { u: 0.72, v: 0.45, vu: rnd(0.35, 0.6), vv: rnd(-0.35, -0.1), life: 0.9, size: 0.07, grow: 1.8, fade: 0.4 }) })),
  },

  // ⑩ 自拍连拍闪光：merry quickie Christmas
  selfieFlash: {
    dur: 2.8, rest: 1.0, sfxAt: 0.1,
    idle: (t) => [breathe(t), { c: [0.74, 0.6], r: [0.22, 0.2], p: [0.8, 0.85], rot: S(t * 1.5) * 2 }],
    regions(t, card) {
      const shots = [0.45, 1.15, 1.85];
      let f = 0; for (const s of shots) if (t > s) f = Math.max(f, 1 - (t - s) / 0.28);
      card.uniforms.uFlash.value = Math.max(0, f) * 0.85;
      const pose = t < 0.45 ? 0 : t < 1.15 ? 1 : t < 1.85 ? 2 : 3;
      const rots = [0, -6, 5, -2], hands = [[0, 0], [0.01, -0.03], [-0.02, 0.015], [0, -0.01]];
      return [
        { c: [0.52, 0.38], r: [0.52, 0.45], p: [0.52, 0.85], rot: rots[pose] },
        { c: [0.74, 0.6], r: [0.22, 0.2], p: [0.8, 0.85], t: hands[pose], rot: pose * 3 },
      ];
    },
    reset(card) { card.uniforms.uFlash.value = 0; },
    events: [0.45, 1.15, 1.85].map(at => ({ at, fn: (c) => c.emit(T.emojiTex('📸'), { u: 0.88, v: 0.1, life: 0.5, size: 0.1, grow: 0.5 }) })),
  },

  // ⑪ 吐舌头甩甩
  tongueWag: {
    dur: 2.4, rest: 1.0, sfxAt: 0.3, sfxRepeat: [0.9],
    idle: (t) => [breathe(t), { c: [0.525, 0.61], r: [0.075, 0.1], p: [0.515, 0.54], rot: S(t * 3.2) * 4 }],
    regions(t) {
      const k = E.env(t, 0.25, 2.1, 0.15);
      return [
        { c: [0.5, 0.47], r: [0.5, 0.55], p: [0.5, 0.95], rot: 2.2 * S(t * PI2 * 5.5) * k },
        { c: [0.5, 0.2], r: [0.5, 0.18], t: [0.008 * S(t * PI2 * 4.5) * k, -0.006 * Math.abs(S(t * PI2 * 4.5)) * k] },
        { c: [0.525, 0.615], r: [0.08, 0.105], p: [0.515, 0.54], rot: 16 * S(t * PI2 * 3.6) * k, s: [1, 1 + 0.08 * k] },
      ];
    },
    events: [0.5, 1.0, 1.5].map(at => ({ at, fn: (c) => c.emit(T.emojiTex('💦'), { u: 0.53 + rnd(-0.12, 0.12), v: 0.72, vu: rnd(-0.3, 0.3), vv: -0.4, g: 1.5, life: 0.9, size: 0.06 }) })),
  },

  // ⑫ 爵士手 + 瞪眼：Oh my god
  jazzHands: {
    dur: 2.8, rest: 1.0, sfxAt: 0.2,
    idle: (t) => [breathe(t), { c: [0.11, 0.6], r: [0.14, 0.27], p: [0.12, 0.92], rot: S(t * 2) * 2 }, { c: [0.88, 0.6], r: [0.14, 0.27], p: [0.86, 0.92], rot: -S(t * 2) * 2 }],
    regions(t) {
      const k = E.env(t, 0.2, 2.5, 0.12), x = t * PI2 * 7;
      const eye = E.env(t, 0.3, 2.3, 0.1);
      return [
        { c: [0.11, 0.6], r: [0.15, 0.28], p: [0.12, 0.93], rot: 13 * S(x) * k },
        { c: [0.88, 0.6], r: [0.15, 0.28], p: [0.86, 0.93], rot: -13 * S(x + 1) * k },
        { c: [0.39, 0.39], r: [0.07, 0.05], s: [1 + 0.15 * eye, 1 + 0.6 * eye], soft: 0.3 },
        { c: [0.62, 0.385], r: [0.07, 0.05], s: [1 + 0.15 * eye, 1 + 0.6 * eye], soft: 0.3 },
        { c: [0.52, 0.66], r: [0.15, 0.12], s: [1, 1 + 0.1 * k] },
      ];
    },
    events: [{ at: 0.35, fn: (c) => { for (let i = 0; i < 24; i++) c.emit(T.emojiTex(['🎉', '✨', '💖', '⭐'][i % 4]), { u: 0.5, v: 0.45, vu: rnd(-1.1, 1.1), vv: rnd(-1.3, -0.4), g: 1.6, life: 1.5, size: rnd(0.05, 0.08), spin: rnd(-4, 4), drag: 0.6 }); } }],
  },

  // ⑬ 光环变恶魔角：Naughty or nice
  naughtyOrNice: {
    dur: 3.0, rest: 1.0, sfxAt: 1.4,
    idle: (t) => [breathe(t), { c: [0.27, 0.47], r: [0.1, 0.12], p: [0.2, 0.9], t: [0, 0.004 * Math.max(0, S(t * 2))] }],
    regions(t) {
      const tap = E.env(t, 0.25, 1.2, 0.1) * Math.abs(S(t * PI2 * 3));
      const sass = E.env(t, 1.3, 2.8, 0.2);
      return [
        { c: [0.27, 0.47], r: [0.11, 0.13], p: [0.2, 0.9], t: [0, 0.014 * tap] },
        { c: [0.56, 0.36], r: [0.46, 0.42], p: [0.56, 0.82], rot: -5 * sass },
        { c: [0.37, 0.41], r: [0.12, 0.08], s: [1 - 0.06 * sass, 1 + 0.08 * sass] },
      ];
    },
    frame(t, card) {
      const flip = E.seg(t, 1.15, 1.35);
      const haloIn = E.out(E.seg(t, 0.1, 0.45));
      card.prop('halo', T.haloTex(), { u: 0.6, v: 0.11 + S(t * 3) * 0.008, size: 0.1, sx: 1 - flip, opacity: haloIn * (1 - flip) });
      const hk = E.back(E.seg(t, 1.3, 1.6));
      card.prop('horns', T.hornsTex(), { u: 0.62, v: 0.1 + (1 - hk) * 0.05, size: 0.13 * Math.max(0.01, hk), rot: -6, opacity: E.seg(t, 1.3, 1.36) });
    },
    events: [
      { at: 1.3, fn: (c) => { for (let i = 0; i < 8; i++) c.emit(T.sparkleTex(), { u: 0.62 + rnd(-0.12, 0.12), v: 0.1 + rnd(-0.03, 0.05), vu: rnd(-0.3, 0.3), vv: rnd(-0.3, 0.1), life: 0.6, size: rnd(0.04, 0.08), add: true }); } },
      { at: 1.45, fn: (c) => c.emit(T.wordTex('naughty', '#e0123c'), { u: 0.8, v: 0.62, vv: -0.12, life: 1.4, size: 0.1, grow: 0.3, rot0: -0.1 }) },
      { at: 2.15, fn: (c, sound) => { sound('kinky'); c.emit(T.wordTex('kinky', '#b5001e'), { u: 0.3, v: 0.16, vv: -0.12, life: 1.0, size: 0.1, grow: 0.3, rot0: 0.12 }); } },
    ],
  },

  // ⑭ 唱歌麦克风抖：Last Christmas I gave you my 布迪
  micDrop: {
    dur: 2.6, rest: 1.0, sfxAt: 0.35, sfxRepeat: [0.95],
    idle: (t) => [breathe(t), { c: [0.27, 0.52], r: [0.16, 0.32], p: [0.32, 0.88], rot: S(t * 2.2) * 2 }],
    regions(t) {
      const k = E.env(t, 0.2, 2.4, 0.15);
      return [
        { c: [0.27, 0.52], r: [0.17, 0.34], p: [0.32, 0.88], rot: 6 * S(t * PI2 * 5) * k },
        { c: [0.46, 0.35], r: [0.17, 0.36], p: [0.46, 0.74], rot: 4 * S(t * PI2 * 2.4) * k, t: [0, -0.012 * Math.abs(S(t * PI2 * 2.4)) * k] },
      ];
    },
    frame(t, card, dt) {
      if (t > 0.3 && t < 2.2 && Math.random() < dt * 4.5) card.emit(T.ringTex(), { u: 0.14, v: 0.54, life: 0.7, size: 0.08, grow: 3.5, add: true, fade: 0.7 });
      if (t > 0.3 && t < 2.3 && Math.random() < dt * 3.5) card.emit(T.emojiTex(Math.random() < 0.5 ? '🎵' : '🍑'), { u: rnd(0.6, 0.95), v: rnd(0.5, 0.8), vv: -0.35, life: 1.3, size: 0.08, wobble: 0.08 });
    },
  },

  // ⑮ 圣诞帽掉头上 + 大笑：Ho ho 霍尼
  santaHat: {
    dur: 2.8, rest: 1.0, sfxAt: 0.75, sfxRepeat: [0.75],
    idle: (t) => [breathe(t), { c: [0.49, 0.65], r: [0.15, 0.11], s: [1, 1 + 0.025 * Math.max(0, S(t * 2))] }],
    regions(t) {
      const k = E.env(t, 0.6, 2.5, 0.12), x = t * PI2 * 6.5;
      const land = E.wob(t - 0.55, 3, 0.4);
      return [
        { c: [0.5, 0.55], r: [0.62, 0.62], p: [0.5, 1.05], rot: 3 * S(x) * k, s: [1 - 0.02 * land, 1 + 0.03 * land] },
        { c: [0.49, 0.65], r: [0.16, 0.12], s: [1, 1 + 0.09 * Math.abs(S(x)) * k] },
        { c: [0.37, 0.4], r: [0.08, 0.05], s: [1, 1 - 0.5 * k] }, // 笑到眯眼
        { c: [0.62, 0.42], r: [0.08, 0.05], s: [1, 1 - 0.5 * k] },
      ];
    },
    frame(t, card) {
      const k = E.bounce(E.seg(t, 0, 0.6));
      const sq = E.wob(t - 0.6, 3, 0.4);
      card.prop('hat', T.santaHatTex(), { u: 0.5 + S(t * PI2 * 6.5) * 0.004 * E.env(t, 0.6, 2.5, 0.12), v: -0.55 + 0.68 * k, size: 0.42, rot: -10, sx: 1 + 0.08 * sq, sy: 1 - 0.08 * sq });
      if (t > 0.6 && t < 2.4 && Math.random() < 0.15) card.emit(T.dotTex(), { u: rnd(0, 1), v: -0.02, vv: 0.35, life: 2, size: rnd(0.02, 0.04), add: true, wobble: 0.05 });
    },
    events: [0.85, 1.35].map((at, i) => ({ at, fn: (c) => c.emit(T.wordTex('HO HO', '#e3122e'), { u: i ? 0.2 : 0.8, v: 0.3, vv: -0.15, life: 1.0, size: 0.11, grow: 0.4, rot0: i ? 0.2 : -0.2 }) })),
  },

  // ⑯ 逛街 + 包里掉礼物：slip a 丢豆 under the tree
  giftStrut: {
    dur: 2.8, rest: 1.0, sfxAt: 1.0, sfxRepeat: [0.55],
    idle: (t) => [breathe(t), { c: [0.62, 0.84], r: [0.09, 0.12], p: [0.6, 0.68], rot: S(t * 2) * 3 }],
    regions(t) {
      const k = E.env(t, 0.05, 2.7, 0.2), x = t * PI2 * 2.2;
      return [
        zoomIn(t, 0.53, 0.5, 1.45, 2.8),
        { c: [0.5, 0.58], r: [0.2, 0.48], p: [0.5, 0.99], t: [0, -0.012 * Math.abs(S(x)) * k], rot: 3 * S(x / 2) * k },
        { c: [0.62, 0.84], r: [0.1, 0.13], p: [0.6, 0.68], rot: 16 * S(x + 1) * k },
      ];
    },
    frame(t, card, dt) {
      if (t > 1.0 && t < 2.1 && Math.random() < dt * 9) card.emit(T.emojiTex('🎁'), { u: 0.63, v: 0.76, vu: rnd(-0.35, 0.45), vv: rnd(-1.1, -0.6), g: 1.8, life: 1.4, size: rnd(0.09, 0.13), spin: rnd(-4, 4) });
    },
    events: [{ at: 0.35, fn: (c, sound) => { sound('papi'); c.emit(T.wordTex('papi', '#e3122e'), { u: 0.78, v: 0.2, vv: -0.15, life: 1.0, size: 0.1, grow: 0.3, rot0: 0.12 }); } }],
  },
};

// ---------------- 通讯录英雄：名场面视频卡 ----------------
// 树上挂的是封面；抓到面前从头播（带原声，音乐让一让），圣诞帽跟着脸走；播完停一下再循环
// 脸的位置是 tools/make_cards.py 用苹果 Vision 预先算好的（每秒 15 帧）
const HAT_AR = 512 / 420; // 圣诞帽贴图宽高比
function faceAt(card, t) {
  const F = card.faces; if (!F) return null;
  const n = F.f.length, x = Math.max(0, t * F.fps), i = Math.min(Math.floor(x), n - 1), j = Math.min(i + 1, n - 1), a = Math.min(1, x - i);
  const f0 = F.f[i], f1 = F.f[j];
  return f0.map((v, k) => v + (f1[k] - v) * a);
}
// 脸 → 帽子（照片坐标 u,v；size 是照片高度的倍数；rot 顺时针度数）
// f = [眉心x, 眉心y, 眉心到下巴, 脸宽, 歪头]，见 tools/faces.swift
function hatFor(card, f) {
  const A = card.A, [bx, by, L, w, tilt] = f;
  const W = Math.min(1.45 * w * A, 0.9 * A), size = W / HAT_AR; // 帽子宽（以照片高为单位），最宽不超过照片
  const ux = Math.sin(tilt), uy = -Math.cos(tilt); // 头顶方向
  const d = 0.32 * L + 0.32 * size; // 帽檐压在眉毛往上 1/3 个脸长（额头），帽子中心再往上 0.32 个帽高
  return { u: (bx * A + ux * d) / A + (card.def.hatDx || 0), v: by + uy * d, size, rot: tilt * 180 / Math.PI }; // hatDx：个别脸认偏了，手动挪
}
const BURST = () => [T.emojiTex('🍆'), T.sockTex(), T.emojiTex('🎁'), T.emojiTex('🍆'), T.sockTex(), T.emojiTex('❄️')]; // 🧦 换成画的耐克白袜
ACTS.clip = {
  dur: 6, rest: 0.9, sfxAt: 1e9, // 不放杯糕姐原声，用视频自己的声音
  setup(card) {
    const v = card.video = document.createElement('video');
    v.src = card.def.video; v.preload = 'auto'; v.playsInline = true; v.crossOrigin = 'anonymous';
    v.addEventListener('loadedmetadata', () => { card.dur = v.duration; });
    card.videoTex = new THREE.VideoTexture(v); card.videoTex.colorSpace = THREE.SRGBColorSpace;
    card.posterTex = card.uniforms.map.value;
    fetch(card.def.faces).then(r => r.json()).then((F) => {
      // 没找到脸的帧，用前后最近的一帧补上
      let last = F.f.find(Boolean) || [0.5, 0.3, 0.3, 0.4, 0];
      F.f = F.f.map(x => (x ? (last = x) : last));
      card.faces = F;
    }).catch(() => {});
    card.hat = null;
  },
  reset(card) { const v = card.video; v.pause(); try { v.currentTime = 0; } catch (e) { /* 还没加载好 */ } },
  stop(card) { card.uniforms.map.value = card.posterTex; },
  idle(t, card) { // 树上：帽子戴在封面那一帧的脸上，轻轻晃
    const f = faceAt(card, card.def.posterT || 0);
    if (f) { const p = hatFor(card, f); card.hat = p; card.prop('hat', T.santaHatTex(), { ...p, rot: p.rot + S(t * 1.6) * 4 }); }
    return [breathe(t)];
  },
  regions: () => [],
  frame(t, card, dt) {
    const v = card.video;
    const f = faceAt(card, v.readyState >= 2 ? v.currentTime : 0);
    if (!f) return;
    const p = hatFor(card, f), k = card.hat ? 1 - Math.exp(-dt * 16) : 1;
    const h = card.hat = card.hat || p;
    for (const key of ['u', 'v', 'size', 'rot']) h[key] += (p[key] - h[key]) * k;
    card.prop('hat', T.santaHatTex(), h);
  },
  events: [{ at: 0, fn: (card) => {
    const v = card.video;
    card.uniforms.map.value = card.videoTex;
    v.muted = !(ACTS.clip.hooks?.sfxOn() ?? true);
    try { v.currentTime = 0; } catch (e) { /* 还没加载好 */ }
    v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); // 浏览器不让出声时至少画面要动
    ACTS.clip.hooks?.duck(card.dur || 6);
    const bt = BURST();
    for (let i = 0; i < 16; i++) card.emit(bt[i % bt.length], { u: rnd(0.05, 0.95), v: 1.0, vu: rnd(-0.45, 0.45), vv: rnd(-1.6, -0.9), g: 2.4, life: rnd(1.1, 1.6), size: rnd(0.08, 0.12), spin: rnd(-4, 4) });
  } }],
};
