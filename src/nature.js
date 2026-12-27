import * as THREE from 'three';
import { K, paint } from './materials.js';
import { Builder, V, rng } from './geo.js';

const mixC = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t))).getHexString();
/** lumpy faceted leaf mass with loose leaf shards around its silhouette */
function clump(b, r, x, y, z, rad, sy, dark, light, y0, y1, shards = 26) {
  const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, seen = new Map();
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(q => q.toFixed(3)).join(); if (!seen.has(k)) seen.set(k, .80 + r() * .36); const s = seen.get(k) * rad; p.setXYZ(i, x + p.getX(i) * s, y + p.getY(i) * s * sy, z + p.getZ(i) * s); }
  b.geo(g, null, (a, c, d) => mixC(dark, light, ((a.y + c.y + d.y) / 3 - y0) / (y1 - y0) + (r() - .5) * .16), K.LEAF);
  for (let i = 0; i < shards; i++) {
    const u = r() * 2 - 1, t = r() * 6.283, q = Math.sqrt(1 - u * u), n = V(q * Math.cos(t), u, q * Math.sin(t)), c = V(x + n.x * rad * 1.0, y + n.y * rad * sy, z + n.z * rad), s = .22 + r() * .26 + rad * .05;
    const e = V(r() - .5, r() - .5, r() - .5).normalize().multiplyScalar(s), f = n.clone().multiplyScalar(s * 1.2).add(V(0, -.1, 0)), col = mixC(dark, light, (c.y - y0) / (y1 - y0) + .1);
    b.tri(c.clone().sub(e), c.clone().add(e), c.clone().add(f), col, K.LEAF, n); b.tri(c.clone().add(e), c.clone().sub(e), c.clone().add(f), col, K.LEAF, n);
  }
}
const trunk = (b, h, r0, r1, col, bend = .25, white = false) => {
  let p = V(0, 0, 0); const n = 4; for (let i = 0; i < n; i++) { const q = V(Math.sin(i * 1.7) * bend, h * (i + 1) / n, Math.cos(i * 2.1) * bend); const a = r0 + (r1 - r0) * i / n; b.bar(p.clone().add(p.clone().sub(q).multiplyScalar(i ? .11 : 0)), q, a, col, 7); p = q; } return p;
};
const TYPES = {
  broad(r) { const b = new Builder(), t = trunk(b, 4.2, .26, .17, '#6d5747'); for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(); b.bar(t.clone().setY(3), V(Math.cos(a) * 1.7, 5.2, Math.sin(a) * 1.7), .1, '#6d5747', 5); }
    for (let i = 0; i < 6; i++) { const a = i / 5 * 6.283 + r() * .6, d = i === 5 ? 0 : 1.7 + r() * .7; clump(b, r, Math.cos(a) * d, 5.5 + r() * 1.3 + (i === 5 ? 1.4 : 0), Math.sin(a) * d, 1.7 + r() * .6, .84, '#2c6f58', '#7fb04c', 3.8, 8.6); } return b; },
  poplar(r) { const b = new Builder(), t = trunk(b, 9, .34, .2, '#8d8373', .22, false); b.cyl(0, 0, 0, 1.15, .37, .36, 8, '#eeeadf'); for (let i = 0; i < 9; i++) { const a = i * 2.4 + r(), y = 6.4 + i * 1.02, d = (1 - Math.abs(i - 3.5) / 7) * 1.9; clump(b, r, Math.cos(a) * d * .8, y, Math.sin(a) * d * .8, 1.35 + d * .32, 1.02, '#2f7a5a', '#93bb52', 5.6, 15.5, 22); if (i < 5) b.bar(V(0, y - 1.7, 0), V(Math.cos(a) * d, y, Math.sin(a) * d), .08, '#8d8373', 5); } return b; },
  ginkgo(r) { const b = new Builder(); trunk(b, 7, .17, .07, '#7b6a58', .1); for (let i = 0; i < 7; i++) { const y = 2.6 + i * .92, w = 1.85 * (1 - i / 8.2), n = i < 4 ? 3 : 1; for (let j = 0; j < n; j++) { const a = j / n * 6.283 + i * .9; clump(b, r, n > 1 ? Math.cos(a) * w * .62 : 0, y, n > 1 ? Math.sin(a) * w * .62 : 0, w * .62 + .2, .72, '#4f9a55', '#b3cf5a', 2, 9, 12); } } return b; },
  cypress(r) { const b = new Builder(); trunk(b, 3, .22, .16, '#6a5446', .05); for (let i = 0; i < 8; i++) { const y = 1.3 + i * 1.08, w = 1.75 * (1 - i / 8.6) + .22; clump(b, r, (r() - .5) * .35, y, (r() - .5) * .35, w, .92, '#1f5650', '#4f8f58', 0, 10, 20); } return b; },
  /** old cypress: a tall bare trunk under a ragged pyramid of foliage */
  juniper(r) {
    const b = new Builder(); trunk(b, 9.4, .25, .07, '#7d6650', .07);
    for (const [y, d, n, s] of [[4.7, 1.25, 4, .8], [5.6, 1.7, 5, .82], [6.6, 1.45, 5, .8], [7.6, 1.05, 4, .78], [8.6, .62, 3, .7], [9.6, .3, 2, .58]]) for (let i = 0; i < n; i++) {
      const a = i / n * 6.283 + y * 1.3 + r() * .5, q = d * (.85 + r() * .3), h = y + (r() - .5) * .5; b.bar(V(0, h - .5, 0), V(Math.cos(a) * q, h, Math.sin(a) * q), .045, '#6d5747', 4); clump(b, r, Math.cos(a) * q, h, Math.sin(a) * q, s * (.85 + r() * .3), .8, '#1f4f47', '#55905a', 3.8, 10.4, 18);
    }
    return b;
  },
  maple(r) { const b = new Builder(), t = trunk(b, 2.8, .15, .1, '#6b4f44', .2); for (let i = 0; i < 5; i++) { const a = i / 4 * 6.283 + r(), d = i === 4 ? 0 : 1.15; clump(b, r, Math.cos(a) * d, 3.5 + r() * .8 + (i === 4 ? .8 : 0), Math.sin(a) * d, 1.15 + r() * .35, .8, '#3f7f52', '#a6c257', 2.6, 5.6, 22); } return b; },
  pine(r) { const b = new Builder(); let p = V(0, 0, 0); for (const q of [V(.35, 1.3, .1), V(-.1, 2.5, .2), V(.3, 3.8, -.1)]) { b.bar(p, q, .13, '#75584a', 6); p = q; } for (const [x, y, z, s] of [[1.1, 1.9, .3, 1], [-1, 2.6, -.3, 1.1], [.6, 3.3, -.8, 1], [-.4, 3.7, .7, .9], [.3, 4.4, 0, 1.2]]) { b.bar(V(0, y - .35, 0), V(x, y, z), .06, '#75584a', 5); clump(b, r, x, y, z, s, .34, '#235a4c', '#5d9455', 1.6, 4.8, 14); } return b; },
  shrub(r) { const b = new Builder(); for (let i = 0; i < 4; i++) clump(b, r, (r() - .5) * 1.1, .5 + r() * .25, (r() - .5) * 1.1, .55 + r() * .25, .85, '#28665a', '#6fa552', .1, 1.4, 12); return b; },
  /** a tuft of thin culms, bare low down, with drooping fans of narrow leaves above */
  bamboo(r) {
    const b = new Builder();
    for (let i = 0; i < 9; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * .55, h = 1.75 + r() * 1.15, lean = .12 + r() * .3, x = Math.cos(a) * d, z = Math.sin(a) * d, at = t => V(x + Math.cos(a) * lean * t * t, h * t, z + Math.sin(a) * lean * t * t), c = ['#7d9a4c', '#93a856', '#648a4a'][i % 3];
      b.bar(at(0), at(.55), .021, c, 4); b.bar(at(.55), at(1), .014, c, 4);
      for (let k = 0; k < 7; k++) {
        const p = at(.24 + k * .125 + r() * .05), q = r() * 6.283, o = p.clone().add(V(Math.cos(q) * .2, .05, Math.sin(q) * .2)), n = V(Math.cos(q), .7, Math.sin(q)).normalize();
        for (let j = 0; j < 5; j++) {
          const w = q + (j - 2) * .55 + (r() - .5) * .3, l = .3 + r() * .2, dir = V(Math.cos(w), -.25 - r() * .75, Math.sin(w)).normalize(), s = V(-Math.sin(w), 0, Math.cos(w)).multiplyScalar(.042 + r() * .016), m = o.clone().addScaledVector(dir, l * .3), e = o.clone().addScaledVector(dir, l), A = m.clone().add(s), B = m.clone().sub(s), col = mixC('#235b45', '#93bf55', (p.y - .35) / 2.3 + (r() - .5) * .3);
          b.tri(A, B, e, col, K.LEAF, n); b.tri(B, A, e, col, K.LEAF, n); b.tri(B, A, o, col, K.LEAF, n); b.tri(A, B, o, col, K.LEAF, n);
        }
      }
    }
    return b;
  },
  pot(r) { const b = new Builder(); b.cyl(0, 0, 0, .62, .36, .48, 6, '#2f7d5b'); b.cyl(0, 0, .5, .6, .5, .5, 6, '#c8a14e'); b.bar(V(0, .6, 0), V(.05, 1.2, 0), .05, '#6d5747', 5); clump(b, r, 0, 1.55, 0, .62, .85, '#337a55', '#8fbd55', .9, 2.2, 16); return b; },
  palm(r) { const b = new Builder(); b.cyl(0, 0, 0, .7, .42, .56, 6, '#2b7a59'); b.cyl(0, 0, .7, 1.5, .17, .13, 7, '#6b4d3a'); for (let i = 0; i < 16; i++) { const a = i * 2.4, el = .25 + (i % 4) * .33, L = 1.5, d = V(Math.cos(a), 0, Math.sin(a)), s = V(-d.z, 0, d.x); let p = V(0, 1.45, 0), up = el; for (let k = 0; k < 4; k++) { const q = p.clone().addScaledVector(d, L / 4 * Math.cos(up)).add(V(0, L / 4 * Math.sin(up), 0)), w = [.05, .17, .16, .1, 0]; const c = i % 3 ? '#4f9355' : '#7db157', A = p.clone().addScaledVector(s, w[k]), B = p.clone().addScaledVector(s, -w[k]), C = q.clone().addScaledVector(s, -w[k + 1]), D = q.clone().addScaledVector(s, w[k + 1]); b.quad(A, B, C, D, c, K.LEAF); b.quad(D, C, B, A, c, K.LEAF); p = q; up -= .42; } } return b; },
  tuft(r) { const b = new Builder(); for (let i = 0; i < 7; i++) { const a = r() * 6.283, x = (r() - .5) * .4, z = (r() - .5) * .4, h = .16 + r() * .2, l = .1; const A = V(x, 0, z), B = V(x + Math.cos(a) * .06, 0, z + Math.sin(a) * .06), C = V(x + Math.cos(a + 1) * l, h, z + Math.sin(a + 1) * l), c = r() > .5 ? '#7fae52' : '#a4c25c'; b.tri(A, B, C, c, K.PLAIN, V(0, 1, 0)); b.tri(B, A, C, c, K.PLAIN, V(0, 1, 0)); } return b; },
};

