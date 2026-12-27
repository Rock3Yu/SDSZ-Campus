import data from './data/surroundings.json';
import { K } from './materials.js';
import { V, rng } from './geo.js';

/** Neighbouring blocks extruded from OpenStreetMap footprints, plus a hazy skyline. */
export function buildCity(b, ph) {
  const tones = ['#d9cbb2', '#c9bfb0', '#d6b9a0', '#bfb7ad', '#e2d6bf', '#c7a48f', '#b9bdb9'];
  for (const o of data) {
    const h = o.l * 3.1 + .8, c = tones[o.id % tones.length]; if (o.l < 2) { b.prism(o.p, 0, 4.2, '#a5604e', K.PLAIN, '#73787a', K.ROOF); ph.poly(o.p, 5); continue; }
    b.prism(o.p, 0, h, c, K.PLAIN, '#a5a097'); ph.poly(o.p, h);
    let area = 0; o.p.forEach((p, i) => { const q = o.p[(i + 1) % o.p.length]; area += p[0] * q[1] - q[0] * p[1]; }); const P = area > 0 ? o.p.slice().reverse() : o.p;
    P.forEach((a, i) => { // P runs so that the outside is on the right-hand normal
      const q = P[(i + 1) % P.length], dx = q[0] - a[0], dz = q[1] - a[1], L = Math.hypot(dx, dz); if (L < 3.4) return; const n = Math.floor(L / 3.3), s = L / n, ux = dx / L, uz = dz / L, nx = -uz, nz = ux, W = Math.min(2, s - 1.1);
      for (const sg of [1]) for (let k = 0; k < n; k++) for (let f = 0; f < o.l; f++) { const u0 = s * (k + .5) - W / 2, u1 = u0 + W, y0 = f * 3.1 + 1.1, y1 = y0 + 1.6, pt = (u, y, w) => V(a[0] + ux * u + nx * w * sg, y, a[1] + uz * u + nz * w * sg), g = (o.id + k * 7 + f * 3) % 5 ? '#6d93a2' : '#a9c4c8'; b.quad(pt(u1, y0, .06), pt(u0, y0, .06), pt(u0, y1, .06), pt(u1, y1, .06), g, K.GLASS); b.quad(pt(u0, y0, .06), pt(u1, y0, .06), pt(u1, y1, .06), pt(u0, y1, .06), g, K.GLASS); }
      const c2 = '#efe6d4', pt = (u, y, w) => V(a[0] + ux * u + nx * w, y, a[1] + uz * u + nz * w); b.quad(pt(0, h, .12), pt(L, h, .12), pt(L, h - .5, .12), pt(0, h - .5, .12), c2); b.quad(pt(0, h - .5, .12), pt(L, h - .5, .12), pt(L, h, .12), pt(0, h, .12), c2);
    });
  }
  const r = rng(23);
  for (let i = 0; i < 120; i++) { const a = r() * 6.283, d = 330 + r() * 420, x = Math.cos(a) * d, z = Math.sin(a) * d, w = 16 + r() * 34, w2 = 16 + r() * 30, west = x < -200 ? 1.7 : 1, h = (14 + r() * r() * 62) * west; b.box(x - w / 2, 0, z - w2 / 2, x + w / 2, h, z + w2 / 2, tones[i % 7], K.PLAIN, { top: '#b4aea3' }); if (h > 26) for (let y = 5; y < h - 3; y += 4.4) { b.box(x - w / 2 - .15, y, z - w2 / 2 - .15, x + w / 2 + .15, y + 1.7, z + w2 / 2 + .15, '#86a7b2', K.PLAIN); } }
}
