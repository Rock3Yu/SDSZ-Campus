import * as THREE from 'three';
import './style.css';
import { paint, skyMaterial, shared } from './materials.js';
import { Builder } from './geo.js';
import { Physics } from './physics.js';
import { buildCampus, FOOT } from './campus.js';
import { buildGround, CAMPUS_POLY, stadium, TRACK } from './ground.js';
import { Forest } from './nature.js';
import { buildProps, textTexture } from './props.js';
import { buildEastYard, YARD } from './eastyard.js';
import { buildCountdown } from './countdown.js';
import { buildCity } from './city.js';
import { cloudTexture } from './clouds.js';
import { Student, OUTFITS } from './character.js';
import { Crowd } from './npc.js';
import { Sound } from './audio.js';
import { LANDMARKS } from './landmarks.js';
import { Quality } from './quality.js';
import { gpuName, gpuHint } from './gpu.js';
import { setDusk, lampGlow } from './dusk.js';
import { capture, print, postcard, save, today, POSES } from './photo.js';

const $ = (s) => document.querySelector(s), clamp = THREE.MathUtils.clamp;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('sdsz.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('sdsz.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };

const canvas = $('#view'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const quality = new Quality(Math.min(devicePixelRatio || 1, 1.75)); renderer.setPixelRatio(quality.ratio);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
{ const n = gpuName(renderer.getContext()), p = $('#gpu'); if (n) { p.textContent = `当前显卡：${n}。${gpuHint(n)}`; p.hidden = false; } }
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, .2, 1400), ph = new Physics(), sound = new Sound();
const coarse = matchMedia('(pointer:coarse)').matches;
// One sun, two shadow maps. Buildings and trees go into a large one that covers the whole campus and is drawn once;
// people and balls go into a small one that is redrawn every frame. The shader takes the darker of the two.
const lamp = (r, px, py, before) => { const l = new THREE.DirectionalLight('#ffffff', 1), s = l.shadow, u = s.updateMatrices; l.castShadow = true; s.autoUpdate = false; s.mapSize.set(px, py); Object.assign(s.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 420 }); s.bias = -.0006; s.normalBias = .05; s.radius = 1.4; l.step = r * 2 / px; l.k = -1; s.updateMatrices = function (q) { before(); u.call(this, q); }; scene.add(l, l.target); return l; };
const stills = [], movers = [], cast = (still) => { if (still) { movers.length = 0; scene.traverse(o => { if (o.castShadow && o.isMesh && !o.userData.still) movers.push(o); }); } for (const o of movers) o.castShadow = !still; if (!still) movers.length = 0; for (const o of stills) o.castShadow = still; };
const big = Math.min(coarse ? 4096 : 8192, renderer.capabilities.maxTextureSize), sun = lamp(1, big, Math.round(big * .44), () => cast(true)), sun2 = lamp(48, coarse ? 1024 : 2048, coarse ? 1024 : 2048, () => { if (stills[0]?.castShadow) cast(false); });

const keys = {}, look = { yaw: Math.PI / 2, pitch: .17, dist: 5.4, cur: 5.4, idle: 9 }, stick = { x: 0, y: 0 };
const P = { pos: new THREE.Vector3(-137.4, 0, -4.6), vy: 0, air: false, face: Math.PI / 2, speed: 0 };
let me, crowd, props, clock, playing = false, stamps = [], got = new Set(store.get('stamps', [])), introT = 0, here = '', eve = 0, eveTo = 0, framing = false, pose = 0;

