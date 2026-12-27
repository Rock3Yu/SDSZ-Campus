/**
 * Everything you hear is synthesised. Three layers:
 *  - beds that never stop (breeze, cicadas, crickets, street, children's voices), whose levels follow where you stand;
 *  - one-shots placed in the world (ball, paddle, kick, bird, shout), panned and faded by distance;
 *  - the school bell.
 */
const LOUD = 1.9;
const near = (d, r) => 1 / (1 + (d / r) * (d / r));
const VOWELS = [[850, 1500, 2900], [560, 2100, 3000], [480, 1000, 2800], [380, 2500, 3300], [700, 1250, 2800]];
/** where groups of students are, how loud, how far they carry */
const GROUPS = [{ x: -58, z: -6, v: 1, r: 24 }, { x: 167, z: -8, v: 1, r: 20 }, { x: 40, z: -20, v: .4, r: 12 }, { x: 98, z: 0, v: .5, r: 16 }];
const TREES = [[34, 0], [24, -16], [30, 18], [-130, -14], [-126, 16], [140, 10], [168, 26]];
const BIRDS = [[24, -10, 6], [44, 10, 6], [36, -14, 7], [18, 12, 6], [-132, -12, 7], [140, 12, 6], [167, 27, 6]];

/** adds one sung syllable to `out`: a buzzy source through three resonators */
function syllable(out, sr, t0, dur, f0, f1, vowel, gain) {
  const n = Math.floor(dur * sr), o = Math.floor(t0 * sr), res = VOWELS[vowel].map((f, i) => { const r = Math.exp(-Math.PI * (90 + i * 60) / sr); return { a: 2 * r * Math.cos(2 * Math.PI * f / sr), b: -r * r, g: (1 - r) * [1, .7, .35][i], y1: 0, y2: 0 }; }); let ph = Math.random();
  for (let i = 0; i < n; i++) {
    const u = i / n; ph += (f0 + (f1 - f0) * u) * (1 + .012 * Math.sin(i / sr * 36)) / sr; ph -= Math.floor(ph); const x = (ph < .12 ? 1 - ph / .12 : 0) - .06 + (Math.random() - .5) * .05; let s = 0;
    for (const q of res) { const y = q.g * x + q.a * q.y1 + q.b * q.y2; q.y2 = q.y1; q.y1 = y; s += y; }
    out[(o + i) % out.length] += s * gain * Math.min(1, u * 9) * Math.min(1, (1 - u) * 4);
  }
}
const level = (d, peak) => { let m = 1e-6; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] *= peak / m; return d; };
/** plain sample arrays, made while the page loads so that pressing start does not stutter */
export function voices(sr = 22050) {
  const R = Math.random, talk = new Float32Array(sr * 11);
  for (let v = 0; v < 13; v++) { const base = 215 + R() * 130; let t = R() * 3; while (t < 10.5) { const k = 2 + Math.floor(R() * 6); for (let i = 0; i < k; i++) { const d = .09 + R() * .13; syllable(talk, sr, t, d, base * (.9 + R() * .35), base * (.85 + R() * .3), Math.floor(R() * 5), .4 + R() * .6); t += d + .02 + R() * .04; } t += .5 + R() * 2.4; } }
  const shouts = [[[.32, 330, 470, 1]], [[.2, 420, 400, 0], [.34, 430, 300, 2]], [[.18, 360, 390, 3], [.3, 440, 350, 0]], [[.5, 390, 520, 0]]].map(p => { const d = new Float32Array(Math.floor(sr * .8)); let t = .01; for (const [l, a, b, w] of p) { syllable(d, sr, t, l, a, b, w, 1); t += l + .03; } return level(d, .8); });
  return { sr, talk: level(talk, .8), shouts };
}

