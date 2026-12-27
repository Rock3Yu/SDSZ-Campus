import * as THREE from 'three';
import { K } from './materials.js';

const _c = new THREE.Color();
const v = (x, y, z) => new THREE.Vector3(x, y, z);

/** Accumulates coloured, flat-shaded triangles into one BufferGeometry. */
export class Builder {
  constructor() { this.P = []; this.N = []; this.C = []; this.KD = []; this.M = new THREE.Matrix4(); this.stack = []; this.panes = 0; this.room = 0; }
  push(m) { this.stack.push(this.M.clone()); this.M.multiply(m); return this; }
  pop() { this.M = this.stack.pop(); return this; }
  at(x, y, z, ry = 0, s = 1, fn) {
    this.push(new THREE.Matrix4().compose(v(x, y, z), new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), ry), v(s, s, s)));
    fn(this); return this.pop();
  }
  tri(a, b, c, color, kind = K.PLAIN, n = null) {
    a = a.clone().applyMatrix4(this.M); b = b.clone().applyMatrix4(this.M); c = c.clone().applyMatrix4(this.M);
    const nn = n ? n.clone().transformDirection(this.M) : b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    _c.set(color);
    for (const p of [a, b, c]) { this.P.push(p.x, p.y, p.z); this.N.push(nn.x, nn.y, nn.z); this.C.push(_c.r, _c.g, _c.b); this.KD.push(kind); }
  }
  quad(a, b, c, d, color, kind) {
    if (kind === K.GLASS) kind += (Math.imul(this.room || ++this.panes, 0x9E3779B1) >>> 0) / 4294967296 * .48 - .24; // which panes light up at dusk
    this.tri(a, b, c, color, kind); this.tri(a, c, d, color, kind);
  }
  /** axis-aligned box in the current frame; `top` can recolour the upper face */
  box(x0, y0, z0, x1, y1, z1, color, kind = K.PLAIN, { top, topKind, noBottom = true, noBack = false } = {}) {
    const A = v(x0, y0, z1), B = v(x1, y0, z1), C = v(x1, y1, z1), D = v(x0, y1, z1), E = v(x0, y0, z0), F = v(x1, y0, z0), G = v(x1, y1, z0), H = v(x0, y1, z0);
    this.quad(A, B, C, D, color, kind);
    if (!noBack) this.quad(F, E, H, G, color, kind);
    this.quad(B, F, G, C, color, kind); this.quad(E, A, D, H, color, kind);
    this.quad(D, C, G, H, top ?? color, topKind ?? kind);
    if (!noBottom) this.quad(E, F, B, A, color, kind);
  }
  cyl(x, z, y0, y1, r0, r1 = r0, seg = 8, color = '#fff', kind = K.PLAIN, cap = true) {
    for (let i = 0; i < seg; i++) {
      const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2;
      const p = (t, r, y) => v(x + Math.cos(t) * r, y, z + Math.sin(t) * r);
      if (r1 > 0) this.quad(p(b, r0, y0), p(a, r0, y0), p(a, r1, y1), p(b, r1, y1), color, kind);
      else this.tri(p(b, r0, y0), p(a, r0, y0), v(x, y1, z), color, kind);
      if (cap && r1 > 0) this.tri(p(b, r1, y1), p(a, r1, y1), v(x, y1, z), color, kind);
    }
  }
  /** straight round bar between two points */
  bar(a, b, r, color, seg = 6, kind = K.PLAIN) {
    const d = b.clone().sub(a), len = d.length();
    this.push(new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), d.normalize()), v(1, 1, 1)));
    this.cyl(0, 0, 0, len, r, r, seg, color, kind); this.pop();
  }
  /** vertical prism from polygon [[x,z],…] */
  prism(poly, y0, y1, color, kind = K.PLAIN, top = color, topKind = kind) {
    const s = poly.map(([x, z]) => new THREE.Vector2(x, z)), cw = THREE.ShapeUtils.isClockWise(s);
    const p = cw ? s : s.slice().reverse();
    if (y1 > y0) p.forEach((a, i) => { const b = p[(i + 1) % p.length]; this.quad(v(a.x, y0, a.y), v(b.x, y0, b.y), v(b.x, y1, b.y), v(a.x, y1, a.y), color, kind); });
    THREE.ShapeUtils.triangulateShape(p, []).forEach(([i, j, k]) => {
      const A = v(p[i].x, y1, p[i].y), B = v(p[j].x, y1, p[j].y), C = v(p[k].x, y1, p[k].y);
      const up = B.clone().sub(A).cross(C.clone().sub(A)).y > 0; this.tri(A, up ? B : C, up ? C : B, top, topKind);
    });
  }
  /** flat strip following a closed/open path, `w` wide */
  strip(pts, w, y, color, kind = K.PLAIN, closed = false) {
    const n = pts.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = pts[closed ? (i - 1 + n) % n : Math.max(i - 1, 0)], b = pts[closed ? (i + 1) % n : Math.min(i + 1, n - 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2;
      L.push(v(pts[i][0] - nx, y, pts[i][1] - nz)); R.push(v(pts[i][0] + nx, y, pts[i][1] + nz));
    }
    for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n; this.quad(R[i], R[j], L[j], L[i], color, kind); }
  }
  rect(x0, z0, x1, z1, y, color, kind) { this.quad(v(x0, y, z1), v(x1, y, z1), v(x1, y, z0), v(x0, y, z0), color, kind); }
  /** hipped (or, with hip=0, gabled) roof; ridge along the longer side */
  roof(x0, z0, x1, z1, y, h, over = 0.8, color = '#6b6a66', { hip = 1, gable = color, gableKind = K.PLAIN } = {}) {
    x0 -= over; z0 -= over; x1 += over; z1 += over;
    this.box(x0, y - .28, z0, x1, y, z1, '#d8d2c4', K.PLAIN, { noBottom: false });
    const alongX = (x1 - x0) >= (z1 - z0), hw = (alongX ? z1 - z0 : x1 - x0) / 2, ins = hw * hip;
    const a = v(x0, y, z1), b = v(x1, y, z1), c = v(x1, y, z0), d = v(x0, y, z0);
    if (alongX) {
      const zm = (z0 + z1) / 2, p = v(x0 + ins, y + h, zm), q = v(x1 - ins, y + h, zm);
      this.quad(a, b, q, p, color, K.ROOF); this.quad(c, d, p, q, color, K.ROOF);
      this.tri(b, c, q, hip ? color : gable, hip ? K.ROOF : gableKind); this.tri(d, a, p, hip ? color : gable, hip ? K.ROOF : gableKind);
    } else {
      const xm = (x0 + x1) / 2, p = v(xm, y + h, z0 + ins), q = v(xm, y + h, z1 - ins);
      this.quad(b, c, p, q, color, K.ROOF); this.quad(d, a, q, p, color, K.ROOF);
      this.tri(a, b, q, hip ? color : gable, hip ? K.ROOF : gableKind); this.tri(c, d, p, hip ? color : gable, hip ? K.ROOF : gableKind);
    }
  }
  /** Work in wall space: x runs right along the wall seen from outside, z points outwards. */
  wall(side, x0, z0, x1, z1, fn) {
    const m = new THREE.Matrix4(), Y = v(0, 1, 0);
    const [o, X, Z, len] = { S: [v(x0, 0, z1), v(1, 0, 0), v(0, 0, 1), x1 - x0], N: [v(x1, 0, z0), v(-1, 0, 0), v(0, 0, -1), x1 - x0], E: [v(x1, 0, z1), v(0, 0, -1), v(1, 0, 0), z1 - z0], W: [v(x0, 0, z0), v(0, 0, 1), v(-1, 0, 0), z1 - z0] }[side];
    m.makeBasis(X, Y, Z).setPosition(o); this.push(m); fn(this, len); return this.pop();
  }
  geo(g, matrix, color, kind = K.PLAIN, smooth = false) {
    const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, t = [v(), v(), v()], N = q.attributes.normal;
    if (matrix) this.push(matrix);
    for (let i = 0; i < p.count; i += 3) { t.forEach((w, j) => w.fromBufferAttribute(p, i + j)); this.tri(t[0], t[1], t[2], typeof color === 'function' ? color(t[0], t[1], t[2]) : color, kind); if (smooth) for (let j = 0, o = this.N.length - 9; j < 3; j++) { const n = v().fromBufferAttribute(N, i + j).transformDirection(this.M); this.N[o + j * 3] = n.x; this.N[o + j * 3 + 1] = n.y; this.N[o + j * 3 + 2] = n.z; } }
    if (matrix) this.pop();
  }
  /** the same triangles split into square tiles, so that whatever is out of view can be skipped */
  tiles(size = 56) {
    const cells = new Map(), { P } = this;
    for (let i = 0; i < P.length; i += 9) { const k = Math.floor((P[i] + P[i + 3] + P[i + 6]) / 3 / size) * 4096 + Math.floor((P[i + 2] + P[i + 5] + P[i + 8]) / 3 / size); let t = cells.get(k); if (!t) cells.set(k, t = new Builder()); for (let j = i; j < i + 9; j++) { t.P.push(P[j]); t.N.push(this.N[j]); t.C.push(this.C[j]); } for (let j = i / 3; j < i / 3 + 3; j++) t.KD.push(this.KD[j]); }
    return [...cells.values()].map(t => t.build());
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(this.KD, 1));
    return g;
  }
}
export const V = v;

