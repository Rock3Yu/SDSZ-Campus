import { K } from './materials.js';

export const stadium = (cx, cz, half, r, horizontal = true, n = 18) => {
  const p = [];
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI; p.push([half + Math.cos(a) * r, Math.sin(a) * r]); }
  for (let i = 0; i <= n; i++) { const a = Math.PI / 2 + i / n * Math.PI; p.push([-half + Math.cos(a) * r, Math.sin(a) * r]); }
  return p.map(([x, z]) => horizontal ? [cx + x, cz + z] : [cx + z, cz - x]);
};
const arc = (cx, cz, r, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cz + Math.sin(a) * r]; });
export const TRACK = { cx: -58.25, cz: -5.5, half: 25.75, r: 20 };

export function court(b, cx, cz, w, l, y, { fill, key, line = '#f3ede0' }) {
  const L = (p, closed) => b.strip(p, .09, y + .02, line, K.PLAIN, closed);
  b.rect(cx - w / 2, cz - l / 2, cx + w / 2, cz + l / 2, y, fill, K.TRACK);
  L([[cx - w / 2, cz - l / 2], [cx + w / 2, cz - l / 2], [cx + w / 2, cz + l / 2], [cx - w / 2, cz + l / 2]], true);
  L([[cx - w / 2, cz], [cx + w / 2, cz]]);
  b.prism(arc(cx, cz, 1.8, 0, Math.PI * 2, 24).slice(0, -1), y + .008, y + .008, key, K.TRACK); L(arc(cx, cz, 1.8, 0, Math.PI * 2));
  for (const s of [-1, 1]) {
    const e = cz + s * l / 2; b.rect(cx - 2.45, Math.min(e, e - s * 5.8), cx + 2.45, Math.max(e, e - s * 5.8), y + .008, key, K.TRACK);
    L([[cx - 2.45, e], [cx - 2.45, e - s * 5.8], [cx + 2.45, e - s * 5.8], [cx + 2.45, e]]);
    L(arc(cx, e - s * 5.8, 1.8, s > 0 ? Math.PI : 0, s > 0 ? Math.PI * 2 : Math.PI, 14));
    const r = Math.min(6.7, w / 2 - .5); L([[cx - r, e], ...arc(cx, e - s * 1.6, r, s > 0 ? Math.PI : Math.PI, s > 0 ? Math.PI * 2 : 0, 26), [cx + r, e]]);
  }
}

export const CAMPUS_POLY = [[-147.4, -50], [-141, -53.6], [52, -53.4], [60, -49.6], [74.7, -46], [107, -38.4], [125, -36.6], [124.9, 4.6], [143.6, 4.6], [143.6, 6], [158.5, 6], [158.5, -37], [187.4, -37], [187.4, 67], [158, 66], [70, 60.4], [0, 55.4], [-147.4, 53.6]];