/** wavy-topped clipped hedge */
export function hedge(b, x0, z0, x1, z1, h, r) {
  const along = x1 - x0 > z1 - z0, L = along ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(L / 1.1));
  for (let i = 0; i < n; i++) { const a = i / n * L, c = (i + 1) / n * L, hh = h * (.93 + r() * .14), j = r() * .07; const col = r() > .5 ? '#3a7d58' : '#34745a'; along ? b.box(x0 + a, 0, z0 - j, x0 + c, hh, z1 + j, col, K.LEAF, { top: '#76a84f' }) : b.box(x0 - j, 0, z0 + a, x1 + j, hh, z0 + c, col, K.LEAF, { top: '#76a84f' }); }
}

export class Forest {
  constructor(scene) { this.scene = scene; this.items = {}; }
  add(type, x, z, s = 1, tint = null, y = 0) { (this.items[type] ||= []).push([x, z, s, tint, y]); return this; }
  build() {
    const mat = paint({ wind: 1, fade: true }), q = new THREE.Quaternion(), M = new THREE.Matrix4(), c = new THREE.Color();
    for (const [type, list] of Object.entries(this.items)) {
      const variants = ['tuft', 'pot', 'palm', 'juniper'].includes(type) ? 1 : 2;
      for (let v = 0; v < variants; v++) {
        const all = list.filter((_, i) => i % variants === v); if (!all.length) continue;
        const g = TYPES[type](rng(91 + v * 17 + type.length * 7)).build(), r = rng(5 + v), tiles = {}; for (const it of all) (tiles[Math.floor(it[0] / 64) + ',' + Math.floor(it[1] / 64)] ||= []).push([it, r(), r(), r(), r()]);
        for (const sub of Object.values(tiles)) {
        const im = new THREE.InstancedMesh(g, mat, sub.length);
        sub.forEach(([[x, z, s, t, y], a, b, e, f], i) => { q.setFromAxisAngle(V(0, 1, 0), a * 6.283); const k = s * (.9 + b * .2); M.compose(V(x, y, z), q, V(k, k * (.94 + e * .14), k)); im.setMatrixAt(i, M); im.setColorAt(i, c.set(t || '#ffffff').multiplyScalar(.93 + f * .12)); });
        im.castShadow = im.userData.still = type !== 'tuft'; im.receiveShadow = true; im.computeBoundingSphere(); this.scene.add(im);
        }
      }
    }
  }
}
