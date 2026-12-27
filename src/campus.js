import * as THREE from 'three';
import { K } from './materials.js';
import { LAMPS } from './dusk.js';
import { V, win, row } from './geo.js';

// Footprints (metres; x east, z south) come from OpenStreetMap + satellite tracing, façades from the school's 720° tour.
const CREAM = '#ece3d0', STONE = '#c9c0ae', GREY = '#9d9f9b', ROOFTOP = '#a9a59b', FR = '#e8e8e2';
export const FOOT = {
  sihui: [-133, -50, -82, -27.5], gym: [-71, -50, -10, -27], xinyi: [-5, -49.5, 50, -27.5],
  mingde: [57, -28, 77, 17], qinsu: [82, -34, 122, -19.5], lab: [73.5, 30, 121, 53], labE: [121, 40, 130, 53],
  yifu: [122, 9, 139, 34], qinxue: [-9, 20, 65, 44], qinzheng: [-82, 29, -22, 46], zhiwei: [-133, 23, -93, 48], shiyuan: [-146, 27, -133, 46],
};

function roofDeck(b, x0, z0, x1, z1, y, c = CREAM, h = .9, col = ROOFTOP) {
  for (const [a, e, f, g] of [[x0, z0, x1, z0 + .35], [x0, z1 - .35, x1, z1], [x0, z0, x0 + .35, z1], [x1 - .35, z0, x1, z1]]) b.box(a, y, e, f, y + h, g, c);
  b.rect(x0, z0, x1, z1, y + .02, col, K.PLAIN);
}
function acUnits(b, list, y) { for (const [x, z] of list) { b.box(x, y, z, x + 1.5, y + 1.2, z + .9, '#d9dad6'); b.box(x + .2, y + .2, z + .9, x + 1.3, y + 1, z + .95, '#8f9593'); } }
function steps(b, ph, x0, x1, z, dir, n = 3, col = STONE) {
  for (let i = 0; i < n; i++) { const d = (n - i) * .38, y = (i + 1) * .15, a = dir > 0 ? z : z - d, e = dir > 0 ? z + d : z; b.box(x0, y - .15, a, x1, y, e, col); ph.rect(x0, a, x1, e, y); }
}
function door(b, u, w, h, { cols = 4, y = 0, frame = '#dfe3e2' } = {}) { win(b, u, y, w, h, { cols, rows: 1, frame, glass: '#39525c', transom: .74 }); }