export class Sound {
  constructor() { this.on = true; this.me = { x: 0, z: 0, yaw: 0 }; this.beds = {}; this.t = 0; this.next = { bird: 2, shout: 4, bell: 28 }; this.excited = 0; this.dusk = 0; }
  prepare() { this.v ||= voices(); }
  start(ctx) {
    if (this.ctx) return; this.prepare(); const C = this.ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(), M = this.master = C.createGain(), lim = C.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; M.gain.value = 0; M.connect(lim).connect(C.destination); M.gain.linearRampToValueAtTime(this.on ? LOUD : 0, C.currentTime + 2);
    const n = this.noise = C.createBuffer(1, C.sampleRate * 3, C.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // a cheap courtyard echo for the bell and distant voices
    const echo = this.echo = C.createGain(), dl = C.createDelay(1), fb = C.createGain(), lp = C.createBiquadFilter(); dl.delayTime.value = .23; fb.gain.value = .34; lp.type = 'lowpass'; lp.frequency.value = 1900; echo.connect(M); echo.connect(dl); dl.connect(lp).connect(fb).connect(dl); fb.connect(M);
    const bed = (name, g = 0) => { const G = C.createGain(), p = C.createStereoPanner(); G.gain.value = g; G.connect(p).connect(M); this.beds[name] = { g: G.gain, p: p.pan }; return G; };
    const src = (f, q, type, g, out, buf = n, rate = 1) => { const s = C.createBufferSource(), F = C.createBiquadFilter(), G = C.createGain(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; F.type = type; F.frequency.value = f; F.Q.value = q; G.gain.value = g; s.connect(F).connect(G).connect(out); s.start(0, Math.random() * 2); return [F, G]; };
    const lfo = (hz, depth, param, type = 'sine') => { const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.value = hz; g.gain.value = depth; o.connect(g).connect(param); o.start(); };
    const wind = bed('wind', 1), [wf, wg] = src(380, .4, 'lowpass', .055, wind); lfo(.07, 160, wf.frequency); lfo(.11, .025, wg.gain);
    const cic = bed('cicada'); for (const [f, g, hz, slow] of [[4700, .020, 46, .05], [5600, .013, 61, .033], [3900, .010, 38, .021]]) { const [, G] = src(f, 26, 'bandpass', g, cic); lfo(hz, g * .8, G.gain); lfo(slow, g * .75, G.gain); }
    const cri = bed('cricket'); for (const [f, hz, slow] of [[4350, 27, 1.7], [4820, 31, 1.27]]) { const o = C.createOscillator(), a = C.createGain(), b = C.createGain(); o.frequency.value = f; a.gain.value = .5; b.gain.value = 0; lfo(hz, .5, a.gain); lfo(slow, .012, b.gain, 'square'); o.connect(a).connect(b).connect(cri); o.start(); }
    const street = bed('street'), [sf] = src(210, .5, 'lowpass', .2, street); lfo(.09, 70, sf.frequency); src(900, .6, 'bandpass', .012, street);
    const buf = (a) => { const b = C.createBuffer(1, a.length, this.v.sr); b.copyToChannel(a, 0); return b; }; this.shouts = this.v.shouts.map(buf); const talk = buf(this.v.talk);
    GROUPS.forEach((q, i) => src(1500, .3, 'lowpass', .24, bed('group' + i), talk, .94 + i * .045));
  }
  toggle() { this.on = !this.on; if (this.ctx) this.master.gain.linearRampToValueAtTime(this.on ? LOUD : 0, this.ctx.currentTime + .3); return this.on; }
  /** silence everything while the page is in the background */
  background(hidden) { if (this.ctx) (hidden ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }
  /** distance and left/right of a point, as heard by the player */
  hear(x, z) { const { me } = this, dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz); return { d, pan: d < .5 ? 0 : (-Math.cos(me.yaw) * dx + Math.sin(me.yaw) * dz) / d * Math.min(1, d / 6) * .8 }; }
  /** how loud each bed should be at the player's position */
  levels() {
    const { me, dusk } = this, L = {}, trees = Math.max(...TREES.map(([x, z]) => near(Math.hypot(x - me.x, z - me.z), 16))), road = Math.max(near(Math.max(0, me.x + 146), 13), near(Math.max(0, 189 - me.x), 11));
    L.wind = [1, 0]; L.cicada = [(.35 + 1.15 * trees) * (1 - .72 * dusk), 0]; L.cricket = [dusk * (.35 + .9 * trees), 0]; L.street = [road * (1 + .35 * dusk), me.x < 20 ? this.hear(-156, me.z).pan : this.hear(199, me.z).pan];
    GROUPS.forEach((q, i) => { const h = this.hear(q.x, q.z); L['group' + i] = [q.v * near(h.d, q.r) * (1 + .8 * Math.min(1, this.excited / 12)) * (1 - .35 * dusk), h.pan]; }); return L;
  }
  /** call every frame with the player's position; returns 'bell' when the bell starts */
  update(dt, x, z, yaw, dusk) {
    Object.assign(this.me, { x, z, yaw }); this.dusk = dusk; if (!this.ctx) return ''; this.excited = Math.max(0, this.excited - dt); const now = this.ctx.currentTime;
    if ((this.t -= dt) < 0) { this.t = .2; const L = this.levels(); for (const k in L) { this.beds[k].g.setTargetAtTime(L[k][0], now, .5); this.beds[k].p.setTargetAtTime(L[k][1], now, .15); } }
    const N = this.next; for (const k in N) N[k] -= dt;
    if (N.bird < 0) { N.bird = (1.6 + Math.random() * 4) * (1 + dusk); const b = BIRDS[Math.floor(Math.random() * BIRDS.length)]; this.at('bird', b[0], b[1]); }
    if (N.shout < 0) { N.shout = this.excited > 0 ? 1.2 + Math.random() * 2 : 4 + Math.random() * 6; const q = GROUPS[Math.random() < .5 ? 0 : 1]; this.at('shout', q.x + Math.random() * 16 - 8, q.z + Math.random() * 12 - 6); }
    if (N.bell < 0) { this.bell(); return 'bell'; } return '';
  }
  /** noise burst or tone with an exponential tail */
  hit(out, t, { f = 0, to = f, type = 'sine', noise = 0, filter = 'lowpass', q = .7, g = .3, len = .12 }) {
    const C = this.ctx, G = C.createGain(); G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(.0008, t + len); G.connect(out);
    if (noise) { const s = C.createBufferSource(), F = C.createBiquadFilter(); s.buffer = this.noise; F.type = filter; F.frequency.value = noise; F.Q.value = q; s.connect(F).connect(G); s.start(t, Math.random() * 2, len + .02); }
    else { const o = C.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); o.connect(G); o.start(t); o.stop(t + len + .02); }
  }
  /** play a one-shot somewhere in the world */
  at(kind, x, z) {
    const C = this.ctx; if (!C || !this.on || C.state === 'suspended') return; const h = this.hear(x, z), far = { bird: 34, shout: 90, pp: 26 }[kind] || 48; if (h.d > far) return;
    const t = C.currentTime + .005, G = C.createGain(), F = C.createBiquadFilter(), p = C.createStereoPanner(); F.type = 'lowpass'; F.frequency.value = 9000 * near(h.d, 30) + 700; p.pan.value = h.pan; G.gain.value = near(h.d, kind === 'shout' ? 22 : 9); G.connect(F).connect(p).connect(kind === 'shout' ? this.echo : this.master);
    if (kind === 'bounce') { this.hit(G, t, { f: 150, to: 74, g: .5, len: .15 }); this.hit(G, t, { noise: 900, g: .2, len: .05 }); }
    else if (kind === 'net') this.hit(G, t, { noise: 3600, filter: 'bandpass', g: .22, len: .22 });
    else if (kind === 'kick') { this.hit(G, t, { f: 190, to: 80, g: .45, len: .1 }); this.hit(G, t, { noise: 1300, g: .25, len: .05 }); }
    else if (kind === 'pp') { const f = 1000 + Math.random() * 500; this.hit(G, t, { f, to: f * .8, type: 'triangle', g: .26, len: .045 }); this.hit(G, t, { noise: 2600, filter: 'bandpass', g: .1, len: .02 }); }
    else if (kind === 'bird') { const n = 2 + Math.floor(Math.random() * 4), f = 2900 + Math.random() * 1500; for (let i = 0; i < n; i++) this.hit(G, t + i * (.11 + Math.random() * .05), { f: f * (1 + Math.random() * .2), to: f * (.75 + Math.random() * .6), g: .055, len: .07 }); }
    else if (kind === 'shout') { const s = C.createBufferSource(); s.buffer = this.shouts[Math.floor(Math.random() * this.shouts.length)]; s.playbackRate.value = .9 + Math.random() * .3; const g = C.createGain(); g.gain.value = .22; s.connect(g).connect(G); s.start(t); }
  }
  /** two four-note phrases of the old clock chime many schools use; afterwards the playground is livelier for a while */
  bell(wait = 230) {
    this.next.bell = wait; this.excited = 40; const C = this.ctx; if (!C || !this.on) return; const out = C.createGain(); out.gain.value = .5; out.connect(this.echo);
    [659.3, 523.3, 587.3, 392, 0, 392, 587.3, 659.3, 523.3].forEach((f, i) => { if (!f) return; const t = C.currentTime + .05 + i * .62; for (const [k, g, len] of [[1, .2, 1.7], [2, .075, 1.1], [2.76, .04, .6], [5.4, .015, .25]]) this.hit(out, t, { f: f * k, g, len }); });
  }
  step(run) { if (this.ctx && this.on) this.hit(this.master, this.ctx.currentTime, { noise: 520 + Math.random() * 260, g: run ? .2 : .12, len: .11 }); }
  chime() { if (this.ctx && this.on) [659.3, 830.6, 987.8, 1318.5].forEach((f, i) => this.hit(this.master, this.ctx.currentTime + i * .085, { f, type: 'triangle', g: .09, len: .9 })); }
  shutter() { if (this.ctx && this.on) for (const [d, f] of [[0, 3200], [.07, 2300]]) this.hit(this.master, this.ctx.currentTime + d, { noise: f, filter: 'bandpass', g: .3, len: .035 }); }
}