async function build() {
  await Promise.race([document.fonts.load('64px "Ma Shan Zheng"', '四会堂实验'), new Promise(r => setTimeout(r, 4000))]);
  const pause = () => new Promise(r => setTimeout(r, 0)), step = async (t) => { $('#start').textContent = t; await pause(); };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), skyMaterial(cloudTexture())); sky.frustumCulled = false; sky.renderOrder = 1; /* last, so only the visible part is painted */ scene.add(sky);
  const mat = paint(), put = (b, cast = true) => { for (const g of b.tiles()) { const m = new THREE.Mesh(g, mat); m.castShadow = m.userData.still = cast; m.receiveShadow = true; scene.add(m); } }, signs = [], forest = new Forest(scene);
  await step('正在铺操场…'); const gb = new Builder(); buildGround(gb); put(gb, false);
  await step('正在砌红砖…'); const cb = new Builder(); buildCampus(cb, ph, signs); put(cb);
  for (const s of signs) { const t = textTexture(s.text, { color: s.color }), g = new THREE.PlaneGeometry(s.h * t.userData.ratio, s.h); g.setAttribute('kind', new THREE.Float32BufferAttribute(new Float32Array(4), 1)); const m = new THREE.Mesh(g, paint({ map: t, vertexColors: false, sign: true })); m.position.set(s.x, s.y, s.z); m.rotation.y = s.ry; m.receiveShadow = true; scene.add(m); }
  await step('正在种树…'); const pb = new Builder(); props = buildProps(pb, ph, scene, forest); buildEastYard(pb, ph, scene, forest); clock = buildCountdown(pb, ph, scene); put(pb); forest.build();
  await step('正在画街道…'); const ob = new Builder(); buildCity(ob, ph); put(ob); lampGlow(scene);
  await step('同学们正在下课…'); { const o = store.get('outfit', 'summer'); me = new Student({ outfit: o, ...LOOK(o) }); } scene.add(me.root); crowd = new Crowd(scene, ph); crowd.emit = (k, x, z) => sound.at(k, x, z); crowd.speak = (n) => sound.say(n.s.root.position.x, n.s.root.position.z, n.line, n.pitch);
  // floating stamps
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#c8372d'; g.beginPath(); g.roundRect(6, 6, 116, 116, 16); g.fill(); g.strokeStyle = '#fff4df'; g.lineWidth = 5; g.strokeRect(19, 19, 90, 90); g.fillStyle = '#fff4df'; g.font = '78px "Ma Shan Zheng",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('印', 64, 68); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  stamps = LANDMARKS.map(l => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.72, .72), new THREE.MeshBasicMaterial({ map: tx, transparent: true, side: THREE.DoubleSide, fog: false })); m.position.set(l.x, 1.5, l.z); m.visible = !got.has(l.id); scene.add(m); return { l, m, pop: 0 }; });
  scene.traverse(o => { if (o.userData.still) stills.push(o); }); renderer.compile(scene, camera);
  // draw everything once now, so nothing has to be sent to the graphics card in the middle of a run
  const culled = []; scene.traverse(o => { if (o.frustumCulled && (o.isMesh || o.isPoints)) { culled.push(o); o.frustumCulled = false; } }); light(); renderer.render(scene, camera); culled.forEach(o => o.frustumCulled = true);
  count(); buildMap(); const s = $('#start'); s.textContent = got.size ? '继续逛' : '进校门'; s.disabled = false;
}

// ─── input ───
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.target.tagName === 'INPUT') { if (e.code === 'Escape') sheet(null); return; } if (e.target.tagName === 'BUTTON' && ['Space', 'Enter'].includes(e.code)) return; keys[e.code] = true; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (!playing || e.repeat) return; if (e.code === 'Space') jump(); if (e.code === 'KeyM') sheet('map'); if (e.code === 'KeyC') wear(); if (e.code === 'KeyT') daytime(); if (e.code === 'KeyP') frameUp(!framing); if (e.code === 'Enter' && framing && !busy()) snap(); if (e.code === 'Escape') { if (busy()) sheet(null); else frameUp(false); } });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; }); document.addEventListener('visibilitychange', () => sound.background(document.hidden));
const ptr = new Map(); let pinch = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture?.(e.pointerId); const left = !framing && e.pointerType !== 'mouse' && e.clientX < innerWidth * .45 && ![...ptr.values()].some(p => p.stick); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY, stick: left }); if (left && playing) { const s = $('#stick'); s.classList.add('on'); s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstElementChild.style.transform = ''; } });
canvas.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p || !playing) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (p.stick) { let x = (p.x - p.ox) / 52, y = (p.y - p.oy) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; $('#stick i').style.transform = `translate(${x * 38}px,${y * 38}px)`; return; }
  const two = [...ptr.values()].filter(q => !q.stick); if (two.length === 2) { const d = Math.hypot(two[0].x - two[1].x, two[0].y - two[1].y); if (pinch) zoom(pinch / Math.max(1, d)); pinch = d; return; }
  look.yaw -= dx * .0046; look.pitch = clamp(look.pitch + dy * .0036, -.42, 1.25); look.idle = 0; });