/** window: pale frame, glass, mullions. (u,y) is the lower-left corner in wall space. */
export function win(b, u, y, w, h, { frame = '#e9e6dc', glass = '#4d7486', cols = 2, rows = 1, sill = null, lintel = null, d = .06, t = .09, transom = 0 } = {}) {
  b.box(u, y, 0, u + w, y + h, d, frame, K.PLAIN, { noBack: true });
  const cw = (w - t * (cols + 1)) / cols, rh = (h - t * (rows + 1)) / rows;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = u + t + i * (cw + t), yy = y + t + j * (rh + t); b.room = b.panes + 1 + Math.floor(i / 4) + (rh > 1.6 ? j * 7 : 0); // panes of one room share a light
    b.quad(V(x, yy, d + .012), V(x + cw, yy, d + .012), V(x + cw, yy + rh, d + .012), V(x, yy + rh, d + .012), glass, K.GLASS);
  }
  b.panes = b.room; b.room = 0;
  if (transom) b.box(u, y + h * transom, d, u + w, y + h * transom + t, d + .03, frame, K.PLAIN, { noBack: true });
  if (sill) b.box(u - .12, y - .16, 0, u + w + .12, y, .16, sill);
  if (lintel) b.box(u - .1, y + h, 0, u + w + .1, y + h + .26, .1, lintel);
}

/** evenly spaced run of windows between u0 and u1 */
export function row(b, u0, u1, n, y, w, h, opt) { const s = (u1 - u0) / n; for (let i = 0; i < n; i++) win(b, u0 + s * (i + .5) - w / 2, y, w, h, opt); }

/** deterministic random */
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
