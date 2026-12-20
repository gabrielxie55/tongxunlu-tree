// 常用缓动
export const E = {
  clamp: (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  seg: (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))),
  inOut: (x) => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2,
  out: (x) => 1 - Math.pow(1 - x, 3),
  in: (x) => x * x * x,
  back: (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  bounce: (x) => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375; },
  // 衰减的晃动：t 秒，f 频率，持续 d 秒
  wob: (t, f, d) => t < 0 || t > d ? 0 : Math.sin(t * f * Math.PI * 2) * (1 - t / d),
  env: (t, a, b, fade = 0.2) => t < a || t > b ? 0 : Math.min(1, (t - a) / fade, (b - t) / fade),
};