const up = e => { const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); pinch = 0; if (p?.stick) { stick.x = stick.y = 0; $('#stick').classList.remove('on'); } }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .0011)); }, { passive: false }); canvas.addEventListener('contextmenu', e => e.preventDefault());
const zoom = k => { look.dist = clamp(look.dist * k, framing ? 1.5 : 2.4, 16); };
const jump = () => { if (!P.air && playing) { P.vy = 5.4; P.air = true; } }; $('#jump').addEventListener('pointerdown', jump);
const LOOK = (o) => OUTFITS[o]?.girl ? { hair: 'girl', h: .97 } : { hair: 'short', h: 1 }; // the red tracksuit is worn by a girl
const wear = () => { const o = Object.keys(OUTFITS), n = o[(o.indexOf(me.outfit) + 1) % o.length]; Object.assign(me.o, LOOK(n)); me.dress(n); store.set('outfit', n); say(OUTFITS[n].name); };
const daytime = () => { eveTo = 1 - eveTo; document.body.classList.toggle('dusk', !!eveTo); $('#b-time').setAttribute('aria-label', eveTo ? '换回午后' : '换到傍晚'); if (eveTo) { sound.bell(); say('放学啦'); } else say('午后'); };

// ─── UI ───
$('#start').onclick = () => { playing = true; introT = 0; sound.start(); $('#intro').classList.add('gone'); setTimeout(() => $('#intro').hidden = true, 900); $('#hud').hidden = false; document.body.classList.add('playing'); $('#start').blur(); canvas.focus(); };
$('#b-sound').onclick = (e) => { e.currentTarget.classList.toggle('off', !sound.toggle()); e.currentTarget.blur(); }; $('#b-map').onclick = $('#count').onclick = (e) => { e.currentTarget.blur(); sheet('map'); }; $('#b-info').onclick = (e) => { e.currentTarget.blur(); sheet('info'); }; $('#b-time').onclick = (e) => { e.currentTarget.blur(); daytime(); }; $('#b-photo').onclick = (e) => { e.currentTarget.blur(); frameUp(true); }; $('#b-wear').onclick = (e) => { e.currentTarget.blur(); wear(); };
document.querySelectorAll('.sheet').forEach(s => s.addEventListener('click', e => { if (e.target === s || e.target.closest('.close')) sheet(null); }));
function sheet(id) { for (const s of document.querySelectorAll('.sheet')) s.hidden = s.id !== id || !s.hidden; if (id === 'map' && !$('#map').hidden) drawMe(); }
const busy = () => !!document.querySelector('.sheet:not([hidden])');
let whereT, cardT; const say = (t) => { const w = $('#where'); w.textContent = t; w.classList.add('on'); clearTimeout(whereT); whereT = setTimeout(() => w.classList.remove('on'), 2200); };
function count() { $('#count').textContent = `${got.size}/${LANDMARKS.length}`; $('#b-card').hidden = got.size < LANDMARKS.length; }
function collect(s) { got.add(s.l.id); store.set('stamps', [...got]); s.pop = 1e-3; count(); sound.chime(); const c = $('#card'), n = s.l.name; c.querySelector('h2').textContent = n; c.querySelector('p').textContent = got.size === LANDMARKS.length ? s.l.text + ' 全部打卡完成！' : s.l.text; if (got.size === LANDMARKS.length) setTimeout(() => { if (!busy() && !framing) openCard(); }, 3200); c.querySelector('.seal').innerHTML = '实验<br>打卡'; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); clearTimeout(cardT); cardT = setTimeout(() => c.classList.remove('on'), 6500); $(`.pins [data-id=${s.l.id}]`)?.classList.add('done'); }

