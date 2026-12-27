import * as THREE from 'three';
import { K } from './materials.js';
import { LAMPS } from './dusk.js';
import { V, win, rng } from './geo.js';
import { hoop, bench, plane, textTexture } from './props.js';

/**
 * 东小院 as it was while the International Department was here (2017–2020). Room layout from the school's own plan,
 * sizes from the 2018/2020 satellite releases, façades from the 720° tour and two photos of the yard and gate.
 */
export const YARD = {
  office: [174.6, -36.4, 185.6, -28.5], rooms: [174.6, -28.5, 185.6, 41.5], lodge: [174.6, 41.5, 185.6, 50],
  north: [159, -36.6, 169.6, -28], shed: [143.6, 6, 158.8, 15], south: [142.6, 30.8, 168.6, 39], centre: [149, 45.5, 168.6, 54.5], art: [148, 57, 162.6, 64.4], annex: [132, 41, 144.6, 54],
};
export const GOALS = { x: 166.6, n: -23.4, s: 8.1, w: 3, h: 2 };
const WALL = '#ad533f', BASE = '#6f7275', TRIM = '#85878a', COPE = '#77797b', DOOR = '#d2d0d9', RED = '#a5402f', PALE = '#eeeeea';

/** one flat-roofed bungalow: brick over a grey plinth, dark parapet */
function block(b, ph, [x0, z0, x1, z1], h, roof = '#a9a7a0') {
  b.box(x0, 0, z0, x1, h, z1, WALL, K.BRICK); b.box(x0 - .05, 0, z0 - .05, x1 + .05, 1, z1 + .05, BASE);
  b.box(x0 - .1, h - .32, z0 - .1, x1 + .1, h, z1 + .1, COPE, K.PLAIN, { noBottom: false, top: roof }); ph.rect(x0, z0, x1, z1, h);
}
/** grey-white double door with a transom, grey surround and a canopy with a red fascia */
function door(b, u) {
  b.box(u - .2, 0, 0, u + 1.55, 2.92, .07, TRIM); b.box(u, 0, .07, u + 1.35, 2.18, .11, DOOR); b.box(u + .665, .05, .11, u + .685, 2.14, .116, '#8f8f99');
  for (const s of [.2, .85]) b.quad(V(u + s, 1.45, .115), V(u + s + .3, 1.45, .115), V(u + s + .3, 1.82, .115), V(u + s, 1.82, .115), '#3f5a66', K.GLASS);
  for (const s of [.58, .72]) b.box(u + s, .98, .11, u + s + .05, 1.1, .16, '#8b8e90');
  b.box(u, 2.24, .07, u + 1.35, 2.78, .1, PALE); b.quad(V(u + .06, 2.3, .105), V(u + 1.29, 2.3, .105), V(u + 1.29, 2.72, .105), V(u + .06, 2.72, .105), '#4a6a77', K.GLASS);
  b.box(u - .2, 2.88, .07, u + 1.55, 3.0, .1, '#39383c', K.PLAIN, { noBack: true });
  b.box(u - .32, 3.0, 0, u + 1.67, 3.1, 1.12, '#e8e2d4', K.PLAIN, { noBottom: false }); b.box(u - .36, 2.98, 1.12, u + 1.71, 3.16, 1.17, RED, K.PLAIN, { noBottom: false });
}
function pane(b, u, w = 1.3) { b.box(u - .2, .98, 0, u + w + .2, 2.72, .07, TRIM); win(b, u, 1.12, w, 1.46, { cols: 2, frame: PALE, glass: '#4d6f7c', d: .1, t: .07, transom: .72 }); }
function pipe(b, u, h) { b.bar(V(u, .2, .14), V(u, h, .14), .055, '#e4e2db', 7); b.bar(V(u, .2, .14), V(u, .1, .3), .055, '#e4e2db', 7); }
function flood(b, u, h) { b.box(u - .03, h, -.1, u + .03, h + .22, -.04, '#5f6365'); b.box(u - .22, h + .18, -.06, u + .22, h + .46, .1, '#dfe0dc', K.LAMP, { noBottom: false }); const p = V(u, h + .3, .3).applyMatrix4(b.M); LAMPS.push([p.x, p.y, p.z, 4.5]); }
/** door door | window window, repeated along a wall */
function rooms(b, L, n, h) {
  const s = L / n;
  for (let i = 0; i < n; i++) { const o = i * s; door(b, o + .55); door(b, o + 2.75); pane(b, o + 5.35); pane(b, o + 7.75); pipe(b, o + 2.33, h - .3); b.box(o + 4.55, 2.0, 0, o + 4.95, 2.18, .05, '#4a8dbd'); if (i % 2 === 0) { flood(b, o + 6.9, h); b.box(o + 7, 1.5, 0, o + 7.32, 2, .14, '#d9d3c3'); } }
}
/** glazed poster boards */
function posters(b, u0, u1, n, r) {
  const s = (u1 - u0) / n, INK = ['#c9553f', '#5b9cc0', '#e2b65a', '#6fa57c', '#e9dcc0', '#8a76a8'];
  for (let i = 0; i < n; i++) { const u = u0 + s * i + (s - 2.1) / 2; b.box(u, 1.08, 0, u + 2.1, 2.42, .1, '#cfccc2', K.PLAIN, { noBottom: false }); b.box(u + .08, 1.16, .1, u + 2.02, 2.34, .112, ['#efe6d2', '#a9cddd', '#f1ead9'][i % 3]); b.box(u + .08, 2.1, .112, u + 2.02, 2.34, .118, INK[i % 2]);
    for (let j = 0; j < 4; j++) for (let k = 0; k < 2; k++) if (r() > .12) b.box(u + .16 + j * .46, 1.24 + k * .42, .112, u + .54 + j * .46, 1.58 + k * .42, .12, INK[Math.floor(r() * 6)]); }
}
/** cracked-ice lattice: bars along the borders between scattered points */
function ice(b, x0, y0, x1, y1, step, r, col) {
  const nx = Math.max(2, Math.round((x1 - x0) / step)), ny = Math.max(2, Math.round((y1 - y0) / step)), P = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) P.push([x0 + (i + .5 + (r() - .5) * .85) * (x1 - x0) / nx, y0 + (j + .5 + (r() - .5) * .85) * (y1 - y0) / ny]);
  P.forEach((a, i) => {
    let cell = [[x0, y0, -1], [x1, y0, -1], [x1, y1, -1], [x0, y1, -1]]; // [x, y, neighbour across the edge that starts here]
    P.forEach((q, j) => { if (j === i) return; const mx = (a[0] + q[0]) / 2, my = (a[1] + q[1]) / 2, side = (p) => (p[0] - mx) * (q[0] - a[0]) + (p[1] - my) * (q[1] - a[1]), out = [];
      cell.forEach((p, k) => { const n = cell[(k + 1) % cell.length], d = side(p), e = side(n), X = () => { const t = d / (d - e); return [p[0] + (n[0] - p[0]) * t, p[1] + (n[1] - p[1]) * t]; }; if (d <= 0) out.push(p); if (d <= 0 && e > 0) out.push([...X(), j]); if (d > 0 && e <= 0) out.push([...X(), p[2]]); }); cell = out; });
    cell.forEach((p, k) => { if (p[2] > i) { const n = cell[(k + 1) % cell.length]; if (Math.hypot(n[0] - p[0], n[1] - p[1]) > .01) b.bar(V(p[0], p[1], 0), V(n[0], n[1], 0), .013, col, 4); } });
  });
}
/** 2 m gate leaf hinged at the local origin: studded red outer half, lattice inner half, lattice band above */
function leaf(b, r) {
  const S = '#5d7583', T = .035, bar = (x0, y0, x1, y1) => b.box(x0, y0, -T, x1, y1, T, S, K.PLAIN, { noBottom: false });
  for (const y of [.12, 2.12, 2.5]) bar(0, y, 1.97, y + .07); for (const x of [0, .97, 1.9]) bar(x, .12, x + .07, x === .97 ? 2.19 : 2.57);
  b.box(.07, .19, -.022, .97, 2.12, .022, '#8c2f2b', K.PLAIN, { noBottom: false }); b.box(1.04, .19, -.022, 1.9, .34, .022, '#8c2f2b', K.PLAIN); bar(1.04, .34, 1.9, .38);
  const stud = (x, y, rad) => { for (const s of [1, -1]) b.geo(new THREE.IcosahedronGeometry(rad, 1), new THREE.Matrix4().makeTranslation(x, y, s * .025), '#d9ab55'); };
  for (const x of [.25, .52, .79]) for (let k = 0; k < 5; k++) stud(x, .42 + k * .37, .042); for (const x of [1.25, 1.47, 1.69]) stud(x, .265, .03);
  ice(b, 1.04, .38, 1.9, 2.12, .17, r, S); ice(b, .07, 2.19, 1.9, 2.5, .15, r, S);
}
function goal(b, ph, z, dir) { // dir: which way the net runs
  const { x, w, h } = GOALS, W = '#f4f2ea', d = 1 * dir, L = x - w / 2, R = x + w / 2;
  for (const u of [L, R]) { b.bar(V(u, 0, z), V(u, h, z), .05, W, 7); b.bar(V(u, h, z), V(u, h, z + d * .35), .03, W, 5); b.bar(V(u, h, z + d * .35), V(u, 0, z + d), .03, W, 5); b.bar(V(u, .03, z), V(u, .03, z + d), .03, W, 5); }
  b.bar(V(L, h, z), V(R, h, z), .05, W, 7); b.bar(V(L, .03, z + d), V(R, .03, z + d), .03, W, 5);
  const back = (u, t) => V(u, h * (1 - t), z + d * (.35 + .65 * t)); for (let i = 0; i <= 15; i++) b.bar(back(L + w * i / 15, 0), back(L + w * i / 15, 1), .006, W, 3); for (let i = 0; i <= 10; i++) b.bar(back(L, i / 10), back(R, i / 10), .006, W, 3);
  for (const u of [L, R]) for (let i = 1; i < 9; i++) { const y = h * i / 9; b.bar(V(u, y, z), V(u, y, z + d * (.35 + .65 * (1 - y / h))), .006, W, 3); }
  const a = Math.min(z, z + d), c = Math.max(z, z + d); for (const q of [[L - .05, a, L + .05, c], [R - .05, a, R + .05, c], dir > 0 ? [L, c - .12, R, c] : [L, a, R, a + .12]]) ph.rect(...q, h).soft = true;
}
function gateSign() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 660; const g = c.getContext('2d'), F = '"Songti SC","STSong","SimSun","Noto Serif CJK SC",serif'; g.fillStyle = '#f3f0e6'; g.fillRect(0, 0, 128, 660); g.fillStyle = '#2b2a2a'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold 32px ${F}`; [...'北京师范大学'].forEach((q, i) => g.fillText(q, 92, 34 + i * 38)); [...'附属实验中学'].forEach((q, i) => g.fillText(q, 38, 34 + i * 38)); g.font = `bold 92px ${F}`; [...'国际部'].forEach((q, i) => g.fillText(q, 64, 335 + i * 125));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { ratio: 128 / 660 }; return t;
}

export function buildEastYard(b, ph, scene, forest) {
  const r = rng(41), Y = YARD, H = 3.9;
  // ── paving: grey blocks, a red brick edge along the classrooms
  const G = '#9ea2a6'; b.rect(158.8, -36.8, 187.2, 66.4, .02, G, K.PAVER); b.rect(139.4, 15, 158.8, 66, .02, G, K.PAVER); b.rect(173.9, -28.5, 174.6, 50, .032, '#c0644d', K.PAVER);
  // ── the long classroom row on Huayuan Street, its office end and the gatekeeper's lodge
  block(b, ph, Y.office, 3.7); block(b, ph, Y.rooms, H); block(b, ph, Y.lodge, 3.5, '#d9dbd6');
  b.wall('W', ...Y.rooms, (_, L) => rooms(b, L, 7, H)); b.wall('W', ...Y.office, () => { door(b, 3.2); pane(b, .9); pane(b, 5.9); }); b.wall('W', ...Y.lodge, () => { door(b, 1.2); pane(b, 4.2); pane(b, 6.4); }); b.wall('S', ...Y.lodge, () => { door(b, 7); pane(b, 2.2, 1.8); });
  plane(scene, textTexture('传达室', { color: '#f3efe2', bg: '#3f7fae', px: 96 }), 180.1, 2.25, 50.08, 0, .34, { opaque: true });
  b.wall('E', 174.6, -36.4, 185.6, 41.5, (_, L) => { for (let i = 0; i < 13; i++) pane(b, 2 + i * (L - 3) / 13); });
  for (const z of [-24, -9, 7, 21, 35]) { b.box(178, H, z, 179.4, H + .9, z + .8, '#d9dad6'); b.box(178.15, H + .15, z + .8, 179.25, H + .78, z + .84, '#8f9593'); }
  // ── north classroom, and the low wall closing the gap beside it
  block(b, ph, Y.north, 3.6); b.wall('S', ...Y.north, () => { pane(b, 1); door(b, 3.9); pane(b, 7.4); }); b.wall('E', ...Y.north, () => { pane(b, 1.6); pane(b, 5); });
  b.box(169.6, 0, -31.2, 174.6, 1.5, -30.9, '#efece3'); b.box(169.6, 1.5, -31.26, 174.6, 1.62, -30.84, COPE, K.PLAIN, { noBottom: false }); ph.rect(169.6, -31.2, 174.6, -30.9, 1.62);
  // ── west wall with its row of poster boards
  b.box(158.4, 0, -28, 158.8, 3.2, 6, WALL, K.BRICK); b.box(158.35, 0, -28, 158.85, 1, 6, BASE); b.box(158.3, 3.2, -28, 158.9, 3.42, 6, COPE, K.PLAIN, { noBottom: false }); ph.rect(158.4, -37, 158.8, 6, 3.4);
  b.box(158.4, 0, -37, 158.8, 3.2, -28, WALL, K.BRICK); b.wall('E', 158.4, -26.6, 158.85, 5.4, (_, L) => posters(b, 0, L, 11, r));
  block(b, ph, Y.shed, 3.42); b.wall('E', ...Y.shed, () => posters(b, 2.6, 6.4, 1, r)); b.wall('S', ...Y.shed, () => { pane(b, 2); door(b, 5); pane(b, 8.6); pane(b, 11.6); }); b.wall('N', ...Y.shed, () => { pane(b, 3); pane(b, 9); }); b.wall('W', ...Y.shed, () => pane(b, 3.6));
  // ── the two rows south of the tree: classrooms and offices, then the Education Centre
  block(b, ph, Y.south, 4); b.wall('N', ...Y.south, () => { for (const u of [1, 9.6, 18.4]) door(b, u); for (const u of [3.6, 6.2, 12.4, 15, 21.2, 23.8]) pane(b, u); pipe(b, 8.6, 3.7); pipe(b, 17.4, 3.7); }); b.wall('S', ...Y.south, () => { for (let i = 0; i < 8; i++) pane(b, 1 + i * 3.1); }); b.wall('E', ...Y.south, () => { pane(b, 1.4); pane(b, 5); }); b.wall('W', ...Y.south, () => pane(b, 3.4));
  b.box(147, 3.05, 39, 168.6, 3.2, 42.2, '#e4e6e1', K.PLAIN, { noBottom: false }); for (let x = 147.3; x < 169; x += 4.2) { b.cyl(x, 42, 0, 3.05, .06, .06, 7, '#c9ccc8'); ph.circle(x, 42, .1, 3); }
  block(b, ph, Y.centre, 4.2, '#bdb9ae'); b.wall('N', ...Y.centre, () => { door(b, 8.8); for (const u of [1.2, 4, 6.4, 12, 14.4, 17]) pane(b, u); }); b.wall('E', ...Y.centre, () => { pane(b, 1.4); pane(b, 4); pane(b, 6.6); }); b.wall('W', ...Y.centre, () => { pane(b, 2); pane(b, 5.6); }); b.wall('S', ...Y.centre, () => { for (let i = 0; i < 6; i++) pane(b, 1.2 + i * 3.1); });
  block(b, ph, Y.art, 4, '#dfe5e2'); b.wall('N', ...Y.art, () => { door(b, 6.4); for (const u of [1.2, 3.8, 9.4, 12]) pane(b, u); }); b.wall('E', ...Y.art, () => { pane(b, 1.6); pane(b, 4.6); });
  block(b, ph, Y.annex, 4.4, '#b5b1a7'); b.wall('E', ...Y.annex, () => { for (const u of [1.4, 4.4, 7.4, 10.4]) pane(b, u); }); b.wall('N', ...Y.annex, () => { for (const u of [1.6, 5.4, 9.2]) pane(b, u); });
  // teal-roofed shelter along the south wall
  b.box(165.4, 2.55, 62.6, 184.4, 2.68, 65.7, '#4e9f99', K.PLAIN, { noBottom: false }); for (let x = 165.7; x < 185; x += 4.6) for (const z of [62.9, 65.4]) { b.cyl(x, z, 0, 2.55, .05, .05, 7, '#d5d8d4'); ph.circle(x, z, .1, 2.5); }
  // ── street wall and the International Department gate
  const run = (z0, z1) => { b.box(187.22, 0, z0, 187.58, .55, z1, '#8a8d8d'); b.box(187.26, .55, z0, 187.54, 2.35, z1, '#f0ede4'); b.roof(187.22, z0, 187.58, z1, 2.62, .3, .2, '#6b7073', { hip: 0 }); ph.rect(187.22, z0, 187.58, z1, 2.9); };
  run(-37, 52.6); run(58.6, 67);
  for (const z of [53.1, 58.1]) { const x = 187.4, q = .47; b.box(x - q, 0, z - q, x + q, 3.05, z + q, '#6b6e70', K.BRICK); b.box(x - q - .1, 3.05, z - q - .1, x + q + .1, 3.2, z + q + .1, '#5d6062', K.PLAIN, { noBottom: false }); b.box(x - q - .2, 3.2, z - q - .2, x + q + .2, 3.36, z + q + .2, '#6b6e70', K.PLAIN, { noBottom: false }); b.roof(x - q, z - q, x + q, z + q, 3.64, .55, .38, '#6b7073'); b.cyl(x, z, 4.1, 4.3, .1, .12, 8, '#5d6062'); b.geo(new THREE.IcosahedronGeometry(.13, 1), new THREE.Matrix4().makeTranslation(x, 4.38, z), '#6b6e70'); ph.rect(x - q, z - q, x + q, z + q, 4); }
  b.at(187.4, 0, 53.6, -Math.PI / 2, 1, () => leaf(b, r)); ph.rect(187.34, 53.6, 187.46, 55.6, 2.6).soft = true; // the north leaf is shut, the south one stands open
  b.at(187.4, 0, 57.58, Math.PI + .12, 1, () => leaf(b, r)); ph.wall([[187.4, 57.58], [185.42, 57.82]], 2.6, .12);
  b.box(187.87, .72, 52.86, 187.93, 2.94, 53.34, '#dedacd', K.PLAIN, { noBottom: false }); plane(scene, gateSign(), 187.945, 1.83, 53.1, Math.PI / 2, 2.14, { opaque: true });
  // ── yard: two small goals the students carried in, basketball stands with padded bases behind them
  for (const [z, d] of [[GOALS.n, -1], [GOALS.s, 1]]) { goal(b, ph, z, d); const p = z + d * 2.3; hoop(b, ph, GOALS.x, p, -d, '#3a8f97'); b.box(GOALS.x - .55, 0, Math.min(p - d * .3, p + d * 1), GOALS.x + .55, 1.05, Math.max(p - d * .3, p + d * 1), '#2f58b0', K.PLAIN); ph.rect(GOALS.x - .55, Math.min(p - d * .3, p + d * 1), GOALS.x + .55, Math.max(p - d * .3, p + d * 1), 1.05); }
  bench(b, ph, 156.4, 26.2, 0); bench(b, ph, 150.6, 26.2, 0);
  const T = (t, x, z, s) => { forest.add(t, x, z, s); ph.circle(x, z, .35 * s, 8); }; b.box(152.5, 0, 21.5, 155.5, .3, 24.5, '#9a9a96', K.PLAIN, { top: '#8a7a5e' }); ph.rect(152.5, 21.5, 155.5, 24.5, .3);
  T('broad', 154, 23, 1.45); T('broad', 160.8, -25.4, 1.1); T('broad', 186.4, -21, 1.25); T('broad', 180.6, 52.2, 1.05); T('broad', 146, .4, 1.1); T('broad', 152.4, 1, 1.15); T('broad', 156.4, -.6, .95);
}
