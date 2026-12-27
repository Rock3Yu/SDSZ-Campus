/**
 * Everything you hear is synthesised, and kept sparse: under a faint breeze only one thing speaks at a time.
 *  - one background per place (cicadas, crickets or the street), whichever is strongest where you stand;
 *  - a classmate's voice, only when they talk to you, i.e. when their speech bubble opens next to you;
 *  - the ball games, only from close by; a bird now and then when nothing else is going on;
 *  - the school bell.
 * A voice or the bell pushes everything else down until it has finished.
 */
const LOUD = 1.3;
const near = (d, r) => 1 / (1 + (d / r) * (d / r));
const VOWELS = [[850, 1500, 2900], [560, 2100, 3000], [480, 1000, 2800], [380, 2500, 3300], [700, 1250, 2800]];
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
/** one short spoken line: no words, just the rhythm and pitch of speech, a syllable per character */
function speech(sr, n, pitch) {
  const R = Math.random, d = new Float32Array(Math.ceil(sr * (n * .19 + .25))); let t = .01;
  for (let i = 0; i < n; i++) { const l = .1 + R() * .06, f = pitch * (1.1 - .2 * i / n) * (.93 + R() * .16); syllable(d, sr, t, l, f, f * (.88 + R() * .2), Math.floor(R() * 5), .7 + R() * .3); t += l + .015 + R() * .02; }
  return [level(d, .8), t];
}
const level = (d, peak) => { let m = 1e-6; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] *= peak / m; return d; };
export class Sound {
  constructor() { this.on = true; this.me = { x: 0, z: 0, yaw: 0 }; this.beds = {}; this.t = 0; this.next = { bird: 5, bell: 28 }; this.dusk = 0; this.bed = ''; this.solo = 0; this.play = 0; }
  start(ctx) {
    if (this.ctx) return; const C = this.ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(), M = this.master = C.createGain(), lim = C.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; M.gain.value = 0; M.connect(lim).connect(C.destination); M.gain.linearRampToValueAtTime(this.on ? LOUD : 0, C.currentTime + 2);
    const n = this.noise = C.createBuffer(1, C.sampleRate * 3, C.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // a cheap courtyard echo for the bell
    const echo = this.echo = C.createGain(), dl = C.createDelay(1), fb = C.createGain(), lp = C.createBiquadFilter(); dl.delayTime.value = .23; fb.gain.value = .34; lp.type = 'lowpass'; lp.frequency.value = 1900; echo.connect(M); echo.connect(dl); dl.connect(lp).connect(fb).connect(dl); fb.connect(M);
    const bed = (name, g = 0) => { const G = C.createGain(), p = C.createStereoPanner(); G.gain.value = g; G.connect(p).connect(M); this.beds[name] = { g: G.gain, p: p.pan }; return G; };
    const src = (f, q, type, g, out, buf = n, rate = 1) => { const s = C.createBufferSource(), F = C.createBiquadFilter(), G = C.createGain(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; F.type = type; F.frequency.value = f; F.Q.value = q; G.gain.value = g; s.connect(F).connect(G).connect(out); s.start(0, Math.random() * 2); return [F, G]; };
    const lfo = (hz, depth, param, type = 'sine') => { const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.value = hz; g.gain.value = depth; o.connect(g).connect(param); o.start(); };
    const wind = bed('wind', .5), [wf, wg] = src(380, .4, 'lowpass', .055, wind); lfo(.07, 160, wf.frequency); lfo(.11, .025, wg.gain);
    const cic = bed('cicada'); for (const [f, g, hz, slow] of [[4700, .020, 46, .05], [5600, .013, 61, .033], [3900, .010, 38, .021]]) { const [, G] = src(f, 26, 'bandpass', g, cic); lfo(hz, g * .8, G.gain); lfo(slow, g * .75, G.gain); }
    const cri = bed('cricket'); for (const [f, hz, slow] of [[4350, 27, 1.7], [4820, 31, 1.27]]) { const o = C.createOscillator(), a = C.createGain(), b = C.createGain(); o.frequency.value = f; a.gain.value = .5; b.gain.value = 0; lfo(hz, .5, a.gain); lfo(slow, .012, b.gain, 'square'); o.connect(a).connect(b).connect(cri); o.start(); }
    const street = bed('street'), [sf] = src(210, .5, 'lowpass', .2, street); lfo(.09, 70, sf.frequency); src(900, .6, 'bandpass', .012, street);
  }
  toggle() { this.on = !this.on; if (this.ctx) this.master.gain.linearRampToValueAtTime(this.on ? LOUD : 0, this.ctx.currentTime + .3); return this.on; }
  /** silence everything while the page is in the background */
  background(hidden) { if (this.ctx) (hidden ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }
  /** distance and left/right of a point, as heard by the player */
  hear(x, z) { const { me } = this, dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz); return { d, pan: d < .5 ? 0 : (-Math.cos(me.yaw) * dx + Math.sin(me.yaw) * dz) / d * Math.min(1, d / 6) * .8 }; }
  /** the breeze plus the one background that fits this spot, lower while something is happening close by */
  levels() {
    const { me, dusk } = this, trees = Math.max(...TREES.map(([x, z]) => near(Math.hypot(x - me.x, z - me.z), 16))), road = Math.max(near(Math.max(0, me.x + 146), 13), near(Math.max(0, 189 - me.x), 11));
    const want = { cicada: (.2 + .8 * trees) * (1 - dusk), cricket: (.2 + .7 * trees) * dusk, street: road * .8 }; let best = this.bed in want ? this.bed : 'cicada';
    for (const k in want) if (want[k] > want[best] * 1.25) best = k; this.bed = best; // a little sticky, so it does not flicker between two
    const duck = this.solo > 0 ? .15 : this.play > 0 ? .45 : 1, L = { wind: [.5 * duck, 0] }; for (const k in want) L[k] = [k === best ? want[k] * duck : 0, 0]; L.street[1] = me.x < 20 ? this.hear(-156, me.z).pan : this.hear(199, me.z).pan; return L;
  }
  /** call every frame with the player's position; returns 'bell' when the bell starts */
  update(dt, x, z, yaw, dusk) {
    Object.assign(this.me, { x, z, yaw }); this.dusk = dusk; if (!this.ctx) return ''; this.solo -= dt; this.play -= dt; const now = this.ctx.currentTime;
    if ((this.t -= dt) < 0) { this.t = .15; const L = this.levels(), fast = this.solo > 0 ? .08 : .6; for (const k in L) { this.beds[k].g.setTargetAtTime(L[k][0], now, fast); this.beds[k].p.setTargetAtTime(L[k][1], now, .15); } }
    const N = this.next; for (const k in N) N[k] -= dt;
    if (N.bird < 0) { N.bird = (6 + Math.random() * 8) * (1 + dusk); const b = BIRDS.find(q => Math.hypot(q[0] - x, q[1] - z) < 16); if (b && this.play <= 0) this.at('bird', b[0], b[1]); }
    if (N.bell < 0) { this.bell(); return 'bell'; } return '';
  }
  /** noise burst or tone with an exponential tail */
  hit(out, t, { f = 0, to = f, type = 'sine', noise = 0, filter = 'lowpass', q = .7, g = .3, len = .12 }) {
    const C = this.ctx, G = C.createGain(); G.gain.setValueAtTime(g, t); G.gain.exponentialRampToValueAtTime(.0008, t + len); G.connect(out);
    if (noise) { const s = C.createBufferSource(), F = C.createBiquadFilter(); s.buffer = this.noise; F.type = filter; F.frequency.value = noise; F.Q.value = q; s.connect(F).connect(G); s.start(t, Math.random() * 2, len + .02); }
    else { const o = C.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len); o.connect(G); o.start(t); o.stop(t + len + .02); }
  }
  /** a classmate says a line: `text` sets the length, `pitch` belongs to that person */
  say(x, z, text, pitch) {
    const C = this.ctx; if (!C || !this.on || C.state === 'suspended' || this.solo > 0) return; const n = Math.min(9, (text.match(/[\u4e00-\u9fff]/g) || []).length || 1), [d, len] = speech(22050, n, pitch), h = this.hear(x, z);
    const b = C.createBuffer(1, d.length, 22050), s = C.createBufferSource(), F = C.createBiquadFilter(), G = C.createGain(), p = C.createStereoPanner(); b.copyToChannel(d, 0); s.buffer = b; F.type = 'lowpass'; F.frequency.value = 2600; G.gain.value = .13 * near(h.d, 4); p.pan.value = h.pan * .6; s.connect(F).connect(G).connect(p).connect(this.master); s.start(C.currentTime + .12); this.solo = len + .35; this.t = 0;
  }
  /** play a one-shot somewhere in the world; nothing plays over a voice or the bell */
  at(kind, x, z) {
    const C = this.ctx; if (!C || !this.on || C.state === 'suspended' || this.solo > 0) return; const h = this.hear(x, z), far = kind === 'pp' ? 10 : 15; if (h.d > far) return; if (kind !== 'bird') this.play = 1.6;
    const t = C.currentTime + .005, G = C.createGain(), F = C.createBiquadFilter(), p = C.createStereoPanner(); F.type = 'lowpass'; F.frequency.value = 9000 * near(h.d, 30) + 700; p.pan.value = h.pan; G.gain.value = .6 * near(h.d, 5) * Math.min(1, (far - h.d) / 3); G.connect(F).connect(p).connect(this.master);
    if (kind === 'bounce') { this.hit(G, t, { f: 150, to: 74, g: .5, len: .15 }); this.hit(G, t, { noise: 900, g: .2, len: .05 }); }
    else if (kind === 'net') this.hit(G, t, { noise: 3600, filter: 'bandpass', g: .22, len: .22 });
    else if (kind === 'kick') { this.hit(G, t, { f: 190, to: 80, g: .45, len: .1 }); this.hit(G, t, { noise: 1300, g: .25, len: .05 }); }
    else if (kind === 'pp') { const f = 1000 + Math.random() * 500; this.hit(G, t, { f, to: f * .8, type: 'triangle', g: .26, len: .045 }); this.hit(G, t, { noise: 2600, filter: 'bandpass', g: .1, len: .02 }); }
    else if (kind === 'bird') { const n = 2 + Math.floor(Math.random() * 4), f = 2900 + Math.random() * 1500; for (let i = 0; i < n; i++) this.hit(G, t + i * (.11 + Math.random() * .05), { f: f * (1 + Math.random() * .2), to: f * (.75 + Math.random() * .6), g: .055, len: .07 }); }
  }
  /** two four-note phrases of the old clock chime many schools use */
  bell(wait = 360) {
    this.next.bell = wait; const C = this.ctx; if (!C || !this.on) return; const out = C.createGain(); out.gain.value = .4; out.connect(this.echo); this.solo = 6.4; this.t = 0;
    [659.3, 523.3, 587.3, 392, 0, 392, 587.3, 659.3, 523.3].forEach((f, i) => { if (!f) return; const t = C.currentTime + .05 + i * .62; for (const [k, g, len] of [[1, .2, 1.7], [2, .075, 1.1], [2.76, .04, .6], [5.4, .015, .25]]) this.hit(out, t, { f: f * k, g, len }); });
  }
  step(run) { if (this.ctx && this.on) this.hit(this.master, this.ctx.currentTime, { noise: 520 + Math.random() * 260, g: run ? .12 : .07, len: .1 }); }
  chime() { if (this.ctx && this.on) [659.3, 830.6, 987.8, 1318.5].forEach((f, i) => this.hit(this.master, this.ctx.currentTime + i * .085, { f, type: 'triangle', g: .09, len: .9 })); }
  shutter() { if (this.ctx && this.on) for (const [d, f] of [[0, 3200], [.07, 2300]]) this.hit(this.master, this.ctx.currentTime + d, { noise: f, filter: 'bandpass', g: .3, len: .035 }); }
}