// ─── photos and the postcard ───
function frameUp(on) {
  if (on === framing || !playing) return; if (on) sheet(null); framing = on; $('#finder').hidden = !on; document.body.classList.toggle('framing', on); stick.x = stick.y = 0; $('#stick').classList.remove('on'); ptr.clear();
  if (on) { look.back = [look.dist, look.pitch]; look.yaw = P.face + Math.PI; look.dist = Math.min(look.dist, 4); look.pitch = .06; strike(1); } else { [look.dist, look.pitch] = look.back; look.yaw = P.face; strike(0); }
}
function strike(i) { pose = i; me.pose = POSES[i][1]; $('#p-pose').textContent = POSES[i][0]; }
/** draw off screen size with the stamps out of the way, then put everything back */
function shoot(w, h, cam = camera) { const v = stamps.map(s => s.m.visible); stamps.forEach(s => s.m.visible = false); const c = capture(renderer, scene, cam, w, h); stamps.forEach((s, i) => s.m.visible = v[i]); renderer.setPixelRatio(quality.ratio); size(); return c; }
const place = () => { let b = null, d = here ? 9 : 24; for (const l of LANDMARKS) { const q = Math.hypot(l.x - P.pos.x, l.z - P.pos.z); if (q < d) { d = q; b = l.name; } } return b || here || '校园里'; }, small = (c, side) => { const k = Math.min(1, side / Math.max(c.width, c.height)), o = document.createElement('canvas'); o.width = c.width * k; o.height = c.height * k; o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); return o; };
let photo = null, printed = null, toCard = false; const cardCanvas = document.createElement('canvas');
function snap() {
  const k = (coarse ? 1800 : 2400) / Math.max(innerWidth, innerHeight), c = shoot(innerWidth * k, innerHeight * k); sound.shutter(); const f = $('#flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  photo = small(c, 1400); store.set('photo', photo.toDataURL('image/jpeg', .82)); store.set('photoEve', !!eveTo); if (toCard) { frameUp(false); return openCard(); } printed = print(c, place(), eveTo ? '傍晚' : '午后'); $('#shot img').src = printed.toDataURL('image/jpeg', .9); sheet('shot');
}
/** the visitor's latest photo, or the view from the west gate when there is none */
async function picture() {
  if (photo) return photo; const u = store.get('photo', null); if (u) { const i = new Image(); i.src = u; try { await i.decode(); return photo = i; } catch { /* unreadable: fall through */ } }
  const cam = new THREE.PerspectiveCamera(50, 1, .2, 1400), v = me.root.visible; cam.position.set(-146.4, 2.5, 8.4); cam.lookAt(-122.5, 9.4, -24); me.root.visible = false; light(-112, -18); const c = shoot(1010, 1080, cam); me.root.visible = v; return c;
}
async function openCard() { toCard = false; await document.fonts.load('64px "Ma Shan Zheng"', '实验'); const when = store.get('done', null) || today(); store.set('done', when); const inp = $('#c-text'); if (!inp.value) inp.value = store.get('message', ''); postcard(cardCanvas, { picture: await picture(), names: LANDMARKS.map(l => l.short || l.name), message: inp.value.trim(), date: when, eve: photo ? store.get('photoEve', false) : !!eveTo }); $('#post img').src = cardCanvas.toDataURL('image/jpeg', .9); if ($('#post').hidden) sheet('post'); }
let typing; $('#c-text').oninput = e => { store.set('message', e.target.value); clearTimeout(typing); typing = setTimeout(openCard, 350); };
$('#b-card').onclick = openCard; $('#c-save').onclick = () => save(cardCanvas, '实验纪念明信片.jpg'); $('#c-photo').onclick = () => { sheet(null); frameUp(true); toCard = true; };
$('#p-snap').onclick = (e) => { e.currentTarget.blur(); snap(); }; $('#p-exit').onclick = () => { toCard = false; frameUp(false); }; $('#p-pose').onclick = (e) => { e.currentTarget.blur(); strike((pose + 1) % POSES.length); };
$('#s-save').onclick = () => save(printed, `实验-${place()}.jpg`); $('#s-again').onclick = () => sheet(null);

const MB = { x0: -166, z0: -64, x1: 206, z1: 78 }, mp = (x, z) => [(x - MB.x0) / (MB.x1 - MB.x0), (z - MB.z0) / (MB.z1 - MB.z0)];
function buildMap() {
  const c = $('#map canvas'), S = 5; c.width = (MB.x1 - MB.x0) * S; c.height = (MB.z1 - MB.z0) * S; const g = c.getContext('2d'); g.scale(S, S); g.translate(-MB.x0, -MB.z0); const poly = (p, f) => { g.fillStyle = f; g.beginPath(); p.forEach(q => g.lineTo(...q)); g.fill(); }, rc = (a, f) => { g.fillStyle = f; g.fillRect(a[0], a[1], a[2] - a[0], a[3] - a[1]); };
  rc([MB.x0, MB.z0, MB.x1, MB.z1], '#c9c4b4'); g.strokeStyle = '#9ea2a5'; for (const [w, ...p] of [[9, [-154, -80], [-154, 90]], [7, [-155, -68], [4, -66], [34, -64], [79, -50], [115, -46], [206, -44]], [6, [-153, 59], [8, 61], [70, 66], [206, 75]], [18, [199, -80], [199, 90]]]) { g.lineWidth = w; g.beginPath(); p.forEach(q => g.lineTo(...q)); g.stroke(); }
  poly(CAMPUS_POLY, '#e9e0cc'); rc([12, -17, 56, 17], '#8fb163'); rc([12, -6.2, 56, -3.8], '#d8cbb4'); rc([32.8, -17, 35.2, 17], '#d8cbb4'); rc([-126, -25.6, -11.2, 15.8], '#6fa383'); poly(stadium(TRACK.cx, TRACK.cz, TRACK.half, TRACK.r), '#c8705a'); poly(stadium(TRACK.cx, TRACK.cz, TRACK.half, 14.5), '#6fa383'); for (const x of [-116.8, -76.4, -58.4, -40.4]) rc([x - 7.5, -19, x + 7.5, 8], '#d58a75'); rc([158.8, -36.5, 187, 66], '#d3cfc6'); rc([139.4, 15, 158.8, 65], '#d3cfc6'); for (const f of Object.values(YARD)) rc(f, '#bd6c58');
  for (const [k, f] of Object.entries(FOOT)) if (k !== 'mingde') rc(f, '#a9503f'); for (const f of [[62.5, -21, 77, 9], [57, -28, 77, -17.5], [57, 7, 77, 17]]) rc(f, '#a9503f'); g.strokeStyle = '#7d3a2f'; g.lineWidth = .8; g.beginPath(); CAMPUS_POLY.forEach(q => g.lineTo(...q)); g.closePath(); g.stroke();
  g.fillStyle = '#fff4df'; g.font = '6px "PingFang SC","Microsoft YaHei",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('勤政楼', -52, 37.5); g.save(); g.font = '4.5px "PingFang SC","Microsoft YaHei",sans-serif'; g.fillText('拾缘', -139.5, 37); g.restore();
  const at = { sihui: [-107, -39], gym: [-40, -39], xinyi: [23, -39], qinsu: [102, -27], lab: [97, 42], yifu: [131, 23], qinxue: [28, 34], mingde: [70, -6], zhiwei: [-113, 36], gate: [-140, 3], motto: [-122, -14], wave: [3, -4], flag: [-15, 7], garden: [42, 8], track: [-58, -5], east: [166, 2] };
  $('.pins').innerHTML = LANDMARKS.map(l => { const [u, v] = mp(...at[l.id]); return `<button data-id="${l.id}" class="${got.has(l.id) ? 'done' : ''}" style="left:${u * 100}%;top:${v * 100}%">${l.name}</button>`; }).join('') + '<i class="me"></i>';
  $('.pins').onclick = e => { const l = LANDMARKS.find(q => q.id === e.target.dataset.id); if (!l) return; P.pos.set(l.x - Math.sin(l.face) * 4.2, 0, l.z - Math.cos(l.face) * 4.2); ph.resolve(P.pos, .34, 0); P.face = l.face; look.yaw = l.face; look.pitch = .1; P.vy = 0; introT = 1; sheet(null); say(l.name); };
}
function drawMe() { const [u, v] = mp(P.pos.x, P.pos.z), m = $('.pins .me'); m.style.left = u * 100 + '%'; m.style.top = v * 100 + '%'; const s = $('#map .scroll'); s.scrollLeft = u * s.scrollWidth - s.clientWidth / 2; }

// ─── simulation ───
const ZONES = [['东小院', 141, 6, 187, 66], ['东小院', 158.8, -37, 187, 6], ['花园', 11, -18, 57, 18], ['大操场', -126, -26, -11, 16], ['中心广场', 78, -19, 122, 30], ['西门', -147, -8, -128, 15]];
let stepAcc = 0, zoneCd = 0;
function move(dt) {
  let fx = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x, fz = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.y, l = Math.hypot(fx, fz);
  if (busy()) l = 0; const touchRun = Math.hypot(stick.x, stick.y) > .92, target = l > .12 ? (keys.ShiftLeft || keys.ShiftRight || touchRun ? 7.2 : 3.3) * Math.min(1, l) : 0;
  P.speed += (target - P.speed) * Math.min(1, dt * 9); if (l > .12) { const a = Math.atan2(Math.sin(look.yaw) * fz - Math.cos(look.yaw) * fx, Math.cos(look.yaw) * fz + Math.sin(look.yaw) * fx); let d = a - P.face; d = Math.atan2(Math.sin(d), Math.cos(d)); P.face += d * Math.min(1, dt * 11); if (look.idle > 1.1 && fz > -.2) look.yaw -= Math.max(-1, Math.min(1, fx)) * dt * .75; }
  const n = Math.max(1, Math.ceil(P.speed * dt / .2)); for (let i = 0; i < n; i++) { P.pos.x += Math.sin(P.face) * P.speed * dt / n; P.pos.z += Math.cos(P.face) * P.speed * dt / n; crowd.push(P.pos); ph.resolve(P.pos, .34, P.pos.y); }
  P.pos.x = clamp(P.pos.x, -166, 208); P.pos.z = clamp(P.pos.z, -80, 79);
  const g = ph.ground(P.pos.x, P.pos.z, P.pos.y); if (P.air || P.pos.y > g + .02) { P.vy -= 15 * dt; P.pos.y += P.vy * dt; P.air = P.pos.y - g > .3 || P.vy > 0; if (P.pos.y <= g) { P.pos.y = g; P.vy = 0; P.air = false; } } else { P.pos.y += (g - P.pos.y) * Math.min(1, dt * 18); P.vy = 0; }
  if (P.speed > .5 && !P.air) { stepAcc += P.speed * dt; if (stepAcc > (P.speed > 5 ? 1.5 : .85)) { stepAcc = 0; sound.step(P.speed > 5); } }
  zoneCd -= dt; const z = ZONES.find(q => P.pos.x > q[1] && P.pos.x < q[3] && P.pos.z > q[2] && P.pos.z < q[4])?.[0] || ''; if (z !== here && zoneCd < 0) { here = z; zoneCd = 1.5; if (z) say(z); }
}
const head = new THREE.Vector3(), want = new THREE.Vector3();
function aim(dt, t) {
  if (!playing) { const a = Math.sin(t * .05) * .05; camera.position.set(-146.4 + Math.sin(t * .07) * .5, 2.5, 8.4); camera.lookAt(-122.5 + a * 40, 9.4, -24); return; }
  introT = Math.min(1, introT + dt / 1.6); look.idle += dt; head.set(P.pos.x, P.pos.y + 1.52, P.pos.z); const cp = Math.cos(look.pitch), sy = Math.sin(look.yaw), cy = Math.cos(look.yaw), D = look.dist; head.x += -cy * .0; want.set(head.x - sy * cp * D, Math.max(.35, head.y + Math.sin(look.pitch) * D), head.z - cy * cp * D);
  const f = Math.max(.12, ph.cast(head, want)) * D; look.cur += (f - look.cur) * Math.min(1, dt * (f < look.cur ? 22 : 4)); want.sub(head).setLength(Math.max(.7, look.cur)).add(head); const e = 1 - Math.pow(1 - introT, 3); if (introT < 1) camera.position.lerp(want, e); else camera.position.copy(want); const tilt = clamp(-look.pitch * 1.4, 0, .6); camera.lookAt(head.x + sy * 2 * tilt, head.y + tilt * 2.4 + .12, head.z + cy * 2 * tilt); me.root.visible = look.cur > 1.0;
}
const REACH = [-172, 214, -86, 86], ax = new THREE.Vector3(), ay = new THREE.Vector3(), corner = new THREE.Vector3();
/** aim both suns; the big map is fitted to everywhere one can walk, and redrawn only while the sun itself moves */
function light(cx, cz) {
  const T = playing ? P.pos : camera.position, dir = shared.uSun.value, k = shared.uDusk.value, x = cx ?? T.x + (playing ? Math.sin(look.yaw) : 1) * 24, z = cz ?? T.z + (playing ? Math.cos(look.yaw) : -.76) * 24;
  const at = sun2.target.position.set(Math.round(x / sun2.step) * sun2.step, 0, Math.round(z / sun2.step) * sun2.step); sun2.position.copy(dir).multiplyScalar(200).add(at); sun2.shadow.needsUpdate = true;
  if (Math.abs(sun.k - k) < .015 && (sun.k === k || (k > 0 && k < 1))) return; sun.k = k;
  const c = sun.shadow.camera, [x0, x1, z0, z1] = REACH, o = sun.target.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); sun.position.copy(dir).multiplyScalar(220).add(o);
  ax.set(1, 0, 0).addScaledVector(dir, -dir.x).normalize(); c.up.copy(ay.crossVectors(dir, ax)); let w = 0, h = 0; // long side of the map along the long side of the campus
  for (const X of [x0, x1]) for (const Y of [0, 34]) for (const Z of [z0, z1]) { corner.set(X, Y, Z).sub(o); w = Math.max(w, Math.abs(corner.dot(ax))); h = Math.max(h, Math.abs(corner.dot(ay))); }
  Object.assign(c, { left: -w, right: w, top: h, bottom: -h, far: 480 }); c.updateProjectionMatrix(); sun.shadow.needsUpdate = true;
}