export function buildCampus(b, ph, signs) {
  const solid = (f, h) => ph.rect(f[0], f[1], f[2], f[3], h);

  // ───────────── 四会堂 ─────────────
  {
    const [x0, z0, x1, z1] = FOOT.sihui, BR = '#c25d40', H = 24; solid(FOOT.sihui, H);
    b.box(-118.5, 0, z0, x1, H, z1, BR, K.BRICK); roofDeck(b, -118.5, z0, x1, z1, H, BR);
    b.box(-128, 0, z0, -118.5, H - 2.2, z1 - 1.6, BR, K.BRICK); roofDeck(b, -128, z0, -118.5, z1 - 1.6, H - 2.2, BR);
    b.wall('S', x0, z0, x1, z1, () => {
      // five double-height bays framed in pale stone
      const u0 = 15.4, u1 = 49.6, n = 5, s = (u1 - u0) / n;
      b.box(u0 - .5, .9, 0, u1 + .5, 9.6, .28, '#efe5cf', K.PLAIN, { noBack: true });
      for (let i = 0; i < n; i++) { win(b, u0 + s * i + .65, 1.1, s - 1.3, 7.6, { cols: 4, rows: 5, frame: '#cfd9da', glass: '#3f7ea6', d: .34, t: .07 }); }
      b.box(14.5, 0, 0, 51, .9, .5, STONE, K.STONE, { noBack: true });
      for (let i = 0; i < 17; i++) { const u = 16 + i * 1.98; b.box(u, 10.7, 0, u + .74, 11.44, .1, '#f4efe2', K.PLAIN, { noBack: true }); b.quad(V(u + .17, 10.87, .12), V(u + .57, 10.87, .12), V(u + .57, 11.27, .12), V(u + .17, 11.27, .12), '#4a4b4c'); }
      for (let f = 0; f < 4; f++) row(b, 15, 48, 12, 12.6 + f * 2.85, 2.15, 1.55, { cols: 3, frame: FR, glass: '#5b8799' });
      for (let f = 0; f < 4; f++) win(b, 48.3, 12.4 + f * 2.85, 2.6, 2.1, { cols: 3, frame: '#dfe5e6', glass: '#6d9bb0', d: .5 });
    });
    // recessed entrance wing with canopy
    b.wall('S', -128, z0, -118.5, z1 - 1.6, () => {
      for (let f = 0; f < 3; f++) row(b, .4, 9.2, 2, 13 + f * 2.85, 3.9, 1.5, { cols: 5, frame: FR, glass: '#5b8799' });
      win(b, .8, 4.9, 7.6, 4, { cols: 6, rows: 3, frame: FR, glass: '#4b88a5' });
      door(b, 1.2, 6.8, 3.4, { cols: 6, y: .45 });
    });
    b.box(-129, 3.95, -29.1, -118.7, 4.35, -24.4, '#f1ede2', K.PLAIN, { noBottom: false });
    for (const x of [-127.6, -124.6, -121.6]) b.bar(V(x, 4.3, -24.7), V(x + .3, 9, -29), .07, '#e6e6e2');
    steps(b, ph, -128.6, -118.9, -29.1, 1, 3); b.box(-128.6, 0, -29.1, -118.9, .45, -27.9, STONE);
    signs.push({ text: '四会堂', x: -122.6, y: 10.9, z: -28.98, ry: 0, h: 1.75, color: '#4b4744' });
    // west end: tall slab + glazed stair + ringed drum
    b.box(x0, 0, z0, -128, 27.5, -33.5, BR, K.BRICK); b.box(-129.6, 0, -33.5, -128, 27.5, -29.6, BR, K.BRICK);
    b.box(-128.2, H - 2.2, -37, -124, 27.5, -29.6, BR, K.BRICK);
    b.cyl(-131.6, -31, 0, 23, 2.5, 2.5, 12, '#6d9db3', K.GLASS); for (let y = 0; y < 24; y += 2.4) b.cyl(-131.6, -31, y, y + .3, 2.62, 2.62, 14, '#eceae2');
    b.cyl(-131.6, -31, 22.6, 23.2, 3.5, 3.5, 20, '#dcdcd6'); b.cyl(-131.6, -31, 23, 29, 1.5, 1.5, 10, '#c9cac6');
    for (let i = 0; i < 5; i++) ring(b, -131.6, 24 + i * 1.35, -31, 4.1, .35, .72, '#f2f1ec');
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.bar(V(-131.6 + Math.cos(a) * 3.8, 23, -31 + Math.sin(a) * 3.8), V(-131.6 + Math.cos(a) * 3.8, 30, -31 + Math.sin(a) * 3.8), .09, '#d6d6d0', 5); }
    b.wall('W', x0, z0, x1, z1, () => { for (let f = 0; f < 7; f++) row(b, 1, 15, 4, 2 + f * 3.3, 2, 1.7, { frame: FR }); });
    b.wall('N', x0, z0, x1, z1, () => { for (let f = 0; f < 7; f++) row(b, 1, 50, 14, 1.6 + f * 3.15, 2, 1.6, { frame: FR }); });
    b.wall('E', x0, z0, x1, z1, () => { for (let f = 0; f < 6; f++) win(b, 2, 2.2 + f * 3.3, 1.5, 1.6, { frame: FR }); });
    b.box(-112, H, -46, -90, H + 3, -36, '#8fb0bb', K.GLASS, { top: '#c7d3d4', topKind: K.PLAIN });
  }

  // ───────────── 体育馆 ─────────────
  {
    const [x0, z0, x1, z1] = FOOT.gym, BR = '#a84d3e', H = 14.6; solid(FOOT.gym, H);
    b.box(x0, 0, z0, x1, H, z1, BR, K.BRICK); b.rect(x0, z0, x1, z1, H + .02, ROOFTOP, K.PLAIN);
    b.box(x0 - .7, 0, z1, x1 - 2, 2.2, z1 + .8, '#cfc3b2', K.STONE); ph.rect(x0 - .7, z1, x1 - 2, z1 + .8, 2.2);
    b.box(x0, 4.9, z1, x1, 5.2, z1 + 1.1, '#e8dfcc', K.PLAIN, { noBottom: false }); b.box(x0, 5.2, z1, x1, 6.3, z1 + 1.1, BR, K.BRICK);
    b.box(x0, 7.7, z1, x1, 8.8, z1 + 1.1, BR, K.BRICK, { noBottom: false }); b.box(x0, 10.2, z1, x1, 12, z1 + 1.1, BR, K.BRICK, { noBottom: false }); b.box(x0, 12, z1, x1, 12.3, z1 + 1.35, '#e8dfcc', K.PLAIN, { noBottom: false });
    b.wall('S', x0, z0, x1, z1, (_, L) => {
      row(b, .5, L - .5, 21, 6.3, 2.62, 1.4, { cols: 2, frame: FR, glass: '#4b7488', d: .85, t: .07 });
      row(b, .5, L - .5, 21, 8.8, 2.62, 1.4, { cols: 2, frame: FR, glass: '#4b7488', d: .85, t: .07 });
      for (const [u, w] of [[3, 3.4], [9, 1.8], [13.5, 4], [20.5, 1.8], [25, 1.8], [29.5, 5.4], [38, 2], [43.5, 3.2], [50, 1.8], [54, 4]]) win(b, u, 2.4, w, 2.2, { cols: Math.max(2, Math.round(w / 1.2)), rows: 2, frame: '#4a4642', glass: '#48707e' });
      // canted bay windows
      for (const u of [12.5, 35.5]) {
        const p = [[u, 0], [u + 1.3, 2.6], [u + 5.2, 2.6], [u + 6.5, 0]].map(([a, w]) => [a, w + .9]);
        const pan = (y0, y1, c, k) => p.slice(0, -1).forEach((q, i) => b.quad(V(q[0], y0, q[1]), V(p[i + 1][0], y0, p[i + 1][1]), V(p[i + 1][0], y1, p[i + 1][1]), V(q[0], y1, q[1]), c, k));
        pan(7.9, 8.7, '#efe7d6'); pan(8.7, 11, '#5f8ea3', K.GLASS); pan(11, 11.8, '#efe7d6');
        for (const [y, up] of [[11.8, 1], [7.9, 0]]) up ? b.quad(V(p[0][0], y, p[0][1]), V(p[1][0], y, p[1][1]), V(p[2][0], y, p[2][1]), V(p[3][0], y, p[3][1]), '#efe7d6') : b.quad(V(p[3][0], y, p[3][1]), V(p[2][0], y, p[2][1]), V(p[1][0], y, p[1][1]), V(p[0][0], y, p[0][1]), '#cfc6b4');
        for (const q of p) b.box(q[0] - .07, 8.7, q[1] - .05, q[0] + .07, 11, q[1] + .06, '#efe7d6'); b.box(u + 3.2, 8.7, 3.46, u + 3.3, 11, 3.56, '#efe7d6');
      }
    });
    signs.push({ text: '体育馆', x: -20.5, y: 11.1, z: z1 + 1.18, ry: 0, h: 1.75, color: '#fbf3dd' });
    // pale louvred crown
    const cr = (xa, za, xb, zb) => b.box(xa, 16.4, za, xb, 17, zb, '#f3ead6', K.PLAIN, { noBottom: false });
    cr(x0 - 1.4, z1 + 1.3, x1 + 1.4, z1 + 1.9); cr(x0 - 1.4, z1 - 2.4, x1 + 1.4, z1 - 1.9); cr(x0 - 1.4, z0 - 1.6, x1 + 1.4, z0 - 1.1); cr(x0 - 1.4, z0 - 1.6, x0 - .9, z1 + 1.9); cr(x1 + .9, z0 - 1.6, x1 + 1.4, z1 + 1.9);
    for (let x = x0 - .5; x < x1 + .6; x += 1.9) { b.box(x, 16.3, z1 - 2.2, x + .5, 16.8, z1 + 1.6, '#f3ead6', K.PLAIN, { noBottom: false }); b.box(x, H, z1 - 2.3, x + .35, 16.4, z1 - 1.95, '#e3d9c4'); }
    for (let z = z0; z < z1; z += 1.9) { b.box(x0 - 1.4, 16.3, z, x0 + 1.4, 16.8, z + .5, '#f3ead6'); b.box(x1 - 1.4, 16.3, z, x1 + 1.4, 16.8, z + .5, '#f3ead6'); }
    b.wall('W', x0, z0, x1, z1, () => { win(b, 3, 6.4, 16, 3.8, { cols: 9, rows: 2, frame: FR }); win(b, 5, 1.6, 5, 2.6, { cols: 3 }); });
    b.wall('E', x0, z0, x1, z1, () => { win(b, 3, 6.4, 16, 3.8, { cols: 9, rows: 2, frame: FR }); });
    b.wall('N', x0, z0, x1, z1, (_, L) => { for (let f = 0; f < 3; f++) row(b, 1, L - 1, 14, 1.8 + f * 4.1, 3, 1.8, { cols: 3, frame: FR }); });
    b.cyl(-76, -30, 0, 1.2, 1.2, 1.2, 8, '#3c7fb0'); ph.circle(-76, -30, 1.2);
  }

  // ───────────── 信毅楼 ─────────────
  {
    const [x0, z0, x1, z1] = FOOT.xinyi, BR = '#a94e3f', H = 20.4; solid(FOOT.xinyi, H);
    b.box(x0, 0, z0, 6.5, 22.6, z1, BR, K.BRICK); roofDeck(b, x0, z0, 6.5, z1, 22.6, '#e6dcc8', .5);
    b.box(6.5, 0, z0, x1, H, z1 - 2.6, BR, K.BRICK); roofDeck(b, 6.5, z0, x1, z1 - 2.6, H, BR, .8);
    b.box(6.5, 0, z1 - 2.6, x1, 1.1, z1, '#cfc3b2', K.STONE);
    // stacked access balconies
    for (let f = 1; f < 6; f++) {
      const y = f * 3.4; b.box(6.5, y - .35, z1 - 2.6, x1, y, z1 + .6, '#ded8cb', K.PLAIN, { noBottom: false }); b.box(6.5, y, z1 + .3, x1, y + 1.0, z1 + .6, BR, K.BRICK);
      b.bar(V(6.5, y + 1.22, z1 + .45), V(x1, y + 1.22, z1 + .45), .05, '#eceae4'); for (let x = 8; x < x1; x += 3) b.box(x, y + 1, z1 + .42, x + .06, y + 1.22, z1 + .48, '#eceae4');
    }
    b.wall('S', 6.5, z0, x1, z1 - 2.6, (_, L) => { for (let f = 0; f < 6; f++) row(b, .4, L - .3, 11, 1.25 + f * 3.4, 3.3, 1.95, { cols: 4, frame: FR, glass: '#54808f', t: .08 }); });
    b.wall('S', x0, z0, 6.5, z1, () => {
      for (let f = 0; f < 5; f++) { win(b, 1.2, 5.6 + f * 3.35, 9, 1.7, { cols: 7, frame: FR, glass: '#5b8799' }); b.box(1.2, 5.3 + f * 3.35, 0, 10.2, 5.6 + f * 3.35, .35, '#e8dfcc'); }
      door(b, 2, 7.6, 3, { cols: 6, y: .45 });
    });
    b.box(-3.5, 3.7, z1, 17, 4.8, z1 + 4, '#ddd7ca', K.PLAIN, { noBottom: false }); for (let x = -3; x < 17; x += 1.2) b.box(x, 4.8, z1 + 3.7, x + .07, 5.5, z1 + 3.8, '#eceae4'); b.bar(V(-3.5, 5.5, z1 + 3.75), V(17, 5.5, z1 + 3.75), .05, '#eceae4');
    for (const x of [-2.9, 6.4, 16.3]) { b.cyl(x, z1 + 3.4, 0, 3.7, .3, .3, 8, '#d5cebf'); ph.circle(x, z1 + 3.4, .3); }
    steps(b, ph, -3.4, 16.8, z1, 1, 3);
    signs.push({ text: '信毅楼', x: 1, y: 7.95, z: z1 + .16, ry: 0, h: 1.35, color: '#efe2c6' });
    b.wall('E', x0, z0, x1, z1, () => { for (let f = 0; f < 6; f++) row(b, 4, 21, 3, 1.5 + f * 3.4, 2, 1.8, { frame: FR }); });
    b.wall('N', x0, z0, x1, z1, (_, L) => { for (let f = 0; f < 6; f++) row(b, 1, L - 1, 14, 1.5 + f * 3.4, 2.5, 1.8, { cols: 3, frame: FR }); });
    b.wall('W', x0, z0, x1, z1, () => { for (let f = 0; f < 6; f++) row(b, 2, 20, 4, 1.5 + f * 3.4, 2, 1.7, { frame: FR }); });
    acUnits(b, [[10, -46], [14, -46], [22, -46], [30, -40], [34, -40], [40, -46]], H);
  }

  // ───────────── 明德楼 ─────────────
  {
    const BR = '#bf6349', H = 11.2, blocks = [[62.5, -21, 77, 9], [57, -28, 77, -17.5], [57, 7, 77, 17]];
    for (const [i, f] of blocks.entries()) {
      ph.rect(...f, H); b.box(f[0], 0, f[1], f[2], H, f[3], BR, K.BRICK);
      b.box(f[0] - .18, 0, f[1] - .18, f[2] + .18, 1.5, f[3] + .18, '#9a9d9c', K.PLAIN); b.box(f[0] - .12, 4.4, f[1] - .12, f[2] + .12, 5, f[3] + .12, '#b9ad97', K.PLAIN, { noBottom: false });
      b.roof(...f, H, i ? 3.2 : 4, 1, '#6d7173');
    }
    const W = { cols: 2, frame: '#3f5a52', glass: '#53767f', sill: '#b9ad97' };
    b.wall('W', 62.5, -17.5, 77, 7, (_, L) => {
      for (const y of [5.5, 8.5]) row(b, .3, L - .3, 9, y, 1.5, 1.9, W); row(b, .3, 8.6, 3, 1.9, 1.5, 2, W); row(b, L - 8.6, L - .3, 3, 1.9, 1.5, 2, W);
      // granite portal
      b.box(8.7, 0, 0, 15.8, 6.1, .55, '#a9aaa5'); b.box(9.4, 0, .55, 15.1, 5.4, .75, '#b9b9b3'); b.quad(V(10.2, .45, .78), V(14.3, .45, .78), V(14.3, 4.1, .78), V(10.2, 4.1, .78), '#2e2723');
      for (const u of [10.2, 13.9]) b.box(u, .45, .78, u + .4, 4.1, 1.1, '#7a4a30'); for (const u of [9.1, 15.2]) { b.box(u - .1, 3, .75, u + .25, 3.6, 1.05, '#f7e3b0', K.LAMP); const p = V(u + .07, 3.3, 1.1).applyMatrix4(b.M); LAMPS.push([p.x, p.y, p.z, 3]); b.box(u - .16, 3.6, .72, u + .31, 3.75, 1.1, '#4b4a44'); }
      for (let i = 0; i < 6; i++) b.box(i * 4.4 + .1, 1.5, 0, i * 4.4 + .28, H, .16, '#4b5152');
    });
    for (let i = 0; i < 3; i++) { b.box(61.4 - (2 - i) * .4 + .2, 0, -8.6, 62.5, .15 * (i + 1), -2, '#a9aaa5'); ph.rect(61.6 - (2 - i) * .4, -8.6, 62.5, -2, .15 * (i + 1)); }
    signs.push({ text: '明德楼', x: 61.9, y: 5.15, z: -5.25, ry: -Math.PI / 2, h: 1.05, color: '#f1dfae' });
    const wf = (s, f, n) => b.wall(s, ...f, (_, L) => { for (const y of [1.9, 5.5, 8.5]) row(b, .4, L - .4, n, y, 1.6, 1.9, W); });
    wf('E', [62.5, -28, 77, 17], 14); wf('N', blocks[1], 6); wf('S', blocks[2], 6); wf('W', blocks[1], 3); wf('W', blocks[2], 3); wf('S', [57, -28, 62.5, -17.5], 2); wf('N', [57, 7, 62.5, 17], 2);
  }

  // ───────────── 勤肃楼 ─────────────
  {
    const [x0, z0, x1, z1] = FOOT.qinsu, BR = '#a54b3e', H = 20.6; solid(FOOT.qinsu, H);
    b.box(x0, 0, z0, x1, H, z1, BR, K.BRICK); roofDeck(b, x0, z0, x1, z1, H, CREAM, .5);
    b.box(84, H, -32, 92, H + 3, -21, BR, K.BRICK); b.box(83, H + 3, -33, 93, H + 3.35, -20, CREAM, K.PLAIN, { noBottom: false }); b.wall('S', 84, -32, 92, -21, () => win(b, 1.4, H + .8, 5.2, 1.7, { cols: 4 }));
    b.wall('S', x0, z0, x1, z1, () => {
      for (let f = 0; f < 6; f++) {
        const y = 1.2 + f * 3.36; for (let i = 0; i < 4; i++) win(b, 1.2 + i * 8 + (i ? 0 : .8), y, i ? 6.4 : 5, 1.9, { cols: 7, frame: FR, glass: '#5d8898', t: .08 });
        if (f) b.box(0, y - .62, 0, 33.4, y - .28, .5, '#e9decb', K.PLAIN, { noBottom: false });
        for (const u of [35, 38]) win(b, u, y + (u === 35 ? .5 : 0), 1.5, 1.6, { frame: FR, lintel: '#e9decb' });
      }
      for (let i = 0; i <= 4; i++) b.box(i * 8 + .05, 0, 0, i * 8 + .95, H, .28, '#96443a', K.BRICK, { noBack: true });
      b.box(35.4, .3, 0, 38.8, 2.6, .1, FR); b.box(34.6, 2.9, 0, 39.4, 3.2, 1.6, CREAM, K.PLAIN, { noBottom: false });
    });
    b.box(84, 3, z1, 93, 4.1, z1 + 4, '#b8a994', K.PLAIN, { noBottom: false }); for (const x of [84.5, 92.5]) { b.box(x - .4, 0, z1 + 3.1, x + .4, 3, z1 + 3.9, '#b8a994'); ph.rect(x - .4, z1 + 3.1, x + .4, z1 + 3.9); } b.wall('S', 84, z1 - 1, 93, z1 + .02, () => door(b, 2, 5.4, 2.6, { cols: 4, y: .1 }));
    signs.push({ text: '勤肃楼', x: 88.5, y: 3.55, z: z1 + 4.06, ry: 0, h: .85, color: '#5b2e20' });
    b.wall('N', x0, z0, x1, z1, (_, L) => { for (let f = 0; f < 6; f++) row(b, 1, L - 1, 10, 1.3 + f * 3.36, 2.4, 1.8, { cols: 3, frame: FR }); });
    for (const s of ['E', 'W']) b.wall(s, x0, z0, x1, z1, () => { for (let f = 0; f < 6; f++) row(b, 2, 12, 2, 1.3 + f * 3.36, 1.5, 1.8, { frame: FR }); });
    acUnits(b, [[96, -24], [99, -24], [103, -24], [106, -24], [110, -24], [113, -24]], H);
  }

  // ───────────── 实验楼（顶上有天文圆顶）─────────────
  {
    const [x0, z0, x1, z1] = FOOT.lab, BR = '#a94c3d', H = 25; solid(FOOT.lab, H); solid(FOOT.labE, 14);
    b.box(x0, 0, z0, x1, H, z1, BR, K.BRICK); roofDeck(b, x0, z0, x1, z1, H, CREAM, .6); b.box(121, 0, 40, 130, 14, 53, BR, K.BRICK); roofDeck(b, 121, 40, 130, 53, 14, CREAM, .5);
    const band = (f, u0, u1) => b.box(u0, f, 0, u1, f + .3, .34, '#ebe0cd', K.PLAIN, { noBottom: false });
    b.wall('N', x0, z0, x1, z1, () => {
      b.box(0, 0, 0, 47.5, 1.0, .3, '#dfdcd3', K.PLAIN, { noBack: true }); band(4.35, 0, 47.5);
      for (let f = 1; f < 7; f++) { const y = 1.4 + f * 3.45;
        for (const u of [9, 18.4, 27.8]) { win(b, u, y, 8.2, 2, { cols: 7, frame: FR, glass: '#5f90a8', t: .08 }); b.box(u - .1, y - .2, 0, u + 8.3, y, .24, '#ebe0cd'); }
        for (const u of [.8, 3.4, 6]) win(b, u, y, 1.9, 1.9, { frame: FR, glass: '#5f90a8', lintel: '#ebe0cd' });
        for (const u of [37.6, 40.2, 42.8, 45.2]) win(b, u, y, 1.8, 1.9, { frame: FR, glass: '#5f90a8', lintel: '#ebe0cd' });
      }
      for (const u of [1, 4.2, 9, 12.2]) win(b, u, 1.4, 2.6, 2, { cols: 3, frame: FR }); for (let u = 24.5; u < 46; u += 3.6) win(b, u, 1.4, 2.6, 2, { cols: 3, frame: FR });
      door(b, 16.4, 6.4, 3.1, { cols: 6, y: .3 }); b.box(15.4, 0, 0, 16.2, 4.4, .6, '#ead9c0'); b.box(23, 0, 0, 23.8, 4.4, .6, '#ead9c0');
    });
    b.box(97, 4.35, z0 - 2.4, 106.2, 4.95, z0, '#e8dcc8', K.PLAIN, { noBottom: false }); steps(b, ph, 97.4, 105.8, z0, -1, 2);
    signs.push({ text: '实验楼', x: 101.6, y: 5.62, z: z0 - 2.38, ry: Math.PI, h: 1.35, color: '#f6ecd2' });
    b.wall('S', x0, z0, x1, z1, (_, L) => { for (let f = 0; f < 7; f++) row(b, 1, L - 1, 11, 1.4 + f * 3.45, 3.2, 2, { cols: 4, frame: FR }); });
    b.wall('W', x0, z0, x1, z1, () => { for (let f = 0; f < 7; f++) row(b, 1, 22, 5, 1.4 + f * 3.45, 2, 2, { frame: FR, lintel: '#ebe0cd' }); });
    b.wall('E', x0, z0, x1, z1, () => { for (let f = 4; f < 7; f++) row(b, 1, 22, 5, 1.4 + f * 3.45, 2, 2, { frame: FR }); });
    b.box(84, H, 36, 98, H + 2.6, 48, '#c9c1b1'); b.cyl(91, 42, H + 2.6, H + 4, 4.1, 4.1, 20, '#e9e6dc'); // observatory
    dome(b, 91, H + 4, 42, 4.2, '#eef0ec'); b.box(104, H, 38, 118, H + 2.2, 47, '#c9c1b1'); acUnits(b, [[76, 50], [79, 50], [100, 50], [103, 50], [107, 50]], H);
  }

  // ───────────── 逸夫楼 ─────────────
  {
    const [x0, z0, x1, z1] = FOOT.yifu, BR = '#ad5141', H = 9.6; ph.rect(x0, 17, x1, z1, H); ph.rect(x0 + 1.2, z0, x1, 17, H + 3);
    b.box(x0, 0, 17, x1, H, z1, BR, K.BRICK); roofDeck(b, x0, 17, x1, z1, H, BR, .5);
    b.push(new THREE.Matrix4().makeTranslation(x0 + 1.2, 0, 0)); // sloped north half
    const w = x1 - x0 - 1.2, p = [[z0, 0], [z0, 6.4], [15, 12], [17, 12], [17, 0]];
    const side = (x, flip) => { const q = p.map(([z, y]) => V(x, y, z)); for (let i = 1; i < 4; i++) flip ? b.tri(q[0], q[i + 1], q[i], BR, K.BRICK) : b.tri(q[0], q[i], q[i + 1], BR, K.BRICK); };
    side(0, true); side(w, false); b.quad(V(w, 0, z0), V(0, 0, z0), V(0, 6.4, z0), V(w, 6.4, z0), BR, K.BRICK); b.quad(V(0, 6.4, z0), V(0, 12, 15), V(w, 12, 15), V(w, 6.4, z0), '#7f7a72', K.ROOF); b.quad(V(0, 12, 15), V(0, 12, 17), V(w, 12, 17), V(w, 12, 15), '#8d887f'); b.quad(V(0, 9, 17), V(w, 9, 17), V(w, 12, 17), V(0, 12, 17), BR, K.BRICK); b.pop();
    b.wall('W', x0 + 1.2, z0, x1, 17, () => { b.box(1.4, 0, 0, 5, 4.6, .4, '#dcc3a0', K.STONE); win(b, 2.1, .35, 2.2, 2.6, { cols: 2, d: .46 }); win(b, 2.6, 5, 1.6, 1.4, {}); win(b, 6, 6.8, 1.2, 1.2, {}); });
    for (let i = 0; i < 2; i++) { b.box(x0 + 1.2 - (2 - i) * .4, 0, 10, x0 + 1.2, .15 * (i + 1), 14.4, '#d9c5a6'); ph.rect(x0 + 1.2 - (2 - i) * .4, 10, x0 + 1.2, 14.4, .15 * (i + 1)); }
    b.wall('W', x0, 17, x1, z1, () => {
      b.box(0, 4.3, 0, 17, 5, 1.7, '#efe3cf', K.PLAIN, { noBottom: false }); b.box(0, 0, 0, 17, .9, .25, '#e3dfd6', K.PLAIN, { noBack: true });
      for (let i = 0; i < 4; i++) { win(b, 1 + i * 3.2, 1, 2.2, 3, { cols: 2, rows: 2, frame: FR }); win(b, 1 + i * 3.4, 6.6, 2, 1.8, { frame: FR, lintel: '#efe3cf' }); } door(b, 13.9, 1.8, 2.8, { cols: 2, y: .2 });
    });
    signs.push({ text: '逸夫楼', x: x0 - 1.68, y: 5.57, z: 25, ry: -Math.PI / 2, h: 1.15, color: '#3a302c' });
    b.wall('E', x0, 17, x1, z1, () => { for (const y of [1.3, 6]) row(b, .5, 16.5, 5, y, 2, 2, { frame: FR }); });
  }

  // ───────────── 勤学楼 ─────────────
  {
    const BR = '#94503f', DK = '#83463a'; ph.rect(-9, 20, 4, 43.5, 14); ph.rect(4, 25, 52, 43, 11); ph.rect(52, 22, 65, 44, 11);
    b.box(-9, 0, 20, 4, 12.6, 43.5, BR, K.BRICK); b.box(-10, 12.6, 19, 5, 13.2, 44.3, '#cfc9bb', K.PLAIN, { noBottom: false });
    b.wall('N', -9, 20, 4, 43.5, () => { // three tall arched windows
      for (let i = 0; i < 3; i++) { const u = 1.35 + i * 3.6, w = 2.9; arch(b, u, 4.6, w, 4.2, '#3f5a52', '#5d8791'); } b.box(3.4, 0, 0, 9.6, 3.2, .12, '#3a2a24'); b.box(2.6, 3.2, 0, 10.4, 3.7, 1.8, '#b8b0a0', K.PLAIN, { noBottom: false });
      for (const u of [.4, 4.45, 8.05, 12.1]) b.box(u, 0, 0, u + .5, 12.6, .25, DK, K.BRICK);
    });
    b.wall('W', -9, 20, 4, 43.5, () => { for (const y of [1.6, 5.2, 8.8]) row(b, 1, 22.5, 6, y, 1.5, 2, { frame: '#3f5a52' }); });
    b.box(4, 0, 25, 52, 9.6, 43, BR, K.BRICK); b.box(4, 0, 24.75, 52, 1.6, 25, '#8b8f8e'); b.roof(4, 25, 52, 43, 9.6, 3.6, .9, '#77787a', { hip: 0 });
    b.box(52, 0, 22, 65, 9.6, 44, BR, K.BRICK); b.box(51.85, 0, 21.85, 65.15, 1.6, 44.15, '#8b8f8e'); b.roof(52, 22, 65, 44, 9.6, 3.8, .9, '#77787a');
    const W = { cols: 3, rows: 2, frame: '#33463f', glass: '#5b858c' };
    b.wall('N', 4, 25, 52, 43, (_, L) => { for (let i = 0; i < 10; i++) { const u = i * 4.8 + .9; win(b, u, 1.9, 3, 2.5, W); win(b, u, 6.1, 3, 2.6, W); b.box(i * 4.8 - .42, 0, 0, i * 4.8 + .42, 9.3, .55, DK, K.BRICK); } });
    b.wall('S', 4, 25, 52, 43, () => { for (let i = 0; i < 10; i++) for (const y of [1.9, 6.1]) win(b, i * 4.8 + .9, y, 3, 2.4, W); });
    for (const s of ['N', 'S', 'E', 'W']) b.wall(s, 52, 22, 65, 44, (_, L) => { for (const y of [1.9, 6]) row(b, .6, (s === 'W' ? 3 : L - .6), s === 'E' ? 6 : s === 'W' ? 1 : 3, y, 2.1, 2.2, { cols: 2, frame: '#33463f' }); });
    signs.push({ text: '勤学楼', x: -2.5, y: 9.95, z: 19.7, ry: Math.PI, h: 1.1, color: '#f0dcae' });
  }

  // ───────────── 勤政楼 + 灰色攀岩墙 ─────────────
  {
    const [x0, z0, x1, z1] = FOOT.qinzheng, BR = '#91483b', H = 19; solid(FOOT.qinzheng, H);
    b.box(x0, 0, z0, x1, H, z1, BR, K.BRICK); roofDeck(b, x0, z0, x1, z1, H, '#e2dccf', .7); b.box(-38, H, 31, -34, H + 4, 35, BR, K.BRICK);
    for (const s of ['N', 'S']) b.wall(s, x0, z0, x1, z1, (_, L) => {
      for (let i = 0; i < 17; i++) { const u = i * 3.53; b.box(u, 0, 0, u + .55, H, .4, '#84413a', K.BRICK, { noBack: true });
        for (let f = 0; f < 6; f++) if (u + 3 < L && !(s === 'N' && i === 8 && !f)) { // that bay holds the countdown board
          win(b, u + 1.05, .9 + f * 3.1, 1.7, 1.6, { frame: FR }); if ((i * 7 + f * 3) % 4 < 2) b.box(u + 2.85, .8 + f * 3.1, 0, u + 3.4, 1.4 + f * 3.1, .55, '#e4e4de'); } }
    });
    b.wall('E', x0, z0, x1, z1, () => { for (let f = 2; f < 6; f++) win(b, 7.5, .9 + f * 3.1, 1.8, 1.6, { frame: FR }); });
    b.box(-21.5, 0, 21, -13.5, 6.2, 30, '#a6a8a6'); ph.rect(-21.5, 21, -13.5, 30, 6.2); b.wall('N', -21.5, 21, -13.5, 30, () => { let s = 3; const c = ['#e4ddcb', '#7f8583', '#c1665a', '#6d9bb0', '#d8b25c']; for (let i = 0; i < 46; i++) { s = (s * 73 + 41) % 997; const u = .5 + (s % 70) / 10, y = 1 + ((s * 7) % 46) / 10; b.box(u, y, 0, u + .26, y + .24, .09, c[s % 5]); } });
    signs.push({ text: '医务室', x: -13.44, y: 3.2, z: 25.5, ry: Math.PI / 2, h: .6, color: '#8a2c22' });
  }

  // ───────────── 知味堂 / 拾缘 ─────────────
  {
    const [x0, z0, x1, z1] = FOOT.zhiwei, BR = '#97493b', H = 9.2; solid(FOOT.zhiwei, H); solid(FOOT.shiyuan, 6.6);
    b.box(x0, 0, z0, x1, H, z1, BR, K.BRICK); roofDeck(b, x0, z0, x1, z1, H, CREAM, .5, '#c3b9a6'); b.box(x0, 4.1, z0 - 2.6, x1, 4.6, z0, '#eee5d3', K.PLAIN, { noBottom: false });
    b.wall('N', x0, z0, x1, z1, (_, L) => { for (const u of [3, 8.6, 14.2, 22, 27.6, 33.2]) win(b, u, 6, 3.9, 1.9, { cols: 3, frame: '#3b3532', glass: '#58808d' }); for (let u = 1.5; u < 26; u += 5) door(b, u, 4.2, 3.3, { cols: 4, y: .45, frame: '#3b3532' }); b.box(0, 8.4, 0, L, 8.7, .3, CREAM); });
    b.box(x0 + 13, 0, z0 - 1.2, x1, .45, z0, STONE); steps(b, ph, x0 + 13, x1, z0 - 1.2, -1, 3); ph.rect(x0 + 13, z0 - 1.2, x1, z0, .45);
    signs.push({ text: '知味堂', x: -108, y: 5.27, z: z0 - 2.58, ry: Math.PI, h: 1.35, color: '#f7efdc' });
    b.wall('S', x0, z0, x1, z1, (_, L) => { for (const y of [1.4, 5.8]) row(b, 1, L - 1, 9, y, 3, 1.9, { cols: 3 }); }); b.wall('E', x0, z0, x1, z1, () => { for (const y of [1.4, 5.8]) row(b, 1, 24, 5, y, 2.6, 1.9, { cols: 2 }); });
    b.box(-146, 0, 27, -133, 6.6, 46, BR, K.BRICK); roofDeck(b, -146, 27, -133, 46, 6.6, CREAM, .5);
    b.box(-146, 3.5, 22.4, -133, 4.2, 27, '#c53a2b', K.PLAIN, { noBottom: false }); for (const x of [-145.6, -139.5, -133.6]) { b.box(x, 0, 22.6, x + .3, 3.5, 22.9, '#e6e0d3'); ph.rect(x, 22.6, x + .3, 22.9); }
    b.wall('N', -146, 27, -133, 46, () => { win(b, 1, .5, 6.4, 2.8, { cols: 5, frame: '#3b3532' }); door(b, 8.4, 3.4, 2.8, { cols: 3, frame: '#3b3532' }); row(b, 1, 12, 3, 4.7, 1.3, 1.3, { frame: '#3b3532' }); });
    b.box(-139, 0, 21.6, -135.6, .9, 22, '#7d3a2f', K.BRICK); ph.rect(-139, 21.6, -135.6, 22, .9); signs.push({ text: '拾缘', x: -137.3, y: .45, z: 21.55, ry: Math.PI, h: .7, color: '#fbf3dd' });
  }

  // ───────────── 连廊：勤学楼 ↔ 明德楼 ↔ 实验楼 ─────────────
  {
    const C = '#c0b8a8'; b.box(65, 3.5, 25, 73.5, 4, 29, C, K.PLAIN, { noBottom: false }); b.box(67.5, 3.5, 17, 71.5, 4, 25, C, K.PLAIN, { noBottom: false });
    for (const [a, c, d, e] of [[65, 24.9, 67.5, 25.2], [71.5, 24.9, 73.5, 25.2], [65, 28.8, 73.5, 29.1], [67.4, 17, 67.7, 25], [71.3, 17, 71.6, 25]]) b.box(a, 4, c, d, 5, e, C);
    for (const [x, z] of [[67.8, 20], [71.2, 20], [67.8, 24.6], [71.2, 24.6], [66.2, 28.6], [72.6, 28.6]]) { b.box(x - .3, 0, z - .3, x + .3, 3.5, z + .3, C); ph.rect(x - .3, z - .3, x + .3, z + .3); }
  }
  // ───────────── 北侧过街天桥 → 二龙路中学 ─────────────
  {
    const C = '#cfc9bd'; b.box(-9.8, 5.2, -85, -6.2, 5.7, -49, C, K.PLAIN, { noBottom: false }); for (const x of [-9.8, -6.45]) { b.box(x, 5.7, -85, x + .25, 6.1, -49, C); b.box(x + .05, 6.1, -85, x + .2, 7.9, -49, '#7fa9ba', K.GLASS); } b.box(-10, 7.9, -85, -6, 8.15, -49, '#e8e4da', K.PLAIN, { noBottom: false });
    for (const z of [-55.5, -76]) for (const x of [-9.3, -6.7]) { b.cyl(x, z, 0, 5.2, .32, .32, 8, C); ph.circle(x, z, .35); }
  }
  // ───────────── 小白楼、南侧平房 ─────────────
  {
    b.box(63, 0, -45, 79, 6.6, -36.5, '#efe9dc'); b.roof(63, -45, 79, -36.5, 6.6, 2.4, .6, '#85888a'); ph.rect(63, -45, 79, -36.5, 7); for (const s of ['S', 'N']) b.wall(s, 63, -45, 79, -36.5, () => { for (const y of [1.2, 4.2]) row(b, .6, 15.4, 5, y, 1.7, 1.6, { frame: '#7a8b86' }); }); b.wall('W', 63, -45, 79, -36.5, () => door(b, 3, 2.4, 2.5, { cols: 2 }));
    signs.push({ text: '小白楼', x: 71, y: 3.35, z: -36.4, ry: 0, h: .8, color: '#7a5a3c' });
    for (const [a, c, d, h, col] of [[-44, 49, -18, 3.6, '#c3bcae'], [-14, 48.5, 0, 3.4, '#a5604e'], [4, 49, 14, 3.4, '#b7afa1'], [18, 49.5, 42, 3.6, '#a5604e']]) { b.box(a, 0, c, d, h, c + 4.4, col, K.PLAIN); b.box(a - .3, h, c - .3, d + .3, h + .3, c + 4.7, '#8a8b88'); ph.rect(a, c, d, c + 4.4, h); b.wall('N', a, c, d, c + 4.4, (_, L) => row(b, .4, L - .4, Math.round(L / 3.4), 1.1, 1.5, 1.4, {})); }
  }
}

