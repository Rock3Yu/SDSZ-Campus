const BRUSH = '"Ma Shan Zheng","STKaiti","KaiTi",serif', UI = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans SC",sans-serif', CREAM = '#fff4df', INK = '#2b3047', RED = '#c8372d';
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return [c, c.getContext('2d')]; };
export const today = (d = new Date()) => `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;

/** render one frame at w × h and copy it to a 2D canvas; the caller restores the on-screen size afterwards */
export function capture(renderer, scene, camera, w, h) {
  const max = renderer.capabilities.maxTextureSize, k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
  const aspect = camera.aspect; renderer.setPixelRatio(1); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.render(scene, camera);
  const [c, g] = sheet(w, h); g.drawImage(renderer.domElement, 0, 0); camera.aspect = aspect; camera.updateProjectionMatrix(); return c;
}

/** instant-film print: white border, the place in brush script, the date */
export function print(shot, place, when) {
  const s = Math.min(shot.width, shot.height) / 1000, m = 44 * s, foot = 150 * s, [c, g] = sheet(shot.width + m * 2, shot.height + m + foot); g.fillStyle = '#fffaf0'; g.fillRect(0, 0, c.width, c.height); g.drawImage(shot, m, m);
  const y = shot.height + m + foot * .5; g.textBaseline = 'middle'; g.fillStyle = INK; g.font = `${74 * s}px ${BRUSH}`; g.fillText(place, m + 6 * s, y); g.textAlign = 'right'; g.fillStyle = '#7a7478'; g.font = `${30 * s}px ${UI}`; g.fillText(`${when}　${today()}`, c.width - m - 4 * s, y + 2 * s); return c;
}

/** scale-to-fill */
function cover(g, img, x, y, w, h) { const k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k; g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h); }
/** break a message into lines that fit */
function lines(g, text, w, max) { const out = ['']; for (const ch of text) { if (ch === '\n' || g.measureText(out[out.length - 1] + ch).width > w) { if (out.length === max) break; out.push(ch === '\n' ? '' : ch); } else out[out.length - 1] += ch; } return out; }

/** the keepsake card for collecting every stamp: picture, message, one seal per place, postmark */
export function postcard(c, { picture, names, message, date, eve }) {
  const W = c.width = 1800, H = c.height = 1200, g = c.getContext('2d'), M = 60, pw = 1010; let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  g.fillStyle = CREAM; g.fillRect(0, 0, W, H); cover(g, picture, M, M, pw, H - M * 2);
  // title over the sky
  g.font = `150px ${BRUSH}`; g.textBaseline = 'top'; g.lineJoin = 'round'; g.strokeStyle = '#2b3c64'; g.lineWidth = 16; g.fillStyle = CREAM; for (const [t, y] of [['实验', M + 46], [eve ? '夏日傍晚' : '夏日午后', M + 196]]) { g.strokeText(t, M + 44, y); g.fillText(t, M + 44, y); }
  const x0 = M + pw + 56, x1 = W - M, w = x1 - x0; g.textAlign = 'left';
  // message on ruled lines
  g.font = `46px ${message ? '"Kaiti SC","STKaiti","KaiTi",' : ''}${BRUSH}`; const L = lines(g, message, w - 12, 4); g.textBaseline = 'alphabetic'; g.fillStyle = INK;
  for (let i = 0; i < 4; i++) { const y = 268 + i * 78; if (L[i]) g.fillText(L[i], x0 + 6, y - 14); g.fillStyle = '#d9c7a8'; g.fillRect(x0, y, w, 2.5); g.fillStyle = INK; }
  g.font = `30px ${UI}`; g.fillStyle = '#6d6468'; g.fillText('北京师范大学附属实验中学 · 本部校园', x0, 108); g.font = `26px ${UI}`; g.fillText(`${names.length} 个地方都走到了`, x0, 150);
  // seals, four across, each pressed a little crooked
  const n = 4, cell = w / n, top = 580, ch = 132; names.forEach((t, i) => { const x = x0 + cell * (i % n + .5), y = top + ch * (Math.floor(i / n) + .5), a = cell * .43, b = 52; g.save(); g.translate(x + r() * 6 - 3, y + r() * 6 - 3); g.rotate((r() - .5) * .16); g.globalAlpha = .82 + r() * .18; g.strokeStyle = g.fillStyle = RED; g.lineWidth = 5; g.beginPath(); g.roundRect(-a, -b, a * 2, b * 2, 7); g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; const two = t.length > 3 ? [t.slice(0, 2), t.slice(2)] : [t]; g.font = `${two.length > 1 ? 39 : 40}px ${BRUSH}`; two.forEach((q, k) => g.fillText(q, 0, two.length > 1 ? (k - .5) * 42 + 2 : 3)); g.restore(); });
  // postmark across the edge of the picture
  g.save(); g.translate(M + pw - 62, H - M - 118); g.rotate(-.2); g.strokeStyle = g.fillStyle = RED; g.lineWidth = 6; g.globalAlpha = .9; for (const q of [104, 84]) { g.beginPath(); g.arc(0, 0, q, 0, 7); g.fillStyle = CREAM; if (q === 104) g.fill(); g.stroke(); } g.fillStyle = RED; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `44px ${BRUSH}`; g.fillText('实验', 0, -34); g.font = `600 27px ${UI}`; g.fillText(date, 0, 8); g.font = `30px ${BRUSH}`; g.fillText('打卡完成', 0, 44); g.restore();
  return c;
}

/** hand the picture over: the share sheet on phones, a download elsewhere */
export async function save(canvas, name) {
  const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', .92)); if (!blob) return false; const file = new File([blob], name, { type: 'image/jpeg' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); return true;
}

/** poses for the camera; each gets both arms every frame after the walk cycle has set them */
export const POSES = [
  ['站好', null],
  ['挥手', (u, f, s, t) => { if (s > 0) { u.rotation.x = 0; u.rotation.z = 2.35; f.rotation.x = 0; f.rotation.z = .35 + Math.sin(t * 9) * .35; } }],
  ['叉腰', (u, f, s) => { u.rotation.x = .25; u.rotation.z = s * .95; f.rotation.x = 0; f.rotation.z = -s * 1.75; }],
  ['欢呼', (u, f, s, t) => { u.rotation.x = 0; u.rotation.z = s * (2.65 + Math.sin(t * 7) * .1); f.rotation.x = 0; f.rotation.z = s * .2; }],
];
