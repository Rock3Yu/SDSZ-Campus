import * as THREE from 'three';
import { K, paint } from './materials.js';

/**
 * The countdown board for the school's hundredth birthday in 2017, set into the ground floor of 勤政楼 facing the
 * sports ground. The layout follows the school's 720° panorama, where the lettering is too blurred to read, so the
 * wording is a guess; the red seal (勤肃信毅, 1917-2017) follows the end card of the centenary film.
 */
const X = -52, Z = 28.38, W = 2.7, H = 2.95, Y = .72, PX = 300, UI = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",sans-serif', INK = '#26282c';

function seal(g, x, y, w, h) {
  let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647, n = 64;
  g.save(); g.translate(x + w / 2, y + h / 2); g.fillStyle = '#c4261d'; g.beginPath();
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832, c = Math.cos(a), q = Math.sin(a), e = .93 + r() * .1, k = q < 0 ? 1 - .42 * q * q : 1; g.lineTo(Math.sign(c) * Math.abs(c) ** .62 * w / 2 * e * k, Math.sign(q) * Math.abs(q) ** .8 * h / 2 * e); }
  g.fill(); const f = w * .66, t = -h * .27; g.strokeStyle = g.fillStyle = '#f3efe6'; g.lineWidth = w * .022; g.strokeRect(-f / 2, t, f, f); g.font = `${f * .47}px "Ma Shan Zheng",serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [ch, i, j] of [['勤', 1, 0], ['肃', 1, 1], ['信', 0, 0], ['毅', 0, 1]]) g.fillText(ch, (i - .5) * f * .47, t + f * (.27 + j * .47));
  g.font = `700 ${w * .16}px Arial,sans-serif`; g.fillText('1917-2017', 0, h * .335, w * .8); g.restore();
}

export function buildCountdown(b, ph, scene) {
  const DK = '#4b4a4c', x0 = X - 1.62, x1 = X + 1.62;
  b.box(x0, 0, Z + .06, x1, 3.92, 29.05, DK); b.box(x0 - .06, 3.92, Z - .22, x1 + .06, 4.02, 29.05, '#5a595b', K.PLAIN, { noBottom: false }); for (const x of [x0, x1 - .16]) b.box(x, 0, Z - .12, x + .16, 3.92, Z + .06, DK); b.box(x0, 0, Z - .12, x1, .55, Z + .06, DK);
  ph.rect(x0, Z - .15, x1, 29.1);

  const c = document.createElement('canvas'), w = c.width = W * PX, h = c.height = Math.round(H * PX), g = c.getContext('2d'), u = w / 100;
  const text = (t, x, y, size, { color = INK, weight = 700, align = 'left', max } = {}) => { g.fillStyle = color; g.font = `${weight} ${size * u}px ${UI}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(t, x * u, y * u, max && max * u); };
  g.fillStyle = '#e9ebea'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c3c7c8'; g.lineWidth = u; g.strokeRect(0, 0, w, h);
  seal(g, 14 * u, 6 * u, 27 * u, 35 * u);
  text('北京师范大学附属实验中学', 69, 18, 4.6, { align: 'center', max: 50 }); text('建校一百周年', 69, 26, 5.4, { align: 'center', color: '#a3241c' });
  text('校庆倒计时', 14, 54, 6, { max: 29 }); text('CENTENARY COUNTDOWN', 14, 60.5, 2.3, { weight: 600, max: 29 }); text('天', 80, 54, 10); text('DAYS', 80.4, 62, 2.8, { weight: 600 });
  for (const [i, a, e] of [[0, '时', 'HOURS'], [1, '分', 'MINUTES'], [2, '秒', 'SECONDS']]) { text(a, 29 + i * 24, 74.6, 6); text(e, 28.4 + i * 24, 80.4, 2.1, { weight: 600 }); }

  // seven-segment digits: which of the bars a…g are lit
  const SEG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'], BAR = { a: [0, 0, 1, 0], b: [1, 0, 1, .5], c: [1, .5, 1, 1], d: [0, 1, 1, 1], e: [0, .5, 0, 1], f: [0, 0, 0, .5], g: [0, .5, 1, .5] };
  const led = (t, x, y, dw, dh) => {
    const n = t.length, p = dh * .2, gap = dw * .42; g.fillStyle = '#17100f'; g.fillRect(x * u, y * u, (n * dw + (n - 1) * gap + p * 2) * u, (dh + p * 2) * u); g.lineCap = 'round'; g.lineWidth = dh * .1 * u;
    [...t].forEach((d, i) => { const ox = x + p + i * (dw + gap), oy = y + p; for (const k in BAR) { const [ax, ay, bx, by] = BAR[k], s = .1; g.strokeStyle = SEG[d].includes(k) ? '#ff4a2e' : '#33191a'; g.beginPath(); g.moveTo((ox + (ax + (bx - ax) * s) * dw) * u, (oy + (ay + (by - ay) * s) * dh) * u); g.lineTo((ox + (bx - (bx - ax) * s) * dw) * u, (oy + (by - (by - ay) * s) * dh) * u); g.stroke(); } });
  };
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const G = new THREE.PlaneGeometry(W, H); G.setAttribute('kind', new THREE.Float32BufferAttribute(new Float32Array(4), 1)); const m = new THREE.Mesh(G, paint({ map, vertexColors: false, sign: true })); m.position.set(X, Y + H / 2, Z); m.rotation.y = Math.PI; m.receiveShadow = true; scene.add(m);

  // a hundred days to go, and the rest of today ticking away by the visitor's own clock
  let shown = -1; const two = (v) => String(v).padStart(2, '0');
  const tick = () => { const d = new Date(), s = 86399 - (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()); if (s === shown) return; if (shown < 0) led('100', 49, 46.6, 6, 11.4); shown = s; [s / 3600 | 0, (s / 60 | 0) % 60, s % 60].forEach((v, i) => led(two(v), 14 + i * 24, 70.4, 4, 6.2)); map.needsUpdate = true; };
  tick(); return { update(p) { if (Math.hypot(p.x - X, p.z - Z) < 45) tick(); } };
}
