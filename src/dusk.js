import * as THREE from 'three';
import { shared } from './materials.js';

/** lamp heads, filled in while the props are built: [x, y, z, radius of the pool of light, ground height] */
export const LAMPS = [];
const c = (h) => new THREE.Color(h), NOON = { sun: new THREE.Vector3(-.55, .62, .56).normalize(), fog: c('#cfe3ea'), warm: c('#ffe9c9') }, EVE = { sun: new THREE.Vector3(-.80, .36, .46).normalize(), fog: c('#d9a89c'), warm: c('#ffb36b') };

/** 0 = afternoon, 1 = dusk. Moves the sun and the haze; the shaders read uDusk for everything else. */
export function setDusk(k) {
  shared.uDusk.value = k; shared.uSun.value.copy(NOON.sun).lerp(EVE.sun, k).normalize(); shared.uFog.value.copy(NOON.fog).lerp(EVE.fog, k); shared.uFogWarm.value.copy(NOON.warm).lerp(EVE.warm, k);
}

/** soft halos round the lamps and pools of light under them, drawn in one call and only at dusk */
export function lampGlow(scene) {
  const P = [], O = [], I = []; let n = 0;
  const quad = (x, y, z, r, flat) => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x, y, z); O.push(a, b, r, flat); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; };
  for (const [x, y, z, r, g = 0] of LAMPS) { quad(x, y, z, .55 + r * .16, 0); quad(x, g + .05, z, r, 1); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('o', new THREE.Float32BufferAttribute(O, 4)); G.setIndex(I);
  const m = new THREE.Mesh(G, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uDusk: shared.uDusk },
    vertexShader: `attribute vec4 o; varying vec3 vO; void main(){ vO = vec3(o.xy, o.w); vec4 p = o.w > .5 ? viewMatrix*vec4(position + vec3(o.x,0.,o.y)*o.z, 1.) : viewMatrix*vec4(position,1.) + vec4(o.xy*o.z, .35, 0.); gl_Position = projectionMatrix*p; }`,
    fragmentShader: `uniform float uDusk; varying vec3 vO; void main(){ float d = 1. - min(length(vO.xy),1.); float a = vO.z > .5 ? d*d*.20 : d*d*d*.75; gl_FragColor = vec4(vec3(1.,.66,.30)*a*smoothstep(.45,1.,uDusk), 1.);
      #include <colorspace_fragment>
    }`,
  })); m.frustumCulled = false; m.renderOrder = 5; m.onBeforeRender = () => {}; scene.add(m); return m;
}
