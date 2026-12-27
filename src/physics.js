/** 2-D collision (walls as segments in a hash grid) plus low steps the player may walk onto. */
export class Physics {
  constructor(cell = 8) { this.cell = cell; this.grid = new Map(); this.solids = []; this.id = 0; }
  _put(x0, z0, x1, z1, o) {
    const c = this.cell;
    for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++) for (let j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) {
      const k = i * 4096 + j; if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(o);
    }
  }
  poly(pts, top = 20) {
    const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
    const o = { t: 'p', pts, top, id: this.id++, bb: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] };
    this._put(o.bb[0] - 1, o.bb[1] - 1, o.bb[2] + 1, o.bb[3] + 1, o); return o;
  }
  rect(x0, z0, x1, z1, top = 20) { return this.poly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], top); }
  circle(x, z, r, top = 20) { const o = { t: 'c', x, z, r, top, id: this.id++, bb: [x - r, z - r, x + r, z + r] }; this._put(x - r - 1, z - r - 1, x + r + 1, z + r + 1, o); return o; }
  /** thin wall along a polyline */
  wall(pts, top = 2.4, w = .3) {
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l * w / 2, nz = dx / l * w / 2;
      this.poly([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], top);
    }
  }
  near(x, z) { return this.grid.get(Math.floor(x / this.cell) * 4096 + Math.floor(z / this.cell)) || []; }
  static inside(p, x, z) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
  ground(x, z, y) {
    let g = 0;
    for (const o of this.near(x, z)) if (o.top <= y + .36 && o.top > g) { if (o.t === 'c' ? Math.hypot(x - o.x, z - o.z) < o.r : Physics.inside(o.pts, x, z)) g = o.top; }
    return g;
  }
  /** push a circle out of everything taller than a step */
  resolve(pos, r, y) {
    for (let it = 0; it < 3; it++) for (const o of this.near(pos.x, pos.z)) {
      if (o.top <= y + .36) continue;
      if (o.t === 'c') { const dx = pos.x - o.x, dz = pos.z - o.z, d = Math.hypot(dx, dz) || 1e-4, m = o.r + r; if (d < m) { pos.x = o.x + dx / d * m; pos.z = o.z + dz / d * m; } continue; }
      const b = o.bb; if (pos.x < b[0] - r || pos.x > b[2] + r || pos.z < b[1] - r || pos.z > b[3] + r) continue;
      let bd = 1e9, bx = 0, bz = 0; const p = o.pts;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const ax = p[j][0], az = p[j][1], ex = p[i][0] - ax, ez = p[i][1] - az, t = Math.max(0, Math.min(1, ((pos.x - ax) * ex + (pos.z - az) * ez) / (ex * ex + ez * ez || 1)));
        const qx = ax + ex * t, qz = az + ez * t, d = Math.hypot(pos.x - qx, pos.z - qz); if (d < bd) { bd = d; bx = qx; bz = qz; }
      }
      const inn = Physics.inside(p, pos.x, pos.z);
      if (inn || bd < r) { const s = inn ? -1 : 1, l = bd || 1e-4, nx = (pos.x - bx) / l * s, nz = (pos.z - bz) / l * s; pos.x = bx + nx * r; pos.z = bz + nz * r; }
    }
  }
  /** first fraction (0..1) along a 3-D segment that is blocked — used to pull the camera in */
  cast(a, b, pad = .25) {
    const n = 24;
    for (let i = 1; i <= n; i++) {
      const t = i / n, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t;
      for (const o of this.near(x, z)) {
        if (o.top < y || o.top < 1.2 || o.soft) continue;
        if (o.t === 'c') { continue; }
        const q = o.bb; if (x < q[0] - pad || x > q[2] + pad || z < q[1] - pad || z > q[3] + pad) continue;
        if (Physics.inside(o.pts, x, z) || Physics.inside(o.pts, x + pad, z) || Physics.inside(o.pts, x - pad, z) || Physics.inside(o.pts, x, z + pad) || Physics.inside(o.pts, x, z - pad)) return (i - 1) / n;
      }
    }
    return 1;
  }
}
