import * as THREE from 'three';
import { K, paint } from './materials.js';
import { V, rng } from './geo.js';
import { hedge } from './nature.js';

/** The black stone name wall at the west gate, after two photos the user supplied: the school emblem, raised gold lettering in two lines, a leafy hedge, two teddy bears. */
const X = -148.6, Z0 = -19.6, Z1 = -5.2, TOP = 2.9, HEDGE = .8;
const HEI = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC","Noto Sans CJK SC",sans-serif', SLAB = '"Superclarendon","Clarendon","Clarendon BT","Rockwell","Georgia","Noto Serif",serif';

/** the school emblem in one colour, centred on (0, 0) with radius 1; proportions from the school's website */
function emblem(g) {
  const T = Math.PI / 2, ring = (r, w, a = 0, c = 7) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, a, c); g.stroke(); }, shape = (...p) => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); };
  ring(.975, .05); ring(.66, .022, -T + .08, .3); ring(.66, .022, Math.PI - .3, 1.5 * Math.PI - .08); ring(.66, .022, .64, T - .27); ring(.66, .022, T + .27, Math.PI - .64);
  shape([0, -.668], [.608, .372], [.477, .372], [0, -.45], [-.477, .372], [-.608, .372]); shape([0, -.25], [.363, .372], [.238, .372], [0, -.036], [-.238, .372], [-.363, .372]); shape([0, .178], [.113, .372], [-.113, .372]);
  const put = (ch, a, r, px, font, down) => { g.save(); g.rotate(a); g.translate(0, down ? r : -r); g.scale(px / 100, px / 100); g.font = font; g.fillText(ch, 0, 0); g.restore(); };
  put('1917', 0, .665, .145, `700 100px Arial,sans-serif`, true);
  [...'北京师范大学附属实验中学'].forEach((ch, i) => put(ch, (i / 11 - .5) * 2.9, .755, .2, '100px "Ma Shan Zheng",serif'));
  const e = [...'THE EXPERIMENTAL HIGH SCHOOL ATTACHED TO BEIJING NORMAL UNIVERSITY'], n = e.length - 1; e.forEach((ch, i) => put(ch, (.5 - i / n) * 2.95, .86, .082, '600 100px Arial,sans-serif', true));
}
function lettering(scene) {
  const W = 12.7, H = 1.34, PX = 290, c = document.createElement('canvas'), w = c.width = W * PX, h = c.height = Math.round(H * PX), g = c.getContext('2d'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const line = (chars, x0, x1, base, font, sx, adv) => { // each letter in its own slot, so every system font fills the same length
    g.font = font; const a = chars.map(ch => adv ? 1 : ch === ' ' ? .62 : g.measureText(ch).width * sx / PX / .24 + .16), k = (x1 - x0) / a.reduce((s, v) => s + v); let x = x0;
    chars.forEach((ch, i) => { g.save(); g.translate((x + a[i] * k / 2) * PX, base * PX); g.scale(sx, 1); g.fillText(ch, 0, 0); g.restore(); x += a[i] * k; });
  };
  line([...'北京师范大学附属实验中学'], 1.62, 11.4, .74, `500 ${.76 * PX}px ${HEI}`, 1, true);
  line([...'THE EXPERIMENTAL HIGH SCHOOL ATTACHED TO BEIJING NORMAL UNIVERSITY'], 1.66, 12.6, 1.18, `700 ${.29 * PX}px ${SLAB}`, .8, false);
  g.save(); g.translate(.68 * PX, .67 * PX); g.scale(.65 * PX, .65 * PX); g.strokeStyle = '#fff'; emblem(g); g.restore();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16;
  const G = new THREE.PlaneGeometry(W, H); G.setAttribute('kind', new THREE.Float32BufferAttribute(new Float32Array(4), 1));
  const side = paint({ map, vertexColors: false, sign: true, color: '#7d5c22' }), face = paint({ map, vertexColors: false, sign: true, color: '#e6bd68' }), n = 5;
  for (let i = 0; i <= n; i++) { const m = new THREE.Mesh(G, i < n ? side : face); m.position.set(X - .012 - i * .011, 1.72, Z0 + .5 + W / 2); m.rotation.y = -Math.PI / 2; m.renderOrder = i; m.receiveShadow = true; scene.add(m); }
}

/** sitting teddy about 1 unit tall, facing +z */
function teddy(b, { fur, light, coat, band, legs, turn }) {
  const ball = (x, y, z, r, col, sx = 1, sy = 1, sz = 1, d = 3) => { const g = new THREE.IcosahedronGeometry(r, d); g.scale(sx, sy, sz); b.geo(g, new THREE.Matrix4().makeTranslation(x, y, z), col, K.PLAIN, true); }, DK = '#2a2220';
  const R = .25, cy = .32, P = (a, y, o = 1.02) => { const q = Math.sqrt(Math.max(0, 1 - ((y - cy) / (R * 1.12)) ** 2)) * R * o; return V(Math.sin(a) * q, y, Math.cos(a) * q * .92); };
  const strip = (a0, a1, y0, y1, col, o) => { for (let i = 0, n = 10; i < n; i++) { const a = a0 + (a1 - a0) * i / n, c = a0 + (a1 - a0) * (i + 1) / n; b.quad(P(a, y0, o), P(c, y0, o), P(c, y1, o), P(a, y1, o), col); } };
  ball(0, cy, 0, R, coat, 1, 1.12, .92, 4); ball(0, .12, .01, .22, legs, 1.06, .62, 1);
  for (const s of [-1, 1]) { const [a, c] = s < 0 ? [-.92, -.06] : [.06, .92]; strip(a, c, .37, .475, band, 1.03); strip(a, c, .412, .437, '#f4f0e8', 1.045); }
  strip(-.025, .025, .13, .55, '#e9e4da', 1.035);
  for (const s of [-1, 1]) {
    b.push(new THREE.Matrix4().makeTranslation(s * .235, .38, .06).multiply(new THREE.Matrix4().makeRotationZ(s * .55)).multiply(new THREE.Matrix4().makeRotationX(-.55))); ball(0, -.06, 0, .1, coat, .95, 1.5, .95); ball(0, -.2, .01, .088, fur); b.pop();
    ball(s * .155, .1, .2, .105, legs, 1, .95, 1.45); ball(s * .17, .125, .37, .118, fur, 1, 1.08, .85); ball(s * .17, .125, .452, .06, light, 1, 1.1, .4, 2);
  }
  b.at(0, .56, .01, turn, 1, () => {
    ball(0, .2, 0, .245, fur, 1.1, .95, .98, 4); for (const s of [-1, 1]) { ball(s * .205, .385, -.02, .085, fur, 1, 1, .6); ball(s * .205, .385, .025, .052, light, 1, 1, .4, 2); ball(s * .098, .235, .226, .025, DK, 1, 1, .7, 2); }
    ball(0, .145, .205, .1, light, 1.1, .82, .85); ball(0, .182, .285, .034, DK, 1.25, .85, .8, 2);
  });
}

export function buildNameWall(b, ph, scene) {
  const r = rng(23);
  b.box(X, 0, Z0, X + .7, TOP, Z1, '#33363a'); b.box(X - .15, 0, Z0 - .2, X + .85, .3, Z1 + .2, '#4a4d50'); ph.rect(X - .1, Z0 - .2, X + .8, Z1 + .2, TOP);
  for (let i = 1; i < 4; i++) { const z = Z0 + (Z1 - Z0) * i / 4; b.box(X - .004, .3, z - .008, X, TOP, z + .008, '#1f2124'); }
  lettering(scene);
  hedge(b, -150.2, Z0 + .2, -149.1, Z1 - .4, HEDGE, r); ph.rect(-150.2, Z0 + .2, -149.1, Z1 - .4, HEDGE);
  const G = ['#8fbf57', '#6fa04a', '#a9cf66', '#4f8a4c', '#7db04f']; // glossy little leaves over the top and the street side
  for (let i = 0; i < 2000; i++) {
    const front = r() < .35, x = front ? -150.23 - r() * .05 : -150.2 + r() * 1.1, y = front ? .25 + r() * .55 : HEDGE + r() * .1, z = Z0 + .25 + r() * (Z1 - Z0 - .7), s = .05 + r() * .05, a = r() * 6.28, t = .3 + r() * .7;
    const u = front ? V(-.35, Math.cos(a), Math.sin(a)).multiplyScalar(s * .8) : V(Math.cos(a), t * .6, Math.sin(a)).multiplyScalar(s), w = (front ? V(-.1, -Math.sin(a), Math.cos(a)) : V(-Math.sin(a), .15, Math.cos(a))).multiplyScalar(s * .62), o = V(x, y, z), p = [o, o.clone().add(u).add(w), o.clone().addScaledVector(u, 2), o.clone().add(u).sub(w)], col = G[Math.floor(r() * 5)], up = V(-.35, .9, .2);
    b.tri(p[0], p[1], p[2], col, K.PLAIN, up); b.tri(p[0], p[2], p[3], col, K.PLAIN, up); b.tri(p[0], p[2], p[1], col, K.PLAIN, up); b.tri(p[0], p[3], p[2], col, K.PLAIN, up);
  }
  // the pair leans together: cream bear in the red school jacket, tan bear in the navy one
  const S = .68, y = HEDGE - .01, W = -Math.PI / 2;
  b.at(-149.8, y, -9.4, W + .16, S, () => { b.push(new THREE.Matrix4().makeRotationZ(-.07)); teddy(b, { fur: '#f3ead4', light: '#fffaf0', coat: '#d3242b', band: '#3a1d27', legs: '#efece4', turn: .38 }); b.pop(); });
  b.at(-149.74, y, -9.0, W - .1, S, () => { b.push(new THREE.Matrix4().makeRotationZ(.07)); teddy(b, { fur: '#d9b07c', light: '#efd3a6', coat: '#23263a', band: '#a3262d', legs: '#23263a', turn: -.1 }); b.pop(); });
  ph.circle(-149.8, -9.2, .36, 1.4);
}