export function ring(b, x, y, z, r, t, h, color, seg = 28) {
  for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2, c = (i + 1) / seg * Math.PI * 2, p = (q, rr, yy) => V(x + Math.cos(q) * rr, yy, z + Math.sin(q) * rr);
    b.quad(p(c, r, y), p(a, r, y), p(a, r, y + h), p(c, r, y + h), color); b.quad(p(a, r - t, y), p(c, r - t, y), p(c, r - t, y + h), p(a, r - t, y + h), color);
    b.quad(p(c, r, y + h), p(a, r, y + h), p(a, r - t, y + h), p(c, r - t, y + h), color); b.quad(p(a, r, y), p(c, r, y), p(c, r - t, y), p(a, r - t, y), color);
  }
}
export function dome(b, x, y, z, r, color, kind = K.PLAIN, seg = 20, st = 6) {
  const p = (i, j) => { const a = i / seg * Math.PI * 2, e = j / st * Math.PI / 2; return V(x + Math.cos(a) * Math.cos(e) * r, y + Math.sin(e) * r, z + Math.sin(a) * Math.cos(e) * r); };
  for (let i = 0; i < seg; i++) for (let j = 0; j < st; j++) b.quad(p(i + 1, j), p(i, j), p(i, j + 1), p(i + 1, j + 1), i === 3 ? '#8b9596' : color, kind);
}
function arch(b, u, y, w, h, frame, glass) {
  const n = 10, r = w / 2, pts = [[u, y], [u + w, y], [u + w, y + h]]; for (let i = 1; i < n; i++) { const a = i / n * Math.PI; pts.push([u + r + Math.cos(a) * r, y + h + Math.sin(a) * r]); } pts.push([u, y + h]);
  const c = [u + r, y + h * .6]; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; b.tri(V(c[0], c[1], .14), V(p[0], p[1], .14), V(q[0], q[1], .14), glass, K.GLASS); const s = (k, t) => [c[0] + (k[0] - c[0]) * t, c[1] + (k[1] - c[1]) * t], P = s(p, 1.07), Q = s(q, 1.07); b.quad(V(...p, .2), V(...P, .2), V(...Q, .2), V(...q, .2), '#c9bda6'); });
  for (const f of [1 / 3, 2 / 3]) b.box(u + w * f - .05, y, .14, u + w * f + .05, y + h + r * .92, .19, frame); for (let k = 1; k < 5; k++) b.box(u, y + k * h / 4 - .04, .14, u + w, y + k * h / 4 + .04, .19, frame);
}