function size() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 62 : 50; camera.updateProjectionMatrix(); } addEventListener('resize', size); size();
const bubble = $('#bubble'), bp = new THREE.Vector3();
function talk() {
  const n = crowd.talking; if (n) { bp.set(n.s.root.position.x, n.s.root.position.y + 1.98, n.s.root.position.z).project(camera); if (bubble.textContent !== n.line) bubble.textContent = n.line; bubble.style.transform = `translate(${((bp.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - bp.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%)`; }
  bubble.classList.toggle('on', !!n && bp.z < 1 && Math.abs(bp.x) < 1);
}
let last = performance.now(), T = 0;
function frame(now) {
  requestAnimationFrame(frame); const still = !playing || busy();
  if (now - last < (still ? 26 : 9.5)) return; // 60 a second is plenty on 120 Hz screens, 30 behind a panel or the title
  const raw = (now - last) / 1000; last = now; const dt = Math.min(raw, .05); tick(dt);
  if (!still) { const q = quality.frame(raw, P.speed < .1); if (q) { renderer.setPixelRatio(q); size(); } }
}
function tick(dt) {
  T += dt; shared.uTime.value = T; if (playing) move(dt);
  if (eve !== eveTo) { eve = clamp(eve + Math.sign(eveTo - eve) * dt / 5, 0, 1); setDusk(eve * eve * (3 - 2 * eve)); crowd.evening(eve > .5); }
  if (playing && sound.update(dt, P.pos.x, P.pos.z, look.yaw, eve) === 'bell') say(eveTo ? '放学啦' : '下课啦');
  if (framing) { const a = Math.atan2(camera.position.x - P.pos.x, camera.position.z - P.pos.z) - P.face, w = Math.atan2(Math.sin(a), Math.cos(a)); me.gazeTo = Math.abs(w) < 2 ? clamp(w, -1.1, 1.1) : 0; } else me.gazeTo = 0; me.root.position.copy(P.pos); me.root.rotation.y = P.face; me.update(dt, P.speed, P.air); crowd.update(dt, T, P.pos, playing); props.update(T); clock.update(P.pos);
  for (const s of stamps) { if (!s.m.visible) continue; s.m.rotation.y = Math.atan2(camera.position.x - s.l.x, camera.position.z - s.l.z) + Math.sin(T * 1.7 + s.l.x) * .55; s.m.position.y = 1.5 + Math.sin(T * 2 + s.l.z) * .12; if (s.pop) { s.pop += dt * 2.4; s.m.scale.setScalar(1 + s.pop * 1.5); s.m.material.opacity = 1 - s.pop; if (s.pop >= 1) s.m.visible = false; } else if (playing && !framing && Math.hypot(P.pos.x - s.l.x, P.pos.z - s.l.z) < 1.9) collect(s); }
  aim(dt, T); light(); renderer.render(scene, camera); talk();
}
build().then(() => { last = performance.now(); requestAnimationFrame(frame); }).catch(e => { console.error(e); $('#start').textContent = '这台设备打不开 3D 画面'; });
if (import.meta.env.DEV) window.__campus = { P, look, camera, ph, renderer, scene, tick, quality, sound, daytime, frameUp, snap, openCard, strike, shared, crowd: () => crowd, got, keys, start: () => $('#start').click() };
