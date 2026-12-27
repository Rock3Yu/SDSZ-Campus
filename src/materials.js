import * as THREE from 'three';

/**
 * Painterly two-tone shading. One directional light; the light term is reduced to a mask with a
 * wobbly brush-like edge, then lit / shade colours are mixed. Surface patterns (brick, paving,
 * glass …) are chosen per vertex through the `kind` attribute, so a whole campus is one draw call.
 */
export const K = { PLAIN: 0, BRICK: 1, GLASS: 2, ASPHALT: 3, PAVING: 4, STONE: 5, GRASS: 6, LEAF: 7, TRACK: 8, ROOF: 9, PAVER: 10, CITY: 11, LAMP: 12 };

export const shared = {
  uTime: { value: 0 },
  uDusk: { value: 0 },
  uSun: { value: new THREE.Vector3(-0.55, 0.62, 0.56).normalize() },
  uFog: { value: new THREE.Color('#cfe3ea') },
  uFogWarm: { value: new THREE.Color('#ffe9c9') },
};

const NOISE = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
`;

export function paint({ wind = 0, map = null, side = THREE.FrontSide, fade = false, vertexColors = true, color = '#ffffff', alphaTest = 0, sign = false } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors, map, side, color, alphaTest, transparent: sign, depthWrite: !sign });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float kind; varying float vKind; varying vec3 vWP; varying vec3 vWN; uniform float uTime;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vKind = kind;
        mat4 wm = modelMatrix;
        #ifdef USE_INSTANCING
          wm = modelMatrix * instanceMatrix;
        #endif
        #ifdef USE_SKINNING
          vec3 wp0 = (modelMatrix * boneMatX * vec4(transformed,1.)).xyz; // every vertex follows exactly one joint
        #else
        vec3 wp0 = (wm * vec4(transformed,1.)).xyz;
        #endif
        vWN = normalize(mat3(wm) * objectNormal);
        ${wind ? `float sway = ${wind.toFixed(2)} * step(6.5,kind) * smoothstep(0.,6.,wp0.y);
        transformed.x += sway*(sin(uTime*1.3+wp0.x*.35+wp0.z*.2)*.10 + sin(uTime*3.1+wp0.x*1.7+wp0.y*2.)*.028);
        transformed.z += sway*(cos(uTime*1.1+wp0.z*.3)*.07);` : ''}
        vWP = wp0;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vKind; varying vec3 vWP; varying vec3 vWN;
        uniform vec3 uFog, uFogWarm, uSun; uniform float uTime, uDusk;
        float gMask = -1.; float gNL = 0.; ${NOISE}`)
      .replace('#include <lights_lambert_pars_fragment>', `#include <lights_lambert_pars_fragment>
        void RE_Direct_Paint( const in IncidentLight L, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cn, const in LambertMaterial mat, inout ReflectedLight r ){
          gNL = dot(n, L.direction);
          float wob = (vnoise(vWP.xz*2.3+vWP.y*1.9)-.5)*.42 + (vnoise(vWP.xz*9.+vWP.y*7.)-.5)*.16;
          float m = smoothstep(.0,.09,gNL) * smoothstep(.40,.60, L.color.r + wob*step(.02,L.color.r)*step(L.color.r,.98));
          gMask = gMask < 0. ? m : min(gMask, m); // one sun, two shadow maps: what stands still and what moves
        }
        #undef RE_Direct
        #define RE_Direct RE_Direct_Paint`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        int k = int(vKind + .5);
        vec3 an = abs(vWN);
        float dist = length(vViewPosition);
        vec2 uv = an.y > .6 ? vWP.xz : (an.x > an.z ? vec2(vWP.z, vWP.y) : vec2(vWP.x, vWP.y));
        float near = 1. - smoothstep(25., 70., dist);
        float broad = vnoise(vWP.xz*.16 + vWP.y*.21) + .5*vnoise(vWP.xz*.5 + vWP.y*.4);
        diffuseColor.rgb *= .955 + .06*broad;
        float glassK = 0.;
        if (k == 1) {
          vec2 q = vec2(uv.x/.52, uv.y/.17); q.x += .5*mod(floor(q.y),2.);
          vec2 id = floor(q); vec2 f = fract(q);
          float cl = smoothstep(.50,.62, vnoise(uv*vec2(.42,.8)));
          float on = step(.52,h21(id))*cl*step(.05,f.x)*step(f.x,.95)*step(.14,f.y);
          diffuseColor.rgb *= 1. + near*on*(h21(id+7.)>.55 ? .20 : -.16);
        } else if (k == 2) {
          glassK = 1.;
          float d = uv.x*.55 + uv.y*.8;
          float st = smoothstep(.56,.60, vnoise(vec2(d*.8, 3.)+floor(uv.x*.4)*.37));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42,.62,.72), .16+.42*st);
        } else if (k == 3) {
          vec2 q = vWP.xz*vec2(1.4,4.2); vec2 id=floor(q); vec2 f=fract(q);
          float on = step(.90,h21(id)) * smoothstep(.0,.2,f.x)*smoothstep(1.,.7,f.x)*step(.3,f.y)*step(f.y,.75);
          diffuseColor.rgb *= 1. + near*on*.17;
        } else if (k == 4) {
          vec2 q = vWP.xz/1.2; vec2 id=floor(q); vec2 f=abs(fract(q)-.5);
          float aa = fwidth(q.x)+fwidth(q.y);
          float j = smoothstep(.485-aa,.49, max(f.x,f.y));
          float big = max(step(abs(mod(vWP.x+3.6,14.4)-7.2),.15), step(abs(mod(vWP.z+3.6,14.4)-7.2),.15));
          diffuseColor.rgb *= 1. + (h21(id)-.5)*.09*near;
          diffuseColor.rgb *= 1. - .16*j*near;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*.60, big);
        } else if (k == 5) {
          vec2 q = vec2(uv.x/.95, uv.y/.42); q.x += .5*mod(floor(q.y),2.);
          vec2 id = floor(q); vec2 f = abs(fract(q)-.5);
          diffuseColor.rgb *= 1. + (h21(id)-.5)*.20;
          diffuseColor.rgb *= 1. - .22*near*max(step(.475,f.x),step(.45,f.y));
        } else if (k == 6) {
          float n = vnoise(vWP.xz*.55)+.5*vnoise(vWP.xz*2.1);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.22,1.10,.82), smoothstep(.78,.84,n));
          vec2 q=vWP.xz*vec2(3.,5.); vec2 id=floor(q);
          diffuseColor.rgb *= 1. - near*.05*step(.93,h21(id));
        } else if (k == 7) {
          float n = vnoise(uv*2.6+vWP.y);
          diffuseColor.rgb *= 1. + .16*(step(.56,n)-.4);
        } else if (k == 8) {
          diffuseColor.rgb *= 1. + near*.07*(step(.86,h21(floor(vWP.xz*7.)))-.1);
        } else if (k == 9) {
          float u = an.x > an.z ? vWP.z : vWP.x;
          diffuseColor.rgb *= 1. - .18*near*step(.80,fract(u/.42));
          diffuseColor.rgb *= 1. + .09*(h21(floor(vec2(u/.42,vWP.y/.35)))-.5);
        } else if (k == 10) {
          vec2 q = vWP.xz/vec2(.5,.26); q.x += .5*mod(floor(q.y),2.); vec2 f=fract(q);
          diffuseColor.rgb *= 1. + (h21(floor(q))-.5)*.16*near - .16*near*max(step(f.x,.06),step(f.y,.11));
        }`)
      .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', `
        vec3 A = diffuseColor.rgb;
        float up = vWN.y;
        vec3 lit = A * mix(vec3(1.10,1.0,.86), vec3(1.30,.82,.50), uDusk) * mix(.88,1.04,saturate(gNL));
        vec3 shd = A * mix(vec3(.37,.345,.44), vec3(.31,.37,.47), saturate(up)) * (1. + .16*vWN.x - .10*vWN.z);
        shd = shd * mix(vec3(1.), vec3(1.02,.80,1.04), uDusk) + vec3(.006,.010,.022);
        if (k == 7) { lit = A*vec3(1.12,1.04,.72); shd = A*vec3(.26,.43,.47)+vec3(.0,.006,.012); lit *= mix(vec3(1.), vec3(1.22,.84,.62), uDusk); shd *= mix(vec3(1.), vec3(1.05,.74,.95), uDusk); }
        vec3 outgoingLight = mix(shd, lit, gMask);
        ${sign ? 'outgoingLight = mix(A*.80, A*1.06, gMask);' : ''}
        if (glassK > .5) {
          outgoingLight = mix(A*.62, A*1.12, gMask);
          // at dusk the panes mirror a pink sky; some rooms still have their lights on, coming on one after another
          float room = fract(vKind+.25)*2.; // set per pane in Builder.quad
          vec3 sky = mix(vec3(.30,.26,.42), vec3(.95,.52,.34), gMask*.7 + .25*smoothstep(.4,.6,vnoise(uv*.35)));
          vec3 lamp = vec3(1.,.70,.33) * (.80 + .20*vnoise(uv*1.7));
          outgoingLight = mix(outgoingLight, mix(outgoingLight*.55, sky, .55), uDusk);
          outgoingLight = mix(outgoingLight, lamp, step(room,.86)*step(.5,room)*smoothstep(room*.9, room*.9+.12, uDusk));
        }
        if (k == 12) outgoingLight = mix(outgoingLight, vec3(1.,.82,.52), smoothstep(.45,.8,uDusk));
        `)
      .replace('#include <fog_fragment>', '')
      .replace('#include <opaque_fragment>', `
        ${fade ? `float dd = length(vViewPosition); if (dd < 2.2 && h21(floor(gl_FragCoord.xy*.5)) > (dd-.8)/1.4) discard;` : ''}
        vec3 vdir = normalize(vWP - cameraPosition);
        float fogF = 1. - exp(-max(dist-30.,0.)*.0021);
        vec3 fogC = mix(uFog, uFogWarm, pow(saturate(dot(vdir,uSun)),3.)*.8);
        outgoingLight = mix(outgoingLight, fogC, fogF*.86);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `paint${wind}${fade}${sign}`;
  return m;
}

