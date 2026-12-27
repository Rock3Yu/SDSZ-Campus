import * as THREE from 'three';
import { K, paint } from './materials.js';
import { Builder } from './geo.js';

let MAT; const mesh = (fn) => { MAT ||= paint(); const b = new Builder(); fn(b); const m = new THREE.Mesh(b.build(), MAT); m.castShadow = true; m.receiveShadow = true; return m; };
const noShadowOn = (m) => { m.receiveShadow = false; return m; };
const joint = (p, x, y, z, m) => { const g = new THREE.Group(); g.position.set(x, y, z); if (m) g.add(m); p.add(g); return g; };
/** soft low-poly tapered limb hanging from the origin */
const limb = (b, len, r0, r1, col, y = 0) => { const g = new THREE.CylinderGeometry(r0, r1, len, 9, 1, false); b.geo(g, new THREE.Matrix4().makeTranslation(0, y - len / 2, 0), col); };
const ball = (b, x, y, z, rx, ry, rz, col, d = 2, smooth = false) => { const g = new THREE.SphereGeometry(1, 6 + d * 5, 4 + d * 4); g.scale(rx, ry, rz); b.geo(g, new THREE.Matrix4().makeTranslation(x, y, z), col, K.PLAIN, smooth); };

export const OUTFITS = {
  summer: { name: '夏季校服', top: '#f6f1e6', yoke: '#d23c33', band: '#2a3355', sleeve: '#d23c33', arm: null, bottom: '#2a3355', short: true },
  red: { name: '红色运动服', girl: true, // the player changes along with this one
    top: '#cf3a36', yoke: '#cf3a36', band: '#23283c', stripe: '#f4efe4', sleeve: '#cf3a36', arm: '#cf3a36', bottom: '#2b3047', short: false },
  navy: { name: '藏青运动服', top: '#2d3350', yoke: '#2d3350', band: '#c93a35', stripe: '#f4efe4', sleeve: '#2d3350', arm: '#2d3350', bottom: '#2d3350', short: false },
};

