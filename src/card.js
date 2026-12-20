// 一张拍立得：白框 + 会动的照片（局部变形）+ 道具和小粒子
import * as THREE from 'three';
import { polaroid, hollyTex, nameTagTex } from './textures.js';
import { ACTS } from './acts.js';

const MAXR = 8;
const VERT = /* glsl */`
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const FRAG = /* glsl */`
uniform sampler2D map; uniform sampler2D map2;
uniform float uSwap; uniform float uA; uniform float uFlash; uniform float uDim; uniform float uOpacity; uniform float uBright;
uniform int uN;
uniform vec4 uC[${MAXR}]; uniform vec4 uT[${MAXR}]; uniform vec4 uS[${MAXR}];
varying vec2 vUv;
void main(){
  vec2 p = vec2(vUv.x*uA, 1.0-vUv.y);
  for(int i=0;i<${MAXR};i++){
    if(i>=uN) break;
    vec2 d = (p-uC[i].xy)/uC[i].zw;
    float w = 1.0 - smoothstep(uT[i].w, 1.0, length(d));
    if(w<=0.0) continue;
    vec2 P = uS[i].zw;
    vec2 q = p - P - uT[i].xy*w;
    float a = -uT[i].z*w; float ca=cos(a), sa=sin(a);
    q = vec2(ca*q.x - sa*q.y, sa*q.x + ca*q.y);
    q /= mix(vec2(1.0), uS[i].xy, w);
    p = P + q;
  }
  vec2 uv = clamp(vec2(p.x/uA, 1.0-p.y), 0.002, 0.998);
  vec4 c = mix(texture2D(map, uv), texture2D(map2, uv), uSwap);
  c.rgb = mix(c.rgb, vec3(1.0), uFlash);
  c.rgb *= (1.0-uDim)*uBright;
  gl_FragColor = vec4(c.rgb, uOpacity);
  #include <colorspace_fragment>
}`;

export const FRAME = { side: 0.055, top: 0.055, bottom: 0.3 };
const planeGeo = new THREE.PlaneGeometry(1, 1);

export class Card {
  constructor(def, loader, index) {
    this.def = def; this.index = index;
    this.act = ACTS[def.act];
    const A = def.aspect;
    this.A = A;
    this.ph = 1 / Math.sqrt(A); this.pw = Math.sqrt(A);
    if (this.pw > 1.25) { this.pw = 1.25; this.ph = 1.25 / A; }
    const f = this.frameSize = { side: FRAME.side, top: FRAME.top, bottom: FRAME.bottom, w: this.pw + FRAME.side * 2, h: this.ph + FRAME.top + FRAME.bottom };
    this.photoCy = f.h / 2 - f.top - this.ph / 2;

    this.group = new THREE.Group();
    this.inner = new THREE.Group(); // 晃动用
    this.group.add(this.inner);

    // 白框
    this.pol = polaroid(this.pw, this.ph, f);
    this.frameMat = new THREE.MeshBasicMaterial({ map: this.pol.texture, transparent: true, side: THREE.DoubleSide, color: new THREE.Color(0.66, 0.66, 0.66) });
    this.frame = new THREE.Mesh(planeGeo, this.frameMat);
    this.frame.scale.set(f.w, f.h, 1);
    this.frame.userData.card = this;
    this.inner.add(this.frame);
    // 左上角一枝冬青
    const holly = new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ map: hollyTex(), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    holly.scale.set(0.42, 0.42 * 220 / 256, 1); holly.position.set(-f.w / 2 + 0.1, f.h / 2 - 0.08, 0.015); holly.rotation.z = 0.25; holly.renderOrder = 7;
    this.inner.add(holly);
    // 冬青上挂一张礼物吊牌，写名字
    if (def.who) {
      const tt = nameTagTex(def.who), ar = tt.image.width / tt.image.height;
      const tag = new THREE.Mesh(planeGeo, new THREE.MeshBasicMaterial({ map: tt, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      const th = 0.2; tag.scale.set(th * ar, th, 1);
      tag.position.set(-f.w / 2 + th * ar * 0.18, f.h / 2 - 0.3, 0.014); tag.rotation.z = 0.2; tag.renderOrder = 6;
      this.inner.add(tag); this.tag = tag;
    }
    // 照片背面（转到背面时看到的是纸）
    // 照片
    const t = loader.load(def.src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    this.alts = (def.alts || []).map(s => { const x = loader.load(s); x.colorSpace = THREE.SRGBColorSpace; return x; });
    const t2 = this.alts[0] || t;
    this.uniforms = {
      map: { value: t }, map2: { value: t2 }, uSwap: { value: 0 }, uA: { value: A }, uFlash: { value: 0 }, uDim: { value: 0 }, uOpacity: { value: 1 }, uBright: { value: 0.8 },
      uN: { value: 0 },
      uC: { value: Array.from({ length: MAXR }, () => new THREE.Vector4(0, 0, 1, 1)) },
      uT: { value: Array.from({ length: MAXR }, () => new THREE.Vector4()) },
      uS: { value: Array.from({ length: MAXR }, () => new THREE.Vector4(1, 1, 0, 0)) },
    };
    this.photoMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.uniforms, transparent: true });
    this.photo = new THREE.Mesh(planeGeo, this.photoMat);
    this.photo.scale.set(this.pw, this.ph, 1);
    this.photo.position.set(0, this.photoCy, 0.002);
    this.photo.userData.card = this;
    this.inner.add(this.photo);

    this.layer = new THREE.Group(); // 道具层（在照片前面）
    this.layer.position.z = 0.01;
    this.inner.add(this.layer);
    this.props = {};
    this.particles = [];
    this.actT = -1;
    this.firedEvents = new Set();
    this.loader = loader;
    this.act.setup?.(this);
  }

  setCaption(text) { this.pol.draw(text); }

  // 照片坐标 (u,v) → 卡片本地坐标
  local(u, v) { return [(u - 0.5) * this.pw, this.photoCy + (0.5 - v) * this.ph]; }

  // 固定道具：key 唯一，size 是照片高度的倍数
  prop(key, tex, o = {}) {
    let m = this.props[key];
    if (!m) {
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 });
      m = new THREE.Mesh(planeGeo, mat);
      m.renderOrder = 5;
      this.layer.add(m);
      this.props[key] = m;
      const img = tex.image; m.userData.ar = img ? img.width / img.height : 1;
    }
    if (o.u !== undefined) {
      const [x, y] = this.local(o.u, o.v);
      m.position.set(x, y, o.z || 0.01);
    }
    const s = (o.size || 0.3) * this.ph;
    m.scale.set(s * m.userData.ar * (o.sx || 1), s * (o.sy || 1), 1);
    m.rotation.z = -(o.rot || 0) * Math.PI / 180;
    m.material.opacity = o.opacity ?? 1;
    m.visible = m.material.opacity > 0.001;
    return m;
  }
  hideProps() { for (const k in this.props) { this.props[k].visible = false; this.props[k].material.opacity = 0; } }

  // 小粒子：u,v 起点；vu,vv 速度（照片高度/秒）；g 重力
  emit(tex, o) {
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending });
    const m = new THREE.Mesh(planeGeo, mat);
    m.renderOrder = 6;
    const [x, y] = this.local(o.u, o.v);
    m.position.set(x, y, 0.02 + Math.random() * 0.02);
    const img = tex.image; const ar = img ? img.width / img.height : 1;
    const p = { m, vx: (o.vu || 0) * this.ph, vy: -(o.vv || 0) * this.ph, g: (o.g || 0) * this.ph, life: o.life || 1.2, age: 0, size: (o.size || 0.08) * this.ph, ar, spin: o.spin || 0, grow: o.grow || 0, fade: o.fade ?? 0.35, drag: o.drag || 0, wobble: o.wobble || 0, ph: Math.random() * 6 };
    m.rotation.z = o.rot0 ?? (Math.random() - 0.5) * 0.6;
    this.layer.add(m);
    this.particles.push(p);
    return p;
  }

  clearParticles() { for (const p of this.particles) { this.layer.remove(p.m); p.m.material.dispose(); } this.particles = []; }

  play() { this.actT = 0; this.firedEvents.clear(); this.clearParticles(); this.hideProps(); this.act.reset?.(this); }
  stop() { this.actT = -1; this.clearParticles(); this.hideProps(); this.act.reset?.(this); this.act.stop?.(this); this.uniforms.uFlash.value = 0; }

  setRegions(list) {
    const A = this.A, u = this.uniforms;
    const n = Math.min(list.length, MAXR);
    for (let i = 0; i < n; i++) {
      const r = list[i];
      const c = r.c, rr = r.r || [0.2, 0.2], t = r.t || [0, 0], s = r.s || [1, 1], p = r.p || c;
      u.uC.value[i].set(c[0] * A, c[1], Math.max(1e-3, rr[0] * A), Math.max(1e-3, rr[1]));
      u.uT.value[i].set(t[0] * A, t[1], (r.rot || 0) * Math.PI / 180, r.soft ?? 0.35);
      u.uS.value[i].set(s[0], s[1], p[0] * A, p[1]);
    }
    u.uN.value = n;
  }

  // dt 秒；time 全局时间；sound(name) 放音效
  update(dt, time, sound) {
    const act = this.act;
    if (this.actT >= 0) {
      this.actT += dt;
      const t = this.actT;
      for (const [i, e] of (act.events || []).entries()) {
        if (t >= e.at && !this.firedEvents.has(i)) { this.firedEvents.add(i); e.fn(this, sound); }
      }
      if (!this.firedEvents.has('sfx') && t >= (act.sfxAt ?? 0.15)) {
        this.firedEvents.add('sfx');
        sound(this.def.sfx);
        for (const extra of act.sfxRepeat || []) setTimeout(() => this.actT >= 0 && sound(this.def.sfx), extra * 1000);
      }
      this.setRegions(act.regions(t, this) || []);
      act.frame?.(t, this, dt);
      const dur = this.dur ?? act.dur; // 视频卡按视频实际长度
      if (t > dur) { // 循环：停一会儿再来
        if (t > dur + (act.rest ?? 1.4)) this.play();
      }
    } else {
      this.setRegions(act.idle ? act.idle(time + this.index * 1.7, this) : []);
    }
    // 粒子
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age > p.life) { this.layer.remove(p.m); p.m.material.dispose(); this.particles.splice(i, 1); continue; }
      p.vy -= p.g * dt;
      p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt;
      p.m.position.x += (p.vx + Math.sin(p.age * 5 + p.ph) * p.wobble * this.ph) * dt;
      p.m.position.y += p.vy * dt;
      p.m.rotation.z += p.spin * dt;
      const k = p.age / p.life;
      const s = p.size * (1 + p.grow * k) * Math.min(1, p.age / 0.08);
      p.m.scale.set(s * p.ar, s, 1);
      p.m.material.opacity = k > 1 - p.fade ? (1 - k) / p.fade : 1;
    }
  }
}

export { E } from './ease.js';