export function buildGround(b) {
  const PAVE = '#c4bfb5', WALK = '#cfc4b0', ROAD = '#8d9298', LINE = '#f6efe0';
  b.rect(-900, -900, 900, 900, -1.2, '#b9bba9', K.PLAIN);
  b.rect(-330, -300, 330, 300, -.08, WALK, K.PAVING);
  // ── streets (centre lines from OSM)
  const erl = [[-226, 201], [-202, 197], [-177, 192.5], [-162, 184], [-154.5, 176], [-153.6, 60], [-154.2, -12], [-155, -67], [-172, -96], [-196, -213], [-240, -300]];
  const dmc = [[-155, -68], [4.7, -66.5], [34, -64.5], [78.6, -50.5], [115, -46.5], [196, -44.5]];
  const pk = [[-153, 58.8], [8.6, 61.6], [70, 66], [188, 74], [200, 74.6]], hua = [[199, -300], [199, 300]];
  b.strip(hua, 19, -.05, ROAD, K.ASPHALT); b.strip(erl, 9.5, -.045, ROAD, K.ASPHALT); b.strip(dmc, 7.4, -.04, ROAD, K.ASPHALT); b.strip(pk, 5.8, -.035, ROAD, K.ASPHALT); b.strip([[8, 62], [8, 240]], 6, -.038, ROAD, K.ASPHALT); b.strip([[-155, -92], [-330, -96]], 9, -.038, ROAD, K.ASPHALT);
  const dash = (pts, len = 3, gap = 4, w = .18, y = -.015) => { for (let i = 0; i < pts.length - 1; i++) { const [a, c] = [pts[i], pts[i + 1]], L = Math.hypot(c[0] - a[0], c[1] - a[1]); for (let d = 1; d + len < L; d += len + gap) { const f = t => [a[0] + (c[0] - a[0]) * t / L, a[1] + (c[1] - a[1]) * t / L]; b.strip([f(d), f(d + len)], w, y, LINE); } } };
  dash(erl); dash(dmc.slice(0, 5)); dash([[196.2, -300], [196.2, 300]]); b.strip([[199, -300], [199, 300]], .16, -.02, '#e9b44c'); b.strip([[199.4, -300], [199.4, 300]], .16, -.02, '#e9b44c'); dash([[202.2, -300], [202.2, 300]]);
  const zebra = (x, z, w, l, alongX) => { for (let i = 0; i < Math.floor(w / .95); i++) alongX ? b.rect(x + i * .95, z, x + i * .95 + .5, z + l, -.012, LINE) : b.rect(x, z + i * .95, x + l, z + i * .95 + .5, -.012, LINE); };
  zebra(-158.6, -58, 9.2, 3.4, true); zebra(-150, -70, 7, 3, false); zebra(-158.6, 63, 9.2, 3.2, true); zebra(189.6, -40, 19, 3.6, true); zebra(189.6, 62, 19, 3.6, true);

  // ── campus paving
  b.prism(CAMPUS_POLY, 0, 0, PAVE, K.PAVING);
  // ── main playground
  const RED = '#c56a52', GREEN = '#5f9474', T = TRACK;
  b.rect(-126, -25.6, -11.2, 15.8, .012, GREEN, K.TRACK); b.rect(-126, -25.6, -14, -19.7, .02, RED, K.TRACK);
  b.prism(stadium(T.cx, T.cz, T.half, T.r), .024, .024, RED, K.TRACK); b.prism(stadium(T.cx, T.cz, T.half, 14.5), .034, .034, GREEN, K.TRACK);
  for (let i = 0; i <= 4; i++) b.strip(stadium(T.cx, T.cz, T.half, 14.6 + i * 1.3), .07, .046, '#f3e6d6', K.PLAIN, true);
  for (let i = 0; i <= 4; i++) b.strip([[-125.6, -25.2 + i * 1.3], [-46, -25.2 + i * 1.3]], .07, .046, '#f3e6d6');
  for (const x of [-76.4, -58.4, -40.4]) court(b, x, T.cz, 15, 27, .046, { fill: '#c76f5b', key: '#4f7f69' });
  court(b, -116.8, T.cz, 15, 28, .03, { fill: '#c76f5b', key: '#4f7f69' });
  for (const [x, s] of [[-90, 1], [-26, 1]]) { b.strip([[x - 3, -14.5], [x + 3, -14.5], [x + 3, 3.5], [x - 3, 3.5]], .07, .05, LINE, K.PLAIN, true); for (const z of [-8.5, -5.5, -2.5]) b.strip([[x - 3, z], [x + 3, z]], .07, .05, LINE); }
  // ── garden
  b.rect(12, -17, 56, 17, .03, '#86a558', K.GRASS); b.rect(12, -6.2, 56, -3.8, .045, '#a79b8c', K.PAVER); b.rect(32.8, -17, 35.2, 17, .046, '#a79b8c', K.PAVER);
  b.prism(arc(34, -5, 5, 0, Math.PI * 2, 28).slice(0, -1), .05, .05, '#b0a493', K.PAVER); b.rect(45, -9.4, 55, -.6, .052, '#a79b8c', K.PAVER);
  // ── plaza beds
  b.box(89, 0, -7, 96, .28, 12, '#b7b2a6', K.PLAIN, { top: '#86a558', topKind: K.GRASS }); b.box(79, 0, -13, 81.6, .22, 7, '#b7b2a6', K.PLAIN, { top: '#86a558', topKind: K.GRASS });
  b.rect(117.4, -9, 124.6, 6, .03, '#86a558', K.GRASS); b.rect(-146.6, 14.6, -128, 20.4, .03, '#86a558', K.GRASS); b.rect(-126, 17.2, -96, 19.4, .03, '#a7a294', K.PLAIN);
  b.rect(-80, 21, -23, 27.4, .03, '#86a558', K.GRASS); b.rect(6, 22, 51, 24.7, .03, '#8b8a72', K.GRASS); b.rect(73, 54.5, 131, 59.5, .03, '#7f9e55', K.GRASS); b.rect(-146.5, -49, -134, -30, .03, '#86a558', K.GRASS);
  // drains, manholes
  for (const [x, z] of [[-138, -2], [101, 8], [30, 20], [-3, 12], [66, 21], [108, 22], [168.4, -3], [164, 18]]) {
    b.prism(arc(x, z, .4, 0, Math.PI * 2, 20).slice(0, -1), .053, .053, '#8f897e'); b.prism(arc(x, z, .345, 0, Math.PI * 2, 20).slice(0, -1), .057, .057, '#aaa498');
    for (const u of [-.2, -.1, 0, .1, .2]) { const w = Math.sqrt(.29 * .29 - u * u); b.rect(x - w, z + u - .014, x + w, z + u + .014, .061, '#8f897e'); }
  }
}
