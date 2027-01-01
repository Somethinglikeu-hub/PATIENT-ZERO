// PATIENT ZERO demo: drawing engine.
// Flat toon colours + ink lines found from depth/normals, so everything looks hand-inked.
'use strict';
const V3 = THREE.Vector3, TAU = Math.PI * 2, rad = d => d * Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- textures: greyscale ink drawings, tinted by vertex colour ---------- */
function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.lineCap = 'round'; g.lineJoin = 'round';
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 16; t.encoding = THREE.sRGBEncoding; return t;
}
function stroke(g, pts, w, col) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
const INK = '#17140f';
function boards(g, w, h, n, r, gap = 5) {
  const bh = h / n;
  for (let i = 0; i < n; i++) {
    const y = i * bh, v = 205 + r() * 50 | 0;
    g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, w, bh);
    g.fillStyle = 'rgba(0,0,0,.20)'; g.fillRect(0, y + bh * .8, w, bh * .2);
    for (let k = 0; k < 7; k++) {
      let x = r() * w, yy = y + 8 + r() * (bh - 16), pts = []; const len = 40 + r() * 150;
      for (let q = 0; q < 6; q++) pts.push([x + q * len / 5, yy + (r() - .5) * 4]);
      stroke(g, pts, 1 + r() * 2, `rgba(23,20,15,${.35 + r() * .45})`);
    }
    if (r() < .5) { const x = 30 + r() * (w - 60); g.strokeStyle = 'rgba(23,20,15,.7)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y + bh / 2, 9, 5, 0, 0, TAU); g.stroke(); }
    const jx = r() * w; stroke(g, [[jx, y], [jx + 2, y + bh]], 3, INK);
    stroke(g, [[0, y], [w * .3, y + (r() - .5) * 3], [w * .7, y + (r() - .5) * 3], [w, y]], gap, INK);
  }
}
const TEX = {};
function makeTextures() {
  const r = rng(7);
  TEX.wood = canvasTex(512, 512, (g, w, h) => boards(g, w, h, 6, r));
  TEX.floor = canvasTex(512, 512, (g, w, h) => { g.translate(w, 0); g.rotate(Math.PI / 2); boards(g, h, w, 5, r, 4); });
  TEX.shingle = canvasTex(512, 512, (g, w, h) => {
    const rows = 8, rh = h / rows;
    for (let j = 0; j < rows; j++) for (let i = -1; i < 8; i++) {
      const sw = w / 7, x = i * sw + (j % 2) * sw / 2, v = 175 + r() * 80 | 0, y = j * rh;
      g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, sw, rh);
      g.strokeStyle = INK; g.lineWidth = 3.4; const d = r() * 7;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1, y + rh - d); g.lineTo(x + sw, y + rh - d - (r() - .5) * 5); g.stroke();
      if (r() < .6) stroke(g, [[x + sw * r(), y + 8], [x + sw * r(), y + rh * .7]], 1.4, 'rgba(23,20,15,.5)');
    }
  });
  TEX.concrete = canvasTex(512, 512, (g, w, h) => {
    for (let i = 0; i < 24; i++) { g.fillStyle = `rgba(0,0,0,${r() * .055})`; g.beginPath(); g.ellipse(r() * w, r() * h, 30 + r() * 90, 20 + r() * 60, r() * 3, 0, TAU); g.fill(); }
    g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(0, 0, w, h); stroke(g, [[0, h / 2], [w, h / 2 + 1]], 2.4, INK); stroke(g, [[w / 2, 0], [w / 2, h / 2]], 2.4, INK); stroke(g, [[w * .25, h / 2], [w * .25, h]], 2.4, INK);
    for (const [x, y] of [[20, 20], [236, 20], [276, 20], [492, 20], [20, 280], [492, 280], [150, 280], [20, 236], [492, 236]]) { g.fillStyle = INK; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); }
    for (let k = 0; k < 7; k++) { let x = r() * w, y = r() * h, a = r() * TAU, p = [[x, y]]; for (let q = 0; q < 6; q++) { a += (r() - .5) * 1.5; x += Math.cos(a) * 18; y += Math.sin(a) * 18; p.push([x, y]); } stroke(g, p, 1.3 + r() * 1.4, 'rgba(23,20,15,.75)'); }
    for (let k = 0; k < 36; k++) { const x = r() * w, y = r() * h; stroke(g, [[x, y], [x + 6 + r() * 20, y + r() * 3]], 1.4, 'rgba(23,20,15,.45)'); }
    for (let k = 0; k < 6; k++) { const x = r() * w; for (let q = 0; q < 4; q++) stroke(g, [[x + q * 6, 3], [x + q * 6, 24 + r() * 70]], 1.6, 'rgba(23,20,15,.28)'); }
  });
  TEX.metal = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, h * .55, w, h * .45);
    g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) for (const y of [18, h - 18]) { g.fillStyle = INK; g.beginPath(); g.arc(28 + i * 57, y, 4.5, 0, TAU); g.fill(); }
    for (let k = 0; k < 30; k++) { const x = r() * w, y = r() * h, l = 8 + r() * 40; stroke(g, [[x, y], [x + l, y - l * .5]], 1.2, `rgba(23,20,15,${r() * .55})`); }
    for (let k = 0; k < 8; k++) { g.fillStyle = `rgba(90,40,10,${.1 + r() * .2})`; g.beginPath(); g.ellipse(r() * w, r() * h, 8 + r() * 26, 6 + r() * 14, r() * 3, 0, TAU); g.fill(); }
  });
  TEX.brick = canvasTex(512, 512, (g, w, h) => {
    for (let j = 0; j < 10; j++) for (let i = -1; i < 6; i++) { const bw = w / 5, bh = h / 10, x = i * bw + (j % 2) * bw / 2, v = 170 + r() * 85 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, j * bh, bw, bh); g.strokeStyle = INK; g.lineWidth = 3.4; g.strokeRect(x, j * bh, bw, bh); }
  });
  TEX.grate = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#8f8f8f'; g.fillRect(0, 0, w, h);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { g.fillStyle = INK; g.beginPath(); g.ellipse(i * 64 + 16 + (j % 2) * 32, j * 32 + 16, 20, 7, 0, 0, TAU); g.fill(); }
  });
  TEX.leaf = canvasTex(256, 256, (g, w, h) => {
    for (let k = 0; k < 90; k++) { const x = r() * w, y = r() * h, s = 9 + r() * 12; g.fillStyle = `rgba(0,0,0,${r() * .16})`; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); g.strokeStyle = 'rgba(23,20,15,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, s, .2, 2.6); g.stroke(); }
  });
  TEX.bark = canvasTex(256, 256, (g, w, h) => {
    for (let k = 0; k < 60; k++) { let x = r() * w, y = r() * h, p = []; for (let q = 0; q < 5; q++) p.push([x + (r() - .5) * 7, y + q * 18]); stroke(g, p, 1.4 + r() * 2.2, `rgba(23,20,15,${.4 + r() * .5})`); }
  });
  TEX.cloth = canvasTex(256, 256, (g, w, h) => {
    for (let k = 0; k < 16; k++) { const x = r() * w, y = r() * h, l = 30 + r() * 60; g.strokeStyle = 'rgba(23,20,15,.6)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + 16, x + l, y - 4); g.stroke(); }
  });
}

