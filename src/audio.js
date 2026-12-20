// 音效（杯糕姐原声）+ 八音盒 Jingle Bells（公版旋律，现场合成）
export class Audio {
  constructor() {
    this.ctx = null; this.buffers = {}; this.sfxOn = true; this.musicOn = false; this.musicTimer = null;
    this.hornyVol = 1.0; // 霍尼版比八音盒小 6 分贝，放大到一样响
  }
  async init(names) {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.master = this.ctx.createGain(); this.master.gain.value = 1; this.master.connect(this.ctx.destination);
    this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = 2.2; // 原声偏小，放大一些
    const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -6; comp.ratio.value = 8;
    this.sfxGain.connect(comp); comp.connect(this.master);
    this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = 0.16; this.musicGain.connect(this.master);
    await Promise.all(names.map(async (n) => {
      try {
        const r = await fetch(`assets/sfx/${n}.m4a`);
        this.buffers[n] = await this.ctx.decodeAudioData(await r.arrayBuffer());
      } catch (e) { console.warn('音效加载失败', n, e); }
    }));
  }
  resume() { this.ctx?.state === 'suspended' && this.ctx.resume(); }
  play(name, vol = 1) {
    if (!this.ctx || !this.sfxOn) return;
    if (name === '__pop') return this.pop();
    const b = this.buffers[name]; if (!b) return;
    const s = this.ctx.createBufferSource(); s.buffer = b;
    const g = this.ctx.createGain(); g.gain.value = vol;
    s.connect(g); g.connect(this.sfxGain); s.start();
    this.duck(b.duration);
  }
  duck(d) { // 放原声时音乐让一让
    if (!this.musicOn) return;
    const g = this.musicGain.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t); g.setTargetAtTime(0.05, t, 0.05); g.setTargetAtTime(0.16, t + d, 0.3);
  }
  pop() { // 假发「啵」一声飞走
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(1300, t + 0.12);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.2);
    for (let i = 0; i < 3; i++) this.bell(1800 + i * 500, t + 0.05 + i * 0.04, 0.06, 0.4);
  }
  whoosh(up = true) {
    if (!this.ctx || !this.sfxOn) return;
    const t = this.ctx.currentTime, len = 0.9;
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * len, this.ctx.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(up ? 300 : 3000, t); f.frequency.exponentialRampToValueAtTime(up ? 3500 : 250, t + len);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35, t + 0.15); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    src.connect(f); f.connect(g); g.connect(this.master); src.start(t); src.stop(t + len);
    // 一串叮叮
    for (let i = 0; i < 6; i++) this.bell((up ? 1200 : 2400) * Math.pow(up ? 1.12 : 0.89, i), t + i * 0.06, 0.08, 0.6);
  }
  bell(freq, t, vol = 0.2, dur = 1.2, dest) {
    const o = this.ctx.createOscillator(), o2 = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = 'sine'; o.frequency.value = freq; o2.type = 'sine'; o2.frequency.value = freq * 2.76;
    const g2 = this.ctx.createGain(); g2.gain.value = 0.25;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(dest || this.master);
    o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  // 背景音乐：八音盒 4 秒 + 杯糕姐霍尼版 4 秒，轮流放，都是 Jingle Bells 副歌，同速同调（降 B 调，每拍 0.263 秒）
  // 八音盒唱「Oh what fun it is to ride...」，霍尼版接「Jingle bells, jingle bells, jingle all the way」，正好是歌的顺序
  setMusic(on) {
    this.musicOn = on;
    clearTimeout(this.musicTimer);
    if (this.musicBus) { // 停掉已经排好的音
      const b = this.musicBus, t = this.ctx.currentTime;
      b.gain.setTargetAtTime(0, t, 0.08); setTimeout(() => b.disconnect(), 600);
      this.musicBus = null;
    }
    if (on && this.ctx) {
      this.musicBus = this.ctx.createGain(); this.musicBus.connect(this.musicGain);
      this.phrase = 0; this.nextAt = this.ctx.currentTime + 0.15;
      this.schedule();
    }
  }
  schedule() {
    if (!this.musicOn || !this.musicBus) return;
    const Q = 0.263, P = 16 * Q, K = Math.pow(2, -2 / 12); // K：从 C 调移到降 B 调
    const T = this.nextAt, bus = this.musicBus;
    if (this.phrase % 2 === 0) {
      const N = { C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, G4: 392 };
      const mel = [['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5], ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2]];
      let t = T;
      for (const [n, d] of mel) { this.bell(N[n] * 2 * K, t, 0.5, d * Q * 3, bus); t += d * Q; }
      ['F5', 'C5', 'G4', 'G4'].forEach((b, i) => this.bell(N[b] / 2 * K, T + i * 4 * Q, 0.35, Q * 4, bus));
    } else {
      const buf = this.buffers['jingle-horny-A'];
      if (buf) {
        const s = this.ctx.createBufferSource(); s.buffer = buf;
        const g = this.ctx.createGain(); g.gain.value = this.hornyVol;
        s.connect(g); g.connect(bus); s.start(Math.max(this.ctx.currentTime, T - 0.07)); // 片段本身提前 0.03 秒切，再往前挪 0.04 秒对齐拍子
      }
    }
    this.phrase++; this.nextAt = T + P;
    this.musicTimer = setTimeout(() => this.schedule(), Math.max(0, (this.nextAt - this.ctx.currentTime - 0.6) * 1000));
  }
}
