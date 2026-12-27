import * as THREE from 'three';
import { rng } from './geo.js';
/** One wide hand-stacked cumulus panorama; the sky shader roughens the edges into brush strokes. */
export function cloudTexture() {
  const W = 4096, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), r = rng(12);
  const bank = (cx, base, w, h) => {
    const puffs = []; const n = Math.round(w / 26); for (let i = 0; i < n; i++) { const u = r() * 2 - 1, e = Math.pow(1 - Math.abs(u), .75) * (.55 + r() * .6), v = r() * e; puffs.push([cx + u * w / 2, base - v * h, 16 + (1 - Math.abs(u)) * h * .23 * (.55 + r() * .7)]); }
    for (let lay = 0; lay < 3; lay++) for (const ox of [-W, 0, W]) for (const [x, y, q] of puffs) { const s = [1.1, 1, .66][lay], dx = [0, q * .06, q * .2][lay], dy = [q * .16, -q * .06, -q * .26][lay]; if (x + ox < -400 || x + ox > W + 400) continue; g.fillStyle = ['#e6bfa0', '#ffdfb2', '#fff0d3'][lay]; g.beginPath(); g.arc(x + ox + dx, y + dy, q * s, 0, 7); g.fill(); }
    for (const ox of [-W, 0, W]) { const f = g.createLinearGradient(0, base - h * .16, 0, base + h * .22); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,1)'); g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = f; g.fillRect(cx + ox - w * .75, base - h * .16, w * 1.5, h * .7); g.restore(); }
  };
  for (let i = 0; i < 12; i++) bank((i + r() * .8) * W / 12, H - 210 - r() * 160, 300 + r() * 330, 110 + r() * 150); for (let i = 0; i < 7; i++) bank((i + r() * .7) * W / 7, H - 90 - r() * 70, 480 + r() * 420, 120 + r() * 120);
  for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(255,240,215,.5)'; const x = r() * W, y = 180 + r() * 380, w = 60 + r() * 190, h = 5 + r() * 9; for (const ox of [-W, 0, W]) { g.beginPath(); g.ellipse(x + ox, y, w, h, -.05, 0, 7); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping; t.premultiplyAlpha = true; return t;
}