/* ---------- materials ---------- */
const MATS = {}, HOLE = { value: new THREE.Vector4(0, 0, 1, 0) }, WIND = { value: 0 };
let toonRamp;
function makeMaterials() {
  toonRamp = new THREE.DataTexture(new Uint8Array([70, 70, 70, 158, 158, 158, 255, 255, 255, 255, 255, 255]), 4, 1, THREE.RGBFormat);
  toonRamp.minFilter = toonRamp.magFilter = THREE.NearestFilter; toonRamp.needsUpdate = true;
  const mk = (map, o = {}) => new THREE.MeshToonMaterial(Object.assign({ vertexColors: true, gradientMap: toonRamp, map: map || null }, o));
  MATS.flat = mk(null); MATS.flat2 = mk(null, { side: THREE.DoubleSide });
  for (const k in TEX) MATS[k] = mk(TEX[k]);
  MATS.leaf.side = MATS.cloth.side = THREE.DoubleSide; for (const [k, t] of [['concrete'], ['metal'], ['wood'], ['floor', 'wood'], ['shingle'], ['brick'], ['flat'], ['grate', 'metal'], ['cloth']]) GRIT(MATS[k], t || k);
  // trees: a soft window opens in whatever stands between the camera and the hero
  for (const [k, src] of [['tleaf', 'leaf'], ['tbark', 'bark']]) { const m = MATS[k] = MATS[src].clone(); m.onBeforeCompile = s => { s.uniforms.hole = HOLE; s.uniforms.windT = WIND; s.vertexShader = 'uniform float windT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
 { vec4 o=modelMatrix*vec4(0.,0.,0.,1.); float h=max(0.,transformed.y-.6), g=sin(windT*.9+o.x*.21+o.z*.13)+.4*sin(windT*2.3+o.x); transformed.x+=g*h*.016; transformed.z+=g*h*.008; }`); s.fragmentShader = 'uniform vec4 hole;\nfloat bay(vec2 p){ p=floor(mod(p,4.)); vec4 r=p.y<1.?vec4(0.,8.,2.,10.):p.y<2.?vec4(12.,4.,14.,6.):p.y<3.?vec4(3.,11.,1.,9.):vec4(15.,7.,13.,5.); return ((p.x<1.?r.x:p.x<2.?r.y:p.x<3.?r.z:r.w)+.5)/16.; }\n' + s.fragmentShader.replace('void main() {', `void main() { float hk=1.; if(hole.w>0. && vViewPosition.z<hole.w-1.2){ vec2 q=(gl_FragCoord.xy-hole.xy)/hole.z; hk=min(smoothstep(.62,1.25,length(q)),smoothstep(.3,.5,vViewPosition.z/hole.w)); if(hk<bay(gl_FragCoord.xy)) discard; }`).replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'gl_FragColor = vec4( outgoingLight, hk<.99?.5:diffuseColor.a );'); }; }
  MATS.glow = new THREE.MeshBasicMaterial({ vertexColors: true }); MATS.paint = GRIT(mk(null, { side: THREE.DoubleSide }), 'paint'); MATS.glass = GRIT(mk(null, { side: THREE.DoubleSide }), 'glass');
}
const UVSCALE = { wood: .42, floor: .42, shingle: .55, concrete: .3, metal: .45, brick: .7, grate: .7, leaf: .6, bark: .5, tleaf: .6, tbark: .5, cloth: 1.1 };

/* ---------- builder: collects shapes, merges them per material ---------- */
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color();
class Builder {
  constructor() { this.b = {}; this.base = new THREE.Matrix4(); this.tops = []; this.sides = []; }
  at(x, y, z, ry = 0, s = 1) { this.base.compose(new V3(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), new V3(s, s, s)); return this; }
  add(geo, mat, col, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    _m.compose(new V3(...p), _q.setFromEuler(_e.set(...r)), new V3(...s)); _m.premultiply(this.base);
    g.applyMatrix4(_m);
    const o = this.b[mat] || (this.b[mat] = { p: [], n: [], u: [], c: [] });
    const P = g.attributes.position.array, N = g.attributes.normal.array; _c.set(col).convertSRGBToLinear();
    const k = UVSCALE[mat] || 1;
    for (let i = 0; i < P.length; i += 9) {
      const nx = Math.abs(N[i] + N[i + 3] + N[i + 6]), ny = Math.abs(N[i + 1] + N[i + 4] + N[i + 7]), nz = Math.abs(N[i + 2] + N[i + 5] + N[i + 8]);
      for (let j = i; j < i + 9; j += 3) {
        const x = P[j], y = P[j + 1], z = P[j + 2]; o.p.push(x, y, z); o.n.push(N[j], N[j + 1], N[j + 2]); o.c.push(_c.r, _c.g, _c.b);
        if (ny > nx && ny > nz) o.u.push(x * k, -z * k); else if (nx > nz) o.u.push(z * k, y * k); else o.u.push(x * k, y * k);
      }
    }
    g.dispose(); return this;
  }
  box(w, h, d, mat, col, p, r) { if (w > 3.4 && d > 3.4 && !r && p && !this.plain && p[1] + h / 2 > 3.1 && (mat === 'concrete' || mat === 'metal' || mat === 'shingle' || mat === 'brick')) { const e = this.base.elements; if (e[12] === 0 && e[14] === 0 && e[0] === 1) { const q = { x0: p[0] - w / 2, x1: p[0] + w / 2, z0: p[2] - d / 2, z1: p[2] + d / 2, y0: p[1] - h / 2, y1: p[1] + h / 2, mat, col }; if (w > 4 && d > 4) this.tops.push(q); if (h > 2.2 && mat !== 'metal') this.sides.push(q); } }
    return this.add(new THREE.BoxGeometry(w, h, d), mat, col, p, r); }
  cyl(r1, r2, h, mat, col, p, r, seg = 12) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), mat, col, p, r); }
  ball(rr, mat, col, p, s = [1, 1, 1], r = [0, 0, 0]) { if (mat === 'leaf' && rr > .19) return this.add(leafLump(rr, p[0] * 7.3 + p[1] * 3.1 + p[2] * 5.7), mat, col, p, r, s); const n = rr < .03 ? 6 : rr < .08 ? 8 : rr < .16 ? 12 : 16; return this.add(new THREE.SphereGeometry(rr, n, Math.ceil(n * .7)), mat, col, p, r, s); }
  ring(R, t, mat, col, p, r = [Math.PI / 2, 0, 0], arc = TAU) { return this.add(new THREE.TorusGeometry(R, t, t < .05 ? 5 : 8, R < .5 ? 20 : 40, arc), mat, col, p, r); }
  tube(pts, t, mat, col, seg = 24) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => new V3(...a)), false, 'catmullrom', .25), seg, t, 7), mat, col); }
  rbox(w, h, d, rr, mat, col, p, r) {
    const s = new THREE.Shape(), a = w / 2 - rr, b = h / 2 - rr;
    s.absarc(a, b, rr, 0, Math.PI / 2); s.absarc(-a, b, rr, Math.PI / 2, Math.PI); s.absarc(-a, -b, rr, Math.PI, Math.PI * 1.5); s.absarc(a, -b, rr, Math.PI * 1.5, TAU);
    const bev = Math.min(rr * .5, d * .2), g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * bev, bevelThickness: bev, bevelSize: bev * .6, bevelSegments: w * h > .5 ? 2 : 1, curveSegments: w * h > .5 ? 5 : 3 }); g.translate(0, 0, -d / 2 + bev);
    return this.add(g, mat, col, p, r);
  }
  done(shadow = true) {
    if (this.tops.length) { const t = this.tops, s = this.sides; this.tops = []; this.sides = []; this.plain = true; if (!matchMedia('(prefers-contrast: more)').matches) { dressTops(this, t); dressWalls(this, s); } this.plain = false; }
    const G = new THREE.Group();
    for (const k in this.b) {
      const o = this.b[k], g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
      g.setAttribute('position', f(o.p, 3)); g.setAttribute('normal', f(o.n, 3)); g.setAttribute('uv', f(o.u, 2)); g.setAttribute('color', f(o.c, 3));
      const m = new THREE.Mesh(g, MATS[k]); m.castShadow = shadow && k !== 'glow'; m.receiveShadow = k !== 'glow'; G.add(m);
    }
    this.b = {}; return G;
  }
}

/* ---------- labels drawn as textures (signs, posters) ---------- */
function sign(w, h, draw) {
  const k = 160, t = canvasTex(Math.round(w * k), Math.round(h * k), draw, false);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshToonMaterial({ map: t, gradientMap: toonRamp, side: THREE.DoubleSide }));
  m.receiveShadow = true; return m;
}
function signText(bg, fg, lines, icon) {
  return (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = INK; g.lineWidth = 7; g.strokeRect(3, 3, w - 6, h - 6);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const fh = h / (lines.length + .5);
    lines.forEach((t, i) => { g.font = `700 ${fh * .86}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.fillText(t, w / 2 + (icon ? h * .25 : 0), fh * (i + .8), w * (icon ? .6 : .88)); });
    if (icon) { const s = h * .32, x = h * .45, y = h * .56; g.strokeStyle = fg; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s, y + s * .7); g.lineTo(x - s, y + s * .7); g.closePath(); g.stroke(); g.fillRect(x - 4, y - s * .4, 8, s * .55); g.fillRect(x - 4, y + s * .3, 8, 8); }
  };
}