export class Student {
  constructor({ outfit = 'summer', hair = 'short', skin = '#eeb58e', hairCol = '#2b2322', bag = '#3f8f86', h = 1 } = {}) {
    this.root = new THREE.Group(); this.o = { hair, skin, hairCol, bag, h }; this.phase = Math.random() * 6; this.speed = 0; this.gaze = this.gazeTo = 0; this.wave = 0; this.dress(outfit);
  }
  dress(outfit) {
    this.outfit = outfit; const c = OUTFITS[outfit], { skin, hair, hairCol, bag, h } = this.o;
    this.root.traverse(o => o.geometry?.dispose()); this.root.clear(); const body = this.body = joint(this.root, 0, 0, 0); body.scale.setScalar(h);
    const hip = this.hip = joint(body, 0, .84, 0, mesh(b => { const g = new THREE.CylinderGeometry(.145, .17, .2, 10); g.scale(1, 1, .72); b.geo(g, null, c.bottom); }));
    const torso = this.torso = joint(hip, 0, .08, 0, mesh(b => {
      const slab = (y0, y1, r0, r1, col) => { const g = new THREE.CylinderGeometry(r1, r0, y1 - y0, 12); g.scale(1, 1, .66); b.geo(g, new THREE.Matrix4().makeTranslation(0, (y0 + y1) / 2, 0), col); };
      slab(-.06, .22, .168, .172, c.top); slab(.22, .26, .173, .177, c.band); if (c.stripe) { slab(.26, .285, .177, .18, c.stripe); slab(.285, .32, .18, .184, c.band); slab(.32, .43, .184, .178, c.yoke); } else slab(.26, .43, .177, .180, c.yoke); slab(.43, .49, .178, .07, c.yoke); slab(.48, .52, .07, .066, c.band === '#c93a35' ? '#2d3350' : c.band);
      if (bag) { const g = new THREE.BoxGeometry(.27, .36, .14, 2, 2, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > .15) p.setX(i, p.getX(i) * .8); b.geo(g, new THREE.Matrix4().makeTranslation(0, .25, -.19), bag); b.box(-.1, .11, -.285, .1, .24, -.26, '#e6c779', K.PLAIN, { noBottom: false }); for (const s of [-1, 1]) b.box(s * .1 - .02, .12, .108, s * .1 + .02, .44, .125, bag, K.PLAIN); }
    }));
    const head = this.head = joint(torso, 0, .52, 0, noShadowOn(mesh(b => {
      limb(b, .1, .05, .055, skin, .05); ball(b, 0, .17, .005, .125, .145, .128, skin, 2, true); for (const s of [-1, 1]) { ball(b, s * .125, .16, 0, .02, .032, .022, skin, 1); ball(b, s * .05, .168, .115, .0165, .026, .014, '#2a211f', 1, true); b.box(s * .05 - .024, .212, .108, s * .05 + .024, .22, .12, hairCol); ball(b, s * .078, .125, .097, .018, .011, .01, '#ee9a80', 1, true); } b.box(-.017, .098, .112, .017, .104, .121, '#b5604f');
      const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (z > .25 && y < .42) { z = .1; y = Math.max(y, .1); x *= .92; } if (y < -.35) y = -.35 + (y + .35) * .25; const l = 1 + .035 * Math.sin(x * 9 + z * 7); p.setXYZ(i, x * .143 * l, y * .148 * l + .205, z * .15 * l - .008); } g.computeVertexNormals(); b.geo(g, null, hairCol);
      if (hair === 'pony') { ball(b, 0, .24, -.16, .045, .045, .05, '#d23c33', 1); ball(b, 0, .14, -.2, .045, .13, .05, hairCol, 1); } if (hair === 'long') ball(b, 0, .1, -.075, .135, .17, .085, hairCol, 2); if (hair === 'girl') { // high ponytail, locks beside the face, lashes
        ball(b, 0, .3, -.135, .05, .05, .045, '#f4efe4', 1); ball(b, 0, .285, -.2, .058, .07, .07, hairCol, 2, true); ball(b, 0, .13, -.235, .056, .17, .052, hairCol, 2, true); ball(b, 0, -.03, -.225, .034, .07, .032, hairCol, 1, true);
        for (const s of [-1, 1]) { ball(b, s * .117, .15, .05, .017, .088, .028, hairCol, 2, true); b.box(s * .06 - .02, .188, .112, s * .06 + .02, .196, .128, '#2a211f', K.PLAIN, { noBottom: false }); }
      }
      if (hair === 'bun') ball(b, 0, .33, -.09, .062, .06, .062, hairCol, 1);
    })));
    this.arms = [-1, 1].map(s => { const u = joint(torso, s * .2, .41, 0, mesh(b => { ball(b, 0, 0, 0, .062, .06, .062, c.sleeve, 1); limb(b, .17, .062, .068, c.sleeve); limb(b, .12, .04, .038, c.arm || skin, -.15); })); u.rotation.z = s * .1; const f = joint(u, 0, -.26, 0, mesh(b => { limb(b, .2, c.arm ? .052 : .039, c.arm ? .046 : .031, c.arm || skin); ball(b, 0, -.235, .005, .036, .05, .034, skin, 1); })); return { u, f, s }; });
    this.legs = [-1, 1].map(s => { const u = joint(hip, s * .085, -.05, 0, mesh(b => { limb(b, c.short ? .3 : .4, .092, c.short ? .1 : .068, c.bottom); if (c.short) limb(b, .12, .056, .052, skin, -.28); })); const l = joint(u, 0, -.39, 0, mesh(b => { limb(b, .36, c.short ? .052 : .068, c.short ? .037 : .06, c.short ? skin : c.bottom); if (c.short) limb(b, .09, .042, .042, '#f6f1e6', -.27); const g = new THREE.BoxGeometry(.095, .085, .23, 2, 1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > .06 && p.getY(i) > 0) p.setY(i, .012); b.geo(g, new THREE.Matrix4().makeTranslation(0, -.357, .035), '#f4f1ea'); b.box(-.05, -.402, -.082, .05, -.382, .152, '#d23c33'); })); return { u, l, s }; });
  }
  update(dt, speed, air = false) {
    this.speed += (speed - this.speed) * Math.min(1, dt * 10); const v = this.speed, w = Math.min(1, v / 1.4), run = Math.min(1, Math.max(0, (v - 2.6) / 3)); this.phase += dt * (v > .1 ? 3.4 + v * 1.55 : 0); this.t = (this.t || Math.random() * 9) + dt; const p = this.phase, S = Math.sin(p), amp = (.5 + run * .42) * w;
    for (const { u, l, s } of this.legs) { const q = p + (s > 0 ? 0 : Math.PI); u.rotation.x = air ? (s > 0 ? -.75 : .25) : -Math.sin(q) * amp; l.rotation.x = air ? .85 : Math.max(0, Math.cos(q)) * (.75 + run * .8) * w + .04; }
    for (const { u, f, s } of this.arms) { const q = p + (s > 0 ? Math.PI : 0); u.rotation.x = air ? -.5 : -Math.sin(q) * amp * .85; u.rotation.z = s * ((air ? .7 : .09) + run * .07 + Math.sin(this.t * 1.6) * .012); f.rotation.x = -.12 - run * 1.25 - Math.max(0, Math.sin(q)) * .25 * w; if (this.pose) this.pose(u, f, s, this.t); }
    this.hip.position.y = .84 + Math.abs(Math.cos(p)) * .035 * w - .02 * w + (1 - w) * Math.sin(this.t * 1.6) * .004; this.hip.rotation.y = S * .09 * w; this.torso.rotation.y = -S * .17 * w; this.torso.rotation.x = .03 * w + run * .17; this.head.rotation.x = -run * .13 + (1 - w) * Math.sin(this.t * .7) * .03; this.head.rotation.y = S * .06 * w + (1 - w) * Math.sin(this.t * .43) * .18;
    this.gaze += (this.gazeTo - this.gaze) * Math.min(1, dt * 6); this.head.rotation.y += this.gaze;
    if (this.wave > 0) { this.wave -= dt; const k = Math.min(1, this.wave * 4, (1.7 - this.wave) * 5), { u, f } = this.arms[1]; u.rotation.x *= 1 - k; u.rotation.z += (2.35 - u.rotation.z) * k; f.rotation.x *= 1 - k; f.rotation.z = (.35 + Math.sin(this.t * 11) * .4) * k; } else this.arms[1].f.rotation.z = 0;
  }
}
