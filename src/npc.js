import * as THREE from 'three';
import { Student } from './character.js';
import { paint } from './materials.js';
import { Builder, V } from './geo.js';
import { GOALS } from './eastyard.js';

const PATHS = [
  [[-8, 18.6], [60, 18.6], [60, 14], [10, 14.9], [9.5, 18.6]].slice(0, 2), [[-142, 4], [-131, 14], [-122, 20.6], [-20, 20], [-3, 17.6]], [[-134, -4], [-133, -25.8], [-72, -25.4], [-18, -24.9], [-11, -24.6], [-6.5, -22.8], [54, -22.6]],
  [[60, -10], [79.6, 14], [84, 18], [86, 26]].slice(1), [[84, -16], [100, 14], [118, 16], [118, 7.6], [128, 7.4], [138.4, 2.6], [142.3, 4.2], [142.2, 17.4], [157, 18.2]].slice(1), [[34, -4.9], [15, -5], [11, 8], [30, 18.6]].slice(0, 2),
];
const LINES = {
  walk: ['嗨！', '下午好！', '去食堂吗？', '下节是体育课。', '今天真热。', '一起走？'], run: ['借过！', '还有两圈！', '跑起来！'], pp: ['等我打完这局。', '下一个你来？'],
  ball: ['一起投两个？', '传球！', '看我这个。'], sit: ['这儿凉快。', '坐会儿？'], foot: ['传球！', '看球！', '国际部杯，来吗？'], cheer: ['好球！', '这球能进！'], chat: ['下节课在哪间教室？', '托福考得怎么样？'],
};
const EVENING = { walk: ['明天见！', '放学啦！', '一起回家？', '晚霞真好看。', '作业写完了吗？', '拜拜！'], chat: ['周末去哪儿？', '今天作业不多。'], sit: ['再坐会儿就走。', '你看那边的云。'], ball: ['再投五个就走。', '传球！'], foot: ['最后一球！', '传球！', '看球！'] };
// after school: out of a building, through the west gate, off along the street, then round again
const SOUTH = [[-3, 18.7], [-20, 20], [-122, 20.6], [-131.5, 14.3], [-141, 5]], NORTH = [[-6.5, -22.8], [-11, -24.6], [-18, -24.9], [-72, -25.4], [-133, -25.8], [-134, -4], [-141, 2]];
const OUT = [[-149.4, 3.42], [-152.8, 3.42]], HOME = [[[59, -5.2], [34, -4.9], [34, 18.6], ...SOUTH, ...OUT, [-152.8, 57]], [[7, -21.4], ...NORTH, ...OUT, [-152.8, -74]], [[86, 26], [84, 18], [60, 18.6], ...SOUTH, ...OUT, [-152.8, -74]], [[54, -22.6], ...NORTH, ...OUT, [-152.8, 57]], [[-108, 20.2], ...SOUTH.slice(2), ...OUT, [-152.8, 57]]];
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const loop = Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), h = 25.75, r = 17.2; return Math.abs(c) > .0001 ? [-58.25 + Math.sign(c) * h + c * r, -5.5 + s * r] : [-58.25, -5.5 + s * r]; });
// kick-about in the 东小院: three passers, a keeper and a defender. The ball goes A → B → C → goal → back to A.
const KICK = [[163.6, -5], [170.2, -9.4], [164.6, -15.6]], KEEPER = [GOALS.x, GOALS.n + .55];
const RALLY = (() => {
  const near = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) / l * .46, p[1] + (q[1] - p[1]) / l * .46]; }, [A, B, C] = KICK, a = near(A, KEEPER), b = near(B, A), c = near(C, B), save = near(KEEPER, C), net = [GOALS.x + 1.05, GOALS.n - .55];
  const L = []; let t = 0; const go = (p, q, who, v, h) => { const T = Math.hypot(q[0] - p[0], q[1] - p[1]) / v; L.push({ p, q, who, h, t0: t, t1: t + .7, t2: t + .7 + T }); t += .7 + T; };
  go(a, b, 0, 9, .1); go(b, c, 1, 9, .1); go(c, save, 2, 13, .35); go(save, a, 3, 10, 1.7); go(a, b, 0, 9, .1); go(b, c, 1, 9, .1); go(c, net, 2, 14, .5); go(net, a, 3, 10, 1.9); return { L, T: t };
})();
export class Crowd {
  constructor(scene, ph) {
    this.ph = ph; this.quiet = 0; this.talking = null; this.list = []; const H = ['pony', 'short', 'long', 'short', 'bun', 'short'], S = ['#eeb58e', '#f0c19d', '#e2a47c'], B = ['#d8a23d', '#4b6f8d', null, '#b4513f', '#54785f', '#6b5b86'];
    const add = (x, z, o = {}) => { const i = this.list.length, hair = o.hair || H[(i * 5 + 1) % 6], boys = o.outfit && o.outfit !== 'red' ? o.outfit : i % 4 < 2 ? 'summer' : 'navy';
      // girls all wear the red tracksuit, boys the white-and-red summer uniform or the dark one
      const s = new Student({ skin: S[i % 3], bag: B[(i + 2) % 6], h: .95 + (i * 37 % 10) / 90, ...o, hair, outfit: hair === 'short' ? boys : 'red' }); s.root.position.set(x, 0, z); scene.add(s.root); const n = { s, x, z, hold: 0, mute: 0, say: i, pitch: 205 + i * 47 % 105, talk: 'walk', ...o }; this.list.push(n); return n; };
    PATHS.forEach((p, i) => { const n = add(...p[0], {}); Object.assign(n, { path: p, i: 0, dir: 1, v: 1.25 + i * .06 }); if (i % 2 === 0) { const m = add(p[0][0] + .8, p[0][1] + .7, {}); Object.assign(m, { path: p.map(([x, z]) => [x + .75, z + .7]), i: 0, dir: 1, v: 1.25 + i * .06 }); } });
    for (const k of [0, 13, 15]) Object.assign(add(...loop[k], { outfit: 'summer', bag: null }), { path: loop, closed: true, talk: 'run', i: k, dir: 1, v: 3.6 + (k % 3) * .2 });
    // a ping-pong rally and a kick-about at the hoop
    const p1 = add(39.6, -20.6, { outfit: 'summer', bag: null }), p2 = add(43.8, -20.6, { outfit: 'red', bag: null }); p1.s.root.rotation.y = Math.PI / 2; p2.s.root.rotation.y = -Math.PI / 2; [p1, p2].forEach((q, j) => q.s.pose = (u, f, s, t) => { if (s > 0) { u.rotation.x = -.7 + Math.sin(t * 5 + j * Math.PI) * .5; f.rotation.x = -1.1; } });
    p1.talk = p2.talk = 'pp'; p1.busy = p2.busy = true; const b1 = add(-58.6, -14.2, { outfit: 'summer', bag: null, hair: 'short' }), b2 = add(-55, -11.6, { outfit: 'navy', bag: null, hair: 'short' }), b3 = add(-62.4, -11.8, { outfit: 'red', bag: null, hair: 'pony' }); b1.s.root.rotation.y = Math.PI; b2.s.root.rotation.y = -2.2; b3.s.root.rotation.y = 2.4;
    b1.s.pose = (u, f, s, t) => { const k = (t % 3.2) / 3.2; if (k < .3) { u.rotation.x = -1.1 - k * 6; f.rotation.x = -1.2 + k * 3; } else u.rotation.x = -.5; }; this.shooter = b1; b1.busy = true; b1.talk = b2.talk = b3.talk = 'ball';
    const seat = [[47.4, -8.45, 0, 'summer', 'long'], [52.6, -1.55, Math.PI, 'summer', 'short']]; seat.forEach(([x, z, r, o, h]) => { const n = add(x, z, { outfit: o, hair: h, bag: null }); n.s.root.rotation.y = r; n.sit = true; n.talk = 'sit'; });
    const ball = (r, c) => { const b = new Builder(); b.geo(new THREE.IcosahedronGeometry(r, 2), null, c); const m = new THREE.Mesh(b.build(), paint()); m.castShadow = true; scene.add(m); return m; }; this.bb = ball(.13, '#d9742f');
    // 东小院: the kick-about, someone cheering, a pair chatting by the classrooms, two under the tree, two walking in from the gate
    const E = { bag: null }, look = ['summer', 'red', 'summer', 'navy', 'red'], hair = ['short', 'pony', 'short', 'short', 'short'];
    this.team = [...KICK, KEEPER, [167.9, -13.4]].map(([x, z], i) => { const n = add(x, z, { outfit: look[i], hair: hair[i], ...E }); n.busy = true; n.talk = 'foot'; return n; }); this.fb = ball(.11, '#f3f1ea');
    this.team[3].s.pose = (u, f, s) => { u.rotation.x = -.55; u.rotation.z = s * .5; f.rotation.x = -.7; };
    const c1 = add(172.8, -3.4, { outfit: 'navy', hair: 'short', ...E }); c1.s.root.rotation.y = -1.9; c1.talk = 'cheer';
    for (const [x, z, a, o, h] of [[172.6, 6.2, -2.6, 'red', 'long'], [171.9, 5.1, .55, 'summer', 'bun']]) { const n = add(x, z, { outfit: o, hair: h }); n.s.root.rotation.y = a; n.talk = 'chat'; }
    for (const [x, o, h] of [[156.05, 'summer', 'long'], [156.8, 'navy', 'short']]) { const n = add(x, 26.1, { outfit: o, hair: h, ...E }); n.s.root.rotation.y = Math.PI; n.sit = true; n.talk = 'sit'; }
    for (const [d, z] of [[0, 0], [.8, .7]]) Object.assign(add(172 - d, 40 + z, {}), { path: [[185.6, 55.2 + z * .8], [171.9 - d, 54.6 + z], [171.7 - d, 16], [171.9 - d, 9.5]], i: 1, dir: 1, v: 1.3 }); this.pb = ball(.035, '#fff6df');
    this.emit = null; this.dusk = false; this.was = {}; this.home = []; // pairs heading home, spread along their routes
    HOME.forEach((p, i) => { for (const j of [0, 1]) { const o = j * .75, path = p.map(([x, z], k) => k > p.length - 4 ? [x - j * (k > p.length - 3 ? .7 : 0), z + (k < p.length - 1 ? j * 1.65 : 0)] : z > 5 ? [x + o * .4, z - o * .66] : [x + o, z + o * .93]), at = 1 + (i * 3) % (p.length - 5), n = add(...path[at], { hair: H[(i * 2 + j) % 6] }); Object.assign(n, { path, once: true, i: at + 1, dir: 1, v: 1.32 + i * .05, mate: j ? this.home[this.home.length - 1] : null }); n.s.root.visible = false; n.s.root.scale.setScalar(1e-4); this.home.push(n); } });
    this.merge(scene);
    // birds
    const bb = new Builder(); bb.tri(V(0, 0, .3), V(0, .02, -.3), V(.9, .1, -.1), '#4b5563'); bb.tri(V(0, .02, -.3), V(0, 0, .3), V(.9, .1, -.1), '#4b5563'); bb.tri(V(0, 0, .3), V(0, .02, -.3), V(-.9, .1, -.1), '#4b5563'); bb.tri(V(0, .02, -.3), V(0, 0, .3), V(-.9, .1, -.1), '#4b5563'); const g = bb.build(), base = g.attributes.position.array.slice(); this.birdG = g; this.birdBase = base; this.birds = new THREE.InstancedMesh(g, paint(), 14); this.birds.frustumCulled = false; scene.add(this.birds);
  }
  /** draw everybody at once: all body parts in one skinned mesh whose bones are the joints they hung from (a second one for the heads, which take no shadows) */
  merge(scene) {
    const joints = [], sets = [true, false].map(receive => ({ receive, parts: [] }));
    for (const { s } of this.list) { const M = []; s.root.traverse(o => { if (o.isMesh) M.push(o); }); for (const m of M) { sets[m.receiveShadow ? 0 : 1].parts.push([m.geometry, joints.length]); joints.push(m.parent); m.removeFromParent(); } }
    const skeleton = new THREE.Skeleton(joints, joints.map(() => new THREE.Matrix4())), mat = paint();
    for (const { receive, parts } of sets) {
      const n = parts.reduce((k, [g]) => k + g.attributes.position.count, 0), G = new THREE.BufferGeometry(), A = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Float32Array(n * 3), kind: new Float32Array(n) }, I = new Uint16Array(n * 4), W = new Float32Array(n * 4); let o = 0;
      for (const [g, j] of parts) { const k = g.attributes.position.count; for (const a in A) A[a].set(g.attributes[a].array, o * g.attributes[a].itemSize); for (let i = o; i < o + k; i++) { I[i * 4] = j; W[i * 4] = 1; } o += k; g.dispose(); }
      for (const a in A) G.setAttribute(a, new THREE.BufferAttribute(A[a], a === 'kind' ? 1 : 3)); G.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4));
      const m = new THREE.SkinnedMesh(G, mat); m.bind(skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 400); m.castShadow = true; m.receiveShadow = receive; scene.add(m);
    }
  }
  /** after school: the groups going home appear, and people talk about other things */
  evening(on) { if (on === this.dusk) return; this.dusk = on; this.talking = null; for (const n of this.home) { n.s.root.visible = on; n.s.root.scale.setScalar(on ? 1 : 1e-4); } }
  /** report something audible once, when `now` turns true */
  cue(id, now, kind, p) { if (now && !this.was[id]) this.emit?.(kind, p.x, p.z); this.was[id] = now; }
  /** keep the player from walking through anyone */
  push(p) {
    if (p.y > 1.4) return;
    for (const n of this.list) { if (!n.s.root.visible) continue; const q = n.s.root.position, dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d < .56) { const k = d > 1e-3 ? .56 / d : 0; p.x = q.x + (k ? dx * k : .56); p.z = q.z + dz * k; } }
  }
  /** turn to look at someone close by, and say hello now and then */
  notice(n, dt, px, pz, pd, chat) {
    const a = wrap(Math.atan2(px, pz) - n.s.root.rotation.y); n.s.gazeTo = pd < 4.2 && Math.abs(a) < 2.1 ? Math.max(-1.15, Math.min(1.15, a)) : 0; n.mute -= dt;
    if (!chat || pd > 2.4 || Math.abs(a) > 1.9 || n.mute > 0 || this.quiet > 0) return;
    const L = (this.dusk && EVENING[n.talk]) || LINES[n.talk]; n.line = L[n.say++ % L.length]; n.mute = 22; this.quiet = 4.5; this.talking = n; this.left = 2.6; this.speak?.(n); if (!n.sit && !n.busy && n.talk !== 'run') n.s.wave = 1.7;
  }
  /** hold, arc into the rim 3.25 m north of the shooter, drop and bounce back */
  shot(B, shooter, x, z) {
    const k = (shooter.s.t % 3.2) / 3.2, hx = x + .05, hz = z - 3.25;
    if (k < .3) B.set(x, 1.1 + k * 3.4, z); else if (k < .62) { const q = (k - .3) / .32; B.set(x + .05 * q, 2.1 + .95 * q + 4.8 * q * (1 - q), z + (hz - z) * q); }
    else { const q = (k - .62) / .38; B.set(hx, Math.max(.13, 3.05 - q * q * 9 + (q > .57 ? Math.sin((q - .57) / .43 * Math.PI) * 1.1 + (q * q * 9 - 2.92) : 0)), hz + q * 3.2); }
  }
  /** ball position along the passing round; the kicker swings a leg as it leaves, everyone watches it */
  rally(dt, t) {
    const k = t % RALLY.T, s = RALLY.L.find(q => k < q.t2) || RALLY.L[0], u = Math.max(0, (k - s.t1) / (s.t2 - s.t1)), e = s.h < .2 ? 1 - (1 - u) * (1 - u) * .35 - (1 - u) * .65 : u, B = this.fb.position;
    B.set(s.p[0] + (s.q[0] - s.p[0]) * e, .13 + 4 * s.h * u * (1 - u), s.p[1] + (s.q[1] - s.p[1]) * e); this.fb.rotation.x = -t * 9 * (u > 0);
    this.team.forEach((n, i) => { const r = n.s.root, a = wrap(Math.atan2(B.x - r.position.x, B.z - r.position.z) - r.rotation.y); r.rotation.y += a * Math.min(1, dt * 7); const d = i === s.who ? k - s.t1 : 9, q = d > -.28 && d < .3 ? (d < 0 ? .75 * (1 + d / .28) : -1.05 * (1 - d / .3)) : 0, g = n.s.legs[1]; g.u.rotation.x += q; g.l.rotation.x += Math.max(0, q) * 1.1; });
  }
  update(dt, t, player, chat = false) {
    this.quiet -= dt; if (this.talking) { const q = this.talking.s.root.position; if ((this.left -= dt) < 0 || Math.hypot(player.x - q.x, player.z - q.z) > 7) this.talking = null; }
    for (const n of this.list) {
      const r = n.s.root; if (!r.visible) continue; const px = player.x - r.position.x, pz = player.z - r.position.z, pd = Math.hypot(px, pz); this.notice(n, dt, px, pz, pd, chat);
      if (n.sit) { n.s.update(dt, 0); r.position.y = -.36; for (const { u, l } of n.s.legs) { u.rotation.x = -1.5; l.rotation.x = 1.5; } for (const { u, f } of n.s.arms) { u.rotation.x = -.6; f.rotation.x = -1; } n.s.head.rotation.x = Math.abs(n.s.gaze) > .05 || n.s.gazeTo ? 0 : .3; continue; }
      if (!n.path) { n.s.update(dt, 0); continue; }
      const T = n.path[n.i]; let dx = T[0] - r.position.x, dz = T[1] - r.position.z; const d = Math.hypot(dx, dz) || 1e-4; dx /= d; dz /= d;
      // someone in the way: walkers stop for a moment, then step around; runners go round at once
      const ahead = pd < 1.6 && px * dx + pz * dz > 0; n.hold = ahead ? n.hold + dt : pd > 2.2 ? 0 : n.hold; const wait = ahead && n.talk !== 'run' && n.hold < 2.6;
      if (d < .35 || (ahead && !wait && d < 1.4)) { if (n.closed) n.i = (n.i + 1) % n.path.length; else if (n.once) { if (++n.i >= n.path.length) { r.position.set(n.path[0][0], 0, n.path[0][1]); n.i = 1; } } else { if (n.i + n.dir >= n.path.length || n.i + n.dir < 0) n.dir *= -1; n.i += n.dir; } }
      else if (!wait) {
        if (ahead) { const side = -dz * px + dx * pz > 0 ? -1 : 1, k = Math.min(1, (1.6 - pd) / .6) * 1.7 * side, ax = dx - dz * k, az = dz + dx * k, l = Math.hypot(ax, az); dx = ax / l; dz = az / l; }
        const o = n.mate?.s.root.position, v = o && Math.hypot(o.x - r.position.x, o.z - r.position.z) < .62 ? n.v * .4 : n.v; // give a friend room where the two lanes cross
        r.position.x += dx * v * dt; r.position.z += dz * v * dt; if (ahead) this.ph.resolve(r.position, .25, 0);
      }
      const a = wrap(Math.atan2(wait ? px : dx, wait ? pz : dz) - r.rotation.y); r.rotation.y += a * Math.min(1, dt * 5); n.s.update(dt, wait ? 0 : n.v);
    }
    this.shot(this.bb.position, this.shooter, -58.45, -14.55); this.rally(dt, t); const h = (this.shooter.s.t % 3.2) / 3.2, B = this.bb.position; this.cue('net', h > .62 && h < .8, 'net', B); this.cue('drop', h > .83, 'bounce', B); this.cue('catch', h > .02 && h < .1, 'bounce', B);
    const g = t % RALLY.T; RALLY.L.forEach((q, i) => this.cue('kick' + i, g > q.t1 && g < q.t2, 'kick', this.fb.position));
    const q = (t * .8) % 1, s = q < .5 ? q * 2 : 2 - q * 2; this.pb.position.set(40.4 + s * 2.6, .86 + Math.abs(Math.sin(s * Math.PI * 1.5 + .6)) * .3, -20.6 + Math.sin(t * .9) * .3); this.cue('hit1', q < .1, 'pp', this.pb.position); this.cue('hit2', q > .5 && q < .6, 'pp', this.pb.position); this.cue('table', Math.sin(s * Math.PI * 1.5 + .6) < 0, 'pp', this.pb.position);
    const p = this.birdG.attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(this.birdBase[i * 3]) > .5) p.array[i * 3 + 1] = Math.sin(t * 7) * .42; p.needsUpdate = true; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(); for (let i = 0; i < 14; i++) { const a = t * .11 + (i % 7) * .07 + (i > 6 ? 2.6 : 0), R = 70 + (i % 3) * 5 + (i > 6 ? 34 : 0); Q.setFromAxisAngle(V(0, 1, 0), -a); M.compose(V(-10 + Math.cos(a) * R, 38 + (i * 13 % 7), Math.sin(a) * R), Q, V(.7, .7, .7)); this.birds.setMatrixAt(i, M); } this.birds.instanceMatrix.needsUpdate = true;
  }
}