/** Depth material whose vertices sway like the visible ones would be overkill; shadows stay still, as in a painting. */

export function skyMaterial(cloudTex) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
    uniforms: { ...shared, uClouds: { value: cloudTex } },
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 vD; uniform sampler2D uClouds; uniform float uTime, uDusk; uniform vec3 uSun; ${NOISE}
      // noise that repeats every n cells sideways, so the sky closes up due west where the azimuth jumps from one end to the other
      float ring(vec2 p, float n){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); float a=mod(i.x,n), b=mod(i.x+1.,n);
        return mix(mix(h21(vec2(a,i.y)),h21(vec2(b,i.y)),f.x),mix(h21(vec2(a,i.y+1.)),h21(vec2(b,i.y+1.)),f.x),f.y); }
      vec2 slope(vec2 g){ return vec2(g.x - floor(g.x+.5), g.y); }
      void main(){
        vec3 d = normalize(vD); float el = asin(clamp(d.y,-1.,1.)); float az = atan(d.z,d.x);
        float e = clamp(el/1.2,0.,1.);
        vec3 top=vec3(.040,.225,.60), mid=vec3(.135,.46,.83), low=vec3(.62,.83,.90);
        float toSun = max(dot(d,uSun),0.), west = .5 + .5*dot(normalize(d.xz+1e-4), normalize(uSun.xz));
        top = mix(top, vec3(.075,.115,.34), uDusk); mid = mix(mid, mix(vec3(.25,.22,.47), vec3(.66,.33,.36), west), uDusk); low = mix(low, mix(vec3(.60,.36,.46), vec3(1.,.56,.24), west), uDusk);
        vec3 c = mix(low, mid, smoothstep(0.,.30,e)); c = mix(c, top, smoothstep(.22,.95,e));
        c = mix(c, mix(vec3(1.,.86,.62), vec3(1.,.62,.28), uDusk), pow(toSun,5.)*.42*(1.-e*.5));
        c = mix(c, vec3(1.,.87,.60), uDusk*smoothstep(.9984,.9988,toSun + .0002*(vnoise(d.yz*90.)-.5)));
        c *= 1. + .035*(ring(vec2((az/6.2831853+.5)*44.,el*22.),44.)-.5);
        vec2 uv = vec2(az/6.2831853+.5 + uTime*.00035, el/1.15);
        vec2 w = vec2(ring(uv*vec2(160.,46.),160.)-.5, ring(uv*vec2(140.,60.)+9.,140.)-.5);
        uv += w*vec2(.0055,.016) + (vec2(ring(uv*vec2(620.,190.),620.),ring(uv*vec2(560.,210.)+4.,560.))-.5)*vec2(.0013,.005);
        vec2 gx = slope(dFdx(uv)), gy = slope(dFdy(uv)); // without the jump, which would pick the blurriest mip level along the seam
        if (el > 0.) { vec4 cl = textureGrad(uClouds, uv, gx, gy); vec3 cc = pow(cl.rgb/max(cl.a,.004), vec3(2.2)); cc *= mix(vec3(1.), mix(vec3(.62,.42,.58), vec3(1.05,.62,.42), west), uDusk); c = mix(c, cc, smoothstep(.02,.85,cl.a)); }
        if (el < .02) c = mix(mix(vec3(.62,.80,.86), vec3(.66,.42,.38), uDusk), c, smoothstep(-.10,.02,el));
        gl_FragColor = vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
}