/* ---------- renderer: one scene pass, ink drawn from its depth, then edge smoothing at native resolution ---------- */
const quadVert = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
// four bilinear shadow taps instead of seventeen: crisper and far cheaper on integrated graphics
{ const C = THREE.ShaderChunk, k = 'shadowmap_pars_fragment', a = C[k].indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = C[k].indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'); if (a > 0 && b > a) C[k] = C[k].slice(0, a) + `#if defined( SHADOWMAP_TYPE_PCF )
  vec2 sz=shadowMapSize, tx=1./sz, sp=shadowCoord.xy*sz-.5, sf=fract(sp), su=(floor(sp)+.5)*tx; float z=shadowCoord.z;
  shadow=mix(mix(texture2DCompare(shadowMap,su,z),texture2DCompare(shadowMap,su+vec2(tx.x,0.),z),sf.x),mix(texture2DCompare(shadowMap,su+vec2(0.,tx.y),z),texture2DCompare(shadowMap,su+tx,z),sf.x),sf.y);
  shadow=smoothstep(.2,.8,shadow);
` + C[k].slice(b); }
/* opacity below 1 on a solid material means: do not ink this (grass, light strips) */
const noInk = m => { m.material.opacity = .5; return m; };
class InkRenderer {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setPixelRatio(1); r.autoClear = true;
    this.quality = 1; this.weak = false; this.gpu = '';
    try { const g = r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); this.gpu = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; this.weak = /intel|swiftshader|mali|adreno|powervr|xclipse|videocore|apple gpu/i.test(this.gpu); } catch (e) { } this.phone = matchMedia('(hover:none) and (pointer:coarse)').matches; if (this.phone) this.weak = true; if (this.weak) r.shadowMap.type = THREE.BasicShadowMap; // hard edges cost a third
    this.col = new THREE.WebGLRenderTarget(4, 4); this.col.texture.encoding = THREE.sRGBEncoding; this.col.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.mid = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    const V = v => ({ value: v });
    this.u = { tC: V(this.col.texture), tD: V(this.col.depthTexture), px: V(new THREE.Vector2()), pa: V(new THREE.Vector2()), nf: V(new THREE.Vector2()), lw: V(1), far: V(60), fogC: V(new THREE.Color()), grade: V(new THREE.Vector3(1,1,1)), midnight: V(0), vig: V(.3), hurt: V(0), hurtD: V(new THREE.Vector2()), sick: V(0), focus: V(0), memo: V(0), time: V(0), ink: V(new THREE.Color(.075, .065, .05)) };
    const quad = (u, f) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: quadVert, fragmentShader: f, depthTest: false, depthWrite: false })); m.frustumCulled = false; const s = new THREE.Scene(); s.add(m); return s; };
    this.inkS = quad(this.u, `
      varying vec2 vUv; uniform sampler2D tC,tD; uniform vec2 px,pa,nf; uniform float lw,far,vig,hurt,sick,focus,memo,time; uniform vec3 fogC,ink,grade; uniform float midnight; uniform vec2 hurtD;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float iz(vec2 u){ return nf.x-texture2D(tD,u).x*nf.y; } // 1/z: linear across any flat surface, so only real edges bend it
      float bend(float a,float c,float b,float s){ return abs(atan((b-c)/(c*s))-atan((c-a)/(c*s))); }
      void main(){
        vec2 u=vUv; u.x+=sick*sin(u.y*14.+time*2.)*.004; vec2 p=vUv/px;
        float w=max(1.,floor(lw*(.75+.8*n(p/lw*.03+9.))+.5)); vec2 a=vec2(px.x*w,0.),b=vec2(0.,px.y*w);
        float c=max(iz(u),1e-4),l=iz(u-a),r=iz(u+a),d=iz(u-b),t=iz(u+b); vec4 col=texture2D(tC,u);
        float solid=step(.8,min(col.a,min(min(texture2D(tC,u-a).a,texture2D(tC,u+a).a),min(texture2D(tC,u-b).a,texture2D(tC,u+b).a))));
        float e=smoothstep(.62,1.0,max(bend(l,c,r,pa.x*w),bend(d,c,t,pa.y*w)))*solid; vec2 br=step(px*(w+1.),u)*step(px*(w+1.),1.-u); e*=br.x*br.y;
        float z=1./max(c,max(max(l,r),max(d,t))); vec3 k=col.rgb;
        float f=clamp((z-far*.5)/(far*.5),0.,1.); k=mix(k,mix(ink,fogC,f),e*(1.-f)*.96);
        float g=dot(k,vec3(.3,.59,.11)); k=mix(vec3(g),k,1.08-sick*.55-focus*.6);
        // Preserve lanterns and the red scarf in the blue night grade.
        float warm = smoothstep(.035,.19,k.r-k.b), tell = smoothstep(.2,.3,min(k.g,k.b)-k.r)*(1.-smoothstep(.04,.09,abs(k.g-k.b))); warm = max(warm,tell); // the cyan counter cue keeps its colour
        vec3 moon = mix(k,vec3(g),.48)*vec3(.56,.79,1.14)+vec3(.006,.017,.043);
        k = mix(k,moon,midnight*(1.-warm))*mix(grade,vec3(1.),tell);
        k*=.985+.03*n(p/lw*.09);
        vec2 q=vUv-.5; float v=dot(q,q); k*=1.-vig*smoothstep(.12,.62,v);
        
        if(hurt>0.){ // a thin red shade on the rim, a little stronger on the side the blow came from
          vec2 e=min(vUv,1.-vUv)*vec2(px.y/px.x,1.); e=1.-smoothstep(0.,.15,e); float s=1.-(1.-e.x)*(1.-e.y);
          float from=length(hurtD)>.5?.4+.6*smoothstep(-.15,.75,dot(normalize(q+1e-4),hurtD)):.7; k=mix(k,vec3(.52,.04,.05),hurt*s*s*from*.72); }
        k=mix(k,vec3(.32,.38,.2),sick*smoothstep(.12,.6,v)*.7); k=mix(k,k*vec3(.75,.95,1.15),focus*.7);
        if(memo>0.){ float y=dot(k,vec3(.3,.59,.11)); vec3 m=mix(vec3(y),k,.42)*vec3(1.12,.99,.78)+vec3(.05,.03,0.); m*=.95+.09*n(p*.55+floor(time*11.)*7.); m=mix(m,vec3(.96,.9,.76),smoothstep(.16,.5,v)*.75); k=mix(k,m,min(memo,1.)); k=mix(k,vec3(1.,.96,.86),clamp(memo-1.,0.,1.)); }
        gl_FragColor=vec4(k,1.);
      }`);
    this.fu = { t: V(this.mid.texture), px: V(new THREE.Vector2()), sharp: V(.25) };
    this.outS = quad(this.fu, `
      varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float sharp; const vec3 L=vec3(.299,.587,.114);
      void main(){
        vec3 m=texture2D(t,vUv).rgb,a=texture2D(t,vUv+vec2(-1.,-1.)*px).rgb,b=texture2D(t,vUv+vec2(1.,-1.)*px).rgb,c=texture2D(t,vUv+vec2(-1.,1.)*px).rgb,d=texture2D(t,vUv+px).rgb;
        float lm=dot(m,L),la=dot(a,L),lb=dot(b,L),lc=dot(c,L),ld=dot(d,L),lo=min(lm,min(min(la,lb),min(lc,ld))),hi=max(lm,max(max(la,lb),max(lc,ld)));
        vec2 dir=vec2(-((la+lb)-(lc+ld)),(la+lc)-(lb+ld)); float rd=max((la+lb+lc+ld)*.03,.0078); dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+rd),-6.,6.)*px;
        vec3 A=.5*(texture2D(t,vUv+dir*(-1./6.)).rgb+texture2D(t,vUv+dir*(1./6.)).rgb),B=A*.5+.25*(texture2D(t,vUv-dir*.5).rgb+texture2D(t,vUv+dir*.5).rgb); float lB=dot(B,L);
        vec3 k=(lB<lo||lB>hi)?A:B; k=(hi-lo)<.09?m:k;
        k+=(m-(a+b+c+d)*.25)*sharp*(1.-smoothstep(.25,.6,hi-lo)); gl_FragColor=vec4(k,1.);
      }`);
    this.qc = new THREE.Camera();
  }
  size(w, h, dpr) {
    this.r.setSize(Math.round(w * dpr), Math.round(h * dpr), false); const n = w * h * dpr * dpr;
    // native pixels by default; strong cards draw more and scale down, very large windows on weak cards draw a little less
    const ss = this.ss || clamp(Math.sqrt((this.phone ? 1.25e6 : this.weak ? 2.3e6 : 6e6) / n), .5, this.weak ? 1 : 1.5) * this.quality, W = Math.round(w * dpr * ss), H = Math.round(h * dpr * ss);
    this.col.setSize(W, H); this.mid.setSize(W, H); this.u.px.value.set(1 / W, 1 / H); this.fu.px.value.set(1 / W, 1 / H); this.fu.sharp.value = ss < .97 ? .55 : .3; this.scale = ss;
    this.u.lw.value = Math.max(1, H / 1000 * (h < 520 ? 1.4 : 1));
  }
  render(scene, cam) {
    const r = this.r, u = this.u, t = Math.tan(cam.fov * Math.PI / 360); u.pa.value.set(2 * t * cam.aspect / this.col.width, 2 * t / this.col.height); u.nf.value.set(1 / cam.near, 1 / cam.near - 1 / cam.far);
    this.n = (this.n || 0) + 1; r.shadowMap.autoUpdate = !this.weak || !!this.ss || this.n % 2 === 1 || this.last !== scene; this.last = scene; cam.layers.enableAll();
    r.setRenderTarget(this.col); r.render(scene, cam); r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.mid); r.render(this.inkS, this.qc); r.setRenderTarget(null); r.render(this.outS, this.qc);
  }
}
