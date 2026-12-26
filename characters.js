// PATIENT ZERO demo: the hero and the mutants.
// Bodies are lofted (ring by ring) and sculpted, then every limb becomes one mesh with one shared texture sheet.
'use strict';
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

/* rings: [y, rx, rz, ox, oz, squareness]. mod(angle, t) scales the radius: folds, muscle, torn hems */
function loft(rings, o = {}) {
  const seg = o.seg || 14, sub = o.sub || 3, R = rings[0][0] > rings[rings.length - 1][0] ? rings.slice().reverse() : rings, n = (R.length - 1) * sub, v = [], ix = [];
  const at = (i, k, d) => { const r = R[clamp(i, 0, R.length - 1)][k]; return r === undefined ? d : r; };
  for (let i = 0; i <= n; i++) {
    const s = Math.min(R.length - 2, i / sub | 0), t = i / sub - s, g = (k, d) => cr(at(s - 1, k, d), at(s, k, d), at(s + 1, k, d), at(s + 2, k, d), t), y = g(0), rx = Math.max(.001, g(1)), rz = Math.max(.001, g(2)), ox = g(3, 0), oz = g(4, 0), sq = g(5, 2);
    for (let j = 0; j < seg; j++) { const a = j / seg * TAU, S = Math.sin(a), C = Math.cos(a), m = o.mod ? o.mod(a, i / n) : 1; v.push(ox + Math.sign(S) * Math.pow(Math.abs(S), 2 / sq) * rx * m, y + (o.dy ? o.dy(a, i / n) : 0), oz + Math.sign(C) * Math.pow(Math.abs(C), 2 / sq) * rz * m); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = b + seg, d = a + seg; ix.push(a, b, c, a, c, d); }
  if (!o.open) for (const [e, f] of [[0, 1], [n, 0]]) { const c = v.length / 3, y = v[e * seg * 3 + 1]; let x = 0, z = 0; for (let j = 0; j < seg; j++) { x += v[(e * seg + j) * 3]; z += v[(e * seg + j) * 3 + 2]; } v.push(x / seg, y, z / seg); for (let j = 0; j < seg; j++) { const a = e * seg + j, b = e * seg + (j + 1) % seg; f ? ix.push(c, b, a) : ix.push(c, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
/* tapered tube along points: fingers, claws, hair clumps, tendons */
function taper(pts, radii, seg = 8, rad = 6) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), g = new THREE.TubeGeometry(c, seg, 1, rad), P = g.attributes.position, q = new V3();
  for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, q); const f = i / seg * (radii.length - 1), k = Math.min(radii.length - 2, f | 0), r = lerp(radii[k], radii[k + 1], f - k); for (let j = 0; j <= rad; j++) { const n = i * (rad + 1) + j; P.setXYZ(n, q.x + (P.getX(n) - q.x) * r, q.y + (P.getY(n) - q.y) * r, q.z + (P.getZ(n) - q.z) * r); } }
  return g;
}
/* a sphere pushed in and out by soft dents: [x, y, z, width, amount] in unit-sphere directions */
function sculpt(rx, ry, rz, dents, w = 26, h = 20) {
  const g = new THREE.SphereGeometry(1, w, h), P = g.attributes.position, uv = []; const D = dents.map(d => { const l = Math.hypot(d[0], d[1], d[2]); return [d[0] / l, d[1] / l, d[2] / l, d[3], d[4]]; });
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let k = 1; for (const d of D) { const q = (x - d[0]) ** 2 + (y - d[1]) ** 2 + (z - d[2]) ** 2; k += d[4] * Math.exp(-q / (d[3] * d[3])); } P.setXYZ(i, x * rx * k, y * ry * k, z * rz * k); }
  g.computeVertexNormals(); return g;
}
/* flat shape laid on a curved body: collar, pockets, patches */
function patch(pts, zf, eps = .006) { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); const g = new THREE.ExtrudeGeometry(s, { depth: eps, bevelEnabled: false }), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) + zf(P.getX(i), P.getY(i))); g.computeVertexNormals(); return g; }
/* torn strip of cloth hanging from its top edge */
function rag(w, l, r, bend = .1) {
  const R = 7, C = 4, v = [], ix = [], ph = r() * 9; for (let i = 0; i <= R; i++) for (let j = 0; j <= C; j++) { const t = i / R, u = j / C - .5, k = 1 - t * .45, tear = i === R ? r() * l * .32 : 0; v.push(u * w * k + Math.sin(t * 3 + ph) * w * .12, -l * t + tear, bend * t * t * l + Math.sin(u * 7 + ph) * .018 + Math.sin(t * 5 + ph) * .014); }
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { const a = i * (C + 1) + j, b = a + 1, c = a + C + 1, d = c + 1; ix.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

/* texture sheet, 2 x 2: cloth, hair, skin, hard things */
function makeCharSheet() {
  const r = rng(23), S = 512;
  return canvasTex(S * 2, S * 2, g => {
    const cell = (cx, cy, fn) => { g.save(); g.beginPath(); g.rect(cx * S, S - cy * S, S, S); g.clip(); g.translate(cx * S, S - cy * S); fn(); g.restore(); }, wrap = fn => { for (const x of [-S, 0, S]) for (const y of [-S, 0, S]) { g.save(); g.translate(x, y); fn(); g.restore(); } };
    const lines = (n, mk) => { for (let i = 0; i < n; i++) { const p = mk(); wrap(() => { g.strokeStyle = p.c; g.lineWidth = p.w; g.beginPath(); g.moveTo(p.a[0], p.a[1]); g.quadraticCurveTo(p.b[0], p.b[1], p.d[0], p.d[1]); g.stroke(); }); } }, ink = a => `rgba(23,18,12,${a})`;
    cell(0, 0, () => { // cloth: weave, creases, short hatching beside each crease
      lines(260, () => { const x = r() * S, y = r() * S, l = 6 + r() * 16; return { c: ink(.05 + r() * .09), w: 1.2, a: [x, y], b: [x + l / 2, y], d: [x + l, y + r() * 2] }; });
      lines(17, () => { const x = r() * S, y = r() * S, l = 50 + r() * 110, s = (r() - .35) * 60; return { c: ink(.6), w: 2.2 + r() * 1.6, a: [x, y], b: [x + l * .5, y + s], d: [x + l, y + s * .4] }; });
      for (let k = 0; k < 13; k++) { const x = r() * S, y = r() * S; let i = 0; lines(7, () => { const q = i++; return { c: ink(.34), w: 1.7, a: [x + q * 8, y + q * 2], b: [x + q * 8 + 6, y + 12 + q * 2], d: [x + q * 8 + 8, y + 26 + q * 2 - q] }; }); }
    });
    cell(1, 0, () => { g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(0, 0, S, S); // hair strands
      lines(150, () => { const x = r() * S, y = r() * S, l = 60 + r() * 150; return { c: ink(.25 + r() * .55), w: 1.2 + r() * 2.4, a: [x, y], b: [x + 8 - r() * 16, y + l * .5], d: [x + 14 - r() * 28, y + l] }; });
      lines(40, () => { const x = r() * S, y = r() * S, l = 40 + r() * 90; return { c: 'rgba(255,240,220,.35)', w: 2 + r() * 2, a: [x, y], b: [x + 4, y + l * .5], d: [x + 6 - r() * 12, y + l] }; }); });
    cell(0, 1, () => { // skin: sinew and pores
      for (let i = 0; i < 26; i++) { const x = r() * S, y = r() * S, q = 16 + r() * 40, a = r() * .06; wrap(() => { g.fillStyle = `rgba(60,10,20,${a})`; g.beginPath(); g.ellipse(x, y, q, q * .6, 1, 0, TAU); g.fill(); }); }
      lines(34, () => { const x = r() * S, y = r() * S, l = 40 + r() * 90; return { c: ink(.22 + r() * .3), w: 1.4 + r() * 1.2, a: [x, y], b: [x + 14 - r() * 28, y + l * .5], d: [x + 8 - r() * 16, y + l] }; });
      lines(60, () => { const x = r() * S, y = r() * S; return { c: ink(.3), w: 1.6, a: [x, y], b: [x + 3, y + 1], d: [x + 6, y + 2] }; }); });
    cell(1, 1, () => { // bone, leather, metal: chips and cracks
      lines(60, () => { const x = r() * S, y = r() * S, l = 8 + r() * 34; return { c: ink(.14 + r() * .25), w: 1.4, a: [x, y], b: [x + l * .5, y - l * .2], d: [x + l, y - l * .5] }; });
      for (let k = 0; k < 5; k++) { let x = r() * S, y = r() * S, a = r() * TAU; for (let q = 0; q < 5; q++) { const nx = x + Math.cos(a) * 26, ny = y + Math.sin(a) * 26, X = x, Y = y; wrap(() => stroke(g, [[X, Y], [nx, ny]], 1.8, ink(.5))); x = nx; y = ny; a += (r() - .5) * 1.5; } } });
  }, false);
}
const TILES = { cloth: [0, 1.7], hair: [1, 3.2], skin: [2, 2.2], hard: [3, 2] };
let charMat;
function makeCharMaterial() {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonRamp, map: makeCharSheet(), side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
      float tl=floor((vUv.x+32.)/64.); vec2 cu=vec2(vUv.x-tl*64.,vUv.y), cell=vec2(mod(tl,2.),floor(tl*.5+.01));
      vec4 tx=texture2DGradEXT(map,(fract(cu)*.992+.004+cell)*.5,dFdx(vUv)*.5,dFdy(vUv)*.5); diffuseColor*=mapTexelToLinear(tx);`)
      .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `
      float lit=dot(reflectedLight.directDiffuse,vec3(.33))/(dot(diffuseColor.rgb,vec3(.33))+.004);
      float co=(cu.x+cu.y)*15., fw=fwidth(co), sh=1.-smoothstep(.10,.17,lit);
      outgoingLight*=1.-sh*.42*(1.-smoothstep(.16,.5,fw))*smoothstep(.30-fw,.30+fw,abs(fract(co)-.5));
      float rm=1.-abs(dot(normal,normalize(vViewPosition))); outgoingLight+=diffuseColor.rgb*smoothstep(.55,.68,rm)*smoothstep(-.1,.35,normal.y-normal.x*.6)*.55*(.25+lit);
      gl_FragColor = vec4( outgoingLight, diffuseColor.a );`);
  };
  charMat = m;
}
/* builder for characters: colour may be a function of the vertex, everything lands in one mesh */
class Body extends Builder {
  add(geo, tile, col, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
    const T = TILES[tile] || TILES.hard, g = geo.index ? geo.toNonIndexed() : geo.clone(), P0 = g.attributes.position.array.slice();
    _m.compose(new V3(...p), _q.setFromEuler(_e.set(...r)), new V3(...s)); g.applyMatrix4(_m); const o = this.b.c || (this.b.c = { p: [], n: [], u: [], c: [] }), P = g.attributes.position.array, N = g.attributes.normal.array, k = T[1], fn = typeof col === 'function'; if (!fn) _c.set(col).convertSRGBToLinear();
    for (let i = 0; i < P.length; i += 9) {
      const nx = Math.abs(N[i] + N[i + 3] + N[i + 6]), nz = Math.abs(N[i + 2] + N[i + 5] + N[i + 8]), ny = Math.abs(N[i + 1] + N[i + 4] + N[i + 7]);
      for (let j = i; j < i + 9; j += 3) { const x = P[j], y = P[j + 1], z = P[j + 2]; if (fn) _c.set(col(P0[j], P0[j + 1], P0[j + 2])).convertSRGBToLinear(); o.p.push(x, y, z); o.n.push(N[j], N[j + 1], N[j + 2]); o.c.push(_c.r, _c.g, _c.b); const U = ny > nx * 1.4 && ny > nz * 1.4 ? [x, z] : nx > nz ? [z, y] : [x, y]; o.u.push(U[0] * k + T[0] * 64, U[1] * k); }
    }
    g.dispose(); return this;
  }
  sph(r, t, c, p, s, rot) { const n = r < .02 ? 6 : r < .05 ? 9 : 14; return this.add(new THREE.SphereGeometry(r, n, Math.ceil(n * .7)), t, c, p, rot, s); }
  claw(pts, a, t, c, seg = 6) { return this.add(taper(pts, a, seg, 6), t, c); }
  mesh(mat) { const o = this.b.c, g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n); g.setAttribute('position', f(o.p, 3)); g.setAttribute('normal', f(o.n, 3)); g.setAttribute('uv', f(o.u, 2)); g.setAttribute('color', f(o.c, 3)); const m = new THREE.Mesh(g, mat || charMat); m.castShadow = m.receiveShadow = true; this.b = {}; return m; }
}
const mixHex = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), clamp(t, 0, 1)).getHexString();
const limb = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
/* poses are targets; every joint eases toward its target, so nothing snaps */
function settle(R, dt, rate) { const k = 1 - Math.exp(-rate * dt); for (const j of R.joints) { const q = j.userData.q || (j.userData.q = new V3(j.rotation.x, j.rotation.y, j.rotation.z)); q.x = lerp(q.x, j.rotation.x, k); q.y = lerp(q.y, j.rotation.y, k); q.z = lerp(q.z, j.rotation.z, k); j.rotation.set(q.x, q.y, q.z); } }

/* ================= HERO, after Image_09 ================= */
function makeHero() {
  const root = new THREE.Group(), R = { root }, sk = '#ecc9a8', skD = '#c79472', sh = '#8b683c', shD = '#6a4d2b', hair = '#54301f', beard = '#3a241b', lea = '#54301f', leaD = '#371f16', pack = '#526155', packD = '#3b483f', pant = '#75593a', pantD = '#574028', boot = '#352a22', brass = '#c9a24e';
  const r = rng(5), fold = (n, a) => (q, t) => 1 + a * Math.sin(q * 2 + t * n) * Math.sin(t * n * 1.7 + 1) + a * .6 * Math.sin(q * 5 - t * n * 1.3);
  const down = (top, bot, y0, y1) => (x, y) => mixHex(top, bot, (y - y0) / (y1 - y0));
  R.spin = limb(root, 0, .62, 0); R.hips = limb(R.spin, 0, .36, 0); R.torso = limb(R.hips, 0, .06, 0);
  let b = new Body();
  b.add(loft([[-.13, .1, .1], [-.09, .155, .118], [-.02, .172, .13], [.05, .165, .122], [.09, .158, .117]], { seg: 18, mod: fold(9, .02) }), 'cloth', pant);
  b.add(loft([[.05, .17, .128], [.055, .178, .135], [.115, .177, .134], [.12, .168, .126]], { seg: 20, sub: 1 }), 'hard', lea).rbox(.075, .066, .022, .012, 'hard', brass, [0, .085, .137]).box(.04, .034, .03, 'hard', leaD, [0, .085, .137]);
  for (const a of [-.9, .75, 2.2, -2.3]) b.box(.02, .085, .012, 'hard', leaD, [Math.sin(a) * .176, .085, Math.cos(a) * .134], [0, a, 0]);
  // pouch at the hip, canteen and rope at the back
  b.rbox(.105, .15, .07, .022, 'hard', lea, [.205, -.02, .035], [0, 1.35, .04]).rbox(.112, .07, .08, .018, 'hard', '#6a4030', [.21, .035, .037], [0, 1.35, .04]).sph(.011, 'hard', brass, [.248, .005, .045]);
  b.add(loft([[-.09, .035, .028], [-.075, .062, .036], [.03, .062, .036], [.05, .035, .025], [.075, .018, .018]], { seg: 12 }), 'hard', '#6d7d6c', [-.165, -.01, -.1], [.1, -.6, 0]).ring(.05, .014, 'cloth', '#b59a68', [.1, -.03, -.145], [0, .2, 0]).ring(.043, .013, 'cloth', '#a58a58', [.105, -.045, -.158], [0, .2, .3]);
  R.hips.add(b.mesh());

  /* torso: shirt */
  const TR = [[0, .155, .114], [.09, .162, .118], [.2, .186, .132, 0, .008], [.32, .213, .143, 0, .01], [.42, .212, .13], [.48, .165, .106, 0, -.006], [.525, .098, .082, 0, -.01], [.55, .07, .066, 0, -.008]];
  const zAt = (x, y) => { let i = 0; while (i < TR.length - 2 && TR[i + 1][0] < y) i++; const A = TR[i], B = TR[i + 1], t = clamp((y - A[0]) / (B[0] - A[0]), 0, 1), rx = lerp(A[1], B[1], t), rz = lerp(A[2], B[2], t), oz = lerp(A[4] || 0, B[4] || 0, t); return oz + rz * Math.sqrt(Math.max(.02, 1 - (x / rx) ** 2)); };
  b = new Body(); b.add(loft(TR, { seg: 22, mod: fold(11, .018) }), 'cloth', (x, y, z) => mixHex(shD, sh, .35 + y * 1.6));
  b.add(patch([[-.062, .52], [.062, .52], [.03, .42], [.004, .335], [-.012, .335], [-.034, .42]], (x, y) => zAt(x, y) + .004, .005), 'skin', sk).add(patch([[-.008, .4], [.008, .4], [.004, .345], [-.002, .345]], (x, y) => zAt(x, y) + .006, .005), 'hard', '#8a5a40');
  for (const s of [-1, 1]) { // collar, placket pockets with flaps
    b.add(patch(s > 0 ? [[.05, .528], [.108, .49], [.092, .405], [.034, .43]] : [[-.05, .528], [-.034, .43], [-.092, .405], [-.108, .49]], (x, y) => zAt(x, y) + .008, .012), 'cloth', '#9a7646');
    b.add(patch([[s * .1 - .045, .355], [s * .1 + .045, .355], [s * .1 + .045, .255], [s * .1, .24], [s * .1 - .045, .255]], (x, y) => zAt(x, y) + .002, .008), 'cloth', sh).add(patch([[s * .1 - .049, .362], [s * .1 + .049, .362], [s * .1 + .049, .325], [s * .1, .308], [s * .1 - .049, .325]], (x, y) => zAt(x, y) + .009, .009), 'cloth', shD).sph(.008, 'hard', '#e8dfc6', [s * .1, .322, zAt(s * .1, .322) + .02]);
  }
  b.add(patch([[-.016, .33], [.014, .33], [.016, .02], [-.014, .02]], (x, y) => zAt(x, y) + .001, .007), 'cloth', '#7d5d34'); for (let i = 0; i < 4; i++) b.sph(.009, 'hard', '#efe6cd', [0, .29 - i * .075, zAt(0, .29 - i * .075) + .012]);
  b.add(loft([[.5, .062, .062], [.56, .056, .058, 0, .004], [.63, .058, .062, 0, .012]], { seg: 14 }), 'skin', (x, y, z) => mixHex(sk, skD, z < 0 ? .5 : .15));
  // straps and the crossbody belt
  for (const s of [-1, 1]) { const pts = [[s * .12, .5, -.12], [s * .128, .53, -.02], [s * .135, .47, .095], [s * .14, .34, .148], [s * .15, .2, .135], [s * .185, .09, .02], [s * .16, .1, -.1]]; b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), 26, .02, 5), 'hard', lea).rbox(.052, .04, .014, .008, 'hard', brass, [s * .143, .3, .158], [0, s * .3, 0]); }
  b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.13, .5, .06], [-.08, .43, .142], [.02, .28, .166], [.12, .13, .125], [.185, .02, .05]].map(p => new V3(...p))), 24, .0125, 5), 'hard', '#734633');
  // backpack
  b.add(loft([[.03, .14, .075, 0, 0, 4], [.06, .165, .095, 0, 0, 4], [.24, .172, .105, 0, 0, 4], [.42, .16, .092, 0, 0, 4], [.455, .13, .07, 0, 0, 3]], { seg: 24, mod: fold(8, .012) }), 'cloth', down(packD, pack, .05, .3), [0, 0, -.225]).add(loft([[.36, .172, .104, 0, 0, 4], [.38, .18, .112, 0, 0, 4], [.45, .165, .1, 0, 0, 4], [.485, .11, .07, 0, 0, 3]], { seg: 24 }), 'cloth', '#5d6d60', [0, 0, -.225]);
  b.rbox(.2, .17, .06, .03, 'cloth', packD, [0, .16, -.342]).rbox(.21, .06, .07, .02, 'cloth', pack, [0, .235, -.343]); for (const s of [-1, 1]) b.rbox(.07, .19, .12, .025, 'cloth', packD, [s * .19, .17, -.23]).box(.022, .3, .012, 'hard', lea, [s * .07, .3, -.338], [.06, 0, 0]).rbox(.034, .034, .02, .006, 'hard', brass, [s * .07, .275, -.352]);
  b.add(loft([[-.19, .066, .066], [-.18, .073, .073], [.18, .073, .073], [.19, .066, .066]], { seg: 14, sub: 1, mod: fold(20, .03) }), 'cloth', '#8a5238', [0, .535, -.215], [0, 0, Math.PI / 2]).ring(.05, .012, 'cloth', '#5e3524', [.192, .535, -.215], [0, Math.PI / 2, 0]).ring(.026, .012, 'cloth', '#5e3524', [.192, .535, -.215], [0, Math.PI / 2, 0]);
  for (const s of [-1, 1]) b.ring(.078, .011, 'hard', leaD, [s * .1, .535, -.215], [0, Math.PI / 2, 0]);
  R.torso.add(b.mesh());

  /* head */
  R.head = limb(R.torso, 0, .625, .012); b = new Body();
  const skin = (x, y, z) => { const e = Math.min(Math.hypot(x - .042, y - .012, z - .1), Math.hypot(x + .042, y - .012, z - .1)); return mixHex(sk, e < .032 ? '#a8705a' : skD, e < .032 ? .75 * (1 - e / .032) + .15 : z < .02 ? .3 : 0); };
  b.add(sculpt(.102, .138, .118, [[.42, .08, .9, .2, -.13], [-.42, .08, .9, .2, -.13], [0, .3, .95, .26, .05], [.62, -.2, .72, .24, .055], [-.62, -.2, .72, .24, .055], [0, -.75, .7, .3, .1], [.9, -.5, .1, .4, -.08], [-.9, -.5, .1, .4, -.08], [0, .3, -1, .5, .07]], 28, 22), 'skin', skin, [0, .115, 0]);
  b.add(taper([[0, .158, .108], [0, .13, .125], [0, .1, .14], [0, .086, .128]], [.011, .012, .017, .012], 8, 7), 'skin', sk).sph(.0095, 'skin', skD, [.012, .09, .13]).sph(.0095, 'skin', skD, [-.012, .09, .13]);
  for (const s of [-1, 1]) {
    b.sph(.0165, 'hard', '#fbf6e8', [s * .041, .125, .0965], [1.2, .5, .6]).sph(.0078, 'hard', '#4a3526', [s * .04, .1245, .1052], [1, 1, .6]).sph(.004, 'hard', '#120d0a', [s * .04, .1245, .1098]);
    b.add(taper([[s * .06, .127, .092], [s * .041, .1345, .1085], [s * .021, .125, .105]], [.0045, .0075, .0045], 6, 5), 'skin', '#b98468').add(taper([[s * .06, .118, .092], [s * .042, .1085, .103], [s * .024, .115, .103]], [.002, .0042, .002], 6, 5), 'skin', '#a26c55');
    b.add(taper([[s * .014, .1425, .119], [s * .042, .1535, .116], [s * .076, .149, .09]], [.0105, .0095, .004], 7, 5), 'hair', beard);
    b.add(sculpt(.018, .033, .026, [[s, 0, .3, .5, -.35]], 9, 8), 'skin', skD, [s * .102, .115, -.004], [0, s * -.3, 0]);
    b.add(taper([[s * .06, .19, .096], [s * .03, .197, .11], [0, .193, .114]], [.0015, .0028, .0015], 5, 4), 'hard', '#a56f56');
  }
  // beard: a full mass, then clumps
  b.add(loft([[-.052, .02, .018, 0, .055], [-.035, .06, .05, 0, .038], [0, .087, .083, 0, .022], [.045, .102, .1, 0, .012], [.075, .106, .1, 0, .006], [.1, .106, .07, 0, -.012]], { seg: 20, mod: (a, t) => 1 + .03 * Math.sin(a * 11) }), 'hair', (x, y) => mixHex('#2b1a14', beard, (y + .05) * 9));
  for (let i = 0; i < 17; i++) { const a = (i / 16 - .5) * 2.7, c = Math.cos(a), s = Math.sin(a), y = .035 + (1 - c) * .05; b.add(taper([[s * .092, y, .018 + c * .088], [s * .088, y - .045, .024 + c * .088], [s * .055, y - .088 - r() * .02, .03 + c * .062]], [.017, .019, .002], 6, 5), 'hair', i % 3 ? beard : '#4a2f22'); }
  for (const s of [-1, 1]) b.add(taper([[0, .073, .131], [s * .028, .072, .13], [s * .055, .05, .111], [s * .064, .026, .098]], [.01, .0145, .011, .002], 9, 6), 'hair', '#452a1e');
  b.add(taper([[-.021, .049, .122], [0, .046, .1265], [.021, .049, .122]], [.002, .005, .002], 5, 5), 'skin', '#a8604f');
  // hair: cap plus clumps combed up and back from a side parting
  b.add(sculpt(.112, .1, .125, [[0, -.6, .8, .7, -.25]], 20, 14), 'hair', hair, [0, .172, -.018]);
  for (let i = 0; i < 9; i++) { const u = i / 8, x = lerp(-.078, .082, u), h = .02 + .03 * Math.sin(u * 2.7 + .4); b.add(taper([[x, .2, .092 - Math.abs(x) * .3], [x * 1.05 + .014, .226 + h * .8, .088 - Math.abs(x) * .2], [x * 1.02 + .03, .23 + h, .03], [x * .9 + .034, .218 + h * .5, -.075]], [.012, .029, .032, .006], 10, 6), 'hair', i % 2 ? hair : '#6b4029'); }
  for (let i = 0; i < 7; i++) { const a = 1.9 + i * .39; b.add(taper([[Math.sin(a) * .088, .235, Math.cos(a) * .09 - .02], [Math.sin(a) * .116, .17, Math.cos(a) * .125 - .015], [Math.sin(a) * .1, .09 - (i % 2) * .015, Math.cos(a) * .115 - .012]], [.02, .024, .003], 7, 5), 'hair', i % 2 ? hair : '#46271a'); }
  for (const s of [-1, 1]) b.add(taper([[s * .09, .23, .06], [s * .112, .175, .045], [s * .108, .1, .035]], [.016, .018, .006], 7, 5), 'hair', hair);
  R.head.add(b.mesh());

  /* arms: rolled sleeves, sinewy forearms */
  for (const s of [-1, 1]) {
    const A = limb(R.torso, s * .213, .43, -.004), F = limb(A, s * .012, -.275, 0);
    b = new Body(); b.add(loft([[.035, .03, .035, -s * .022], [.018, .056, .062, -s * .014], [-.04, .073, .076], [-.12, .069, .071], [-.21, .063, .066, s * .008], [-.255, .068, .07, s * .01]], { seg: 14, mod: fold(12, .035) }), 'cloth', (x, y) => mixHex(shD, sh, .55 + y * 1.2));
    b.add(loft([[-.268, .062, .064], [-.265, .076, .078], [-.232, .08, .082], [-.198, .076, .078], [-.196, .06, .062]], { seg: 14, sub: 2, mod: fold(3, .03) }), 'cloth', shD, [s * .01, 0, 0]); A.add(b.mesh());
    b = new Body(); b.add(loft([[.03, .042, .044], [-.03, .05, .052], [-.09, .049, .047, s * .003, .003], [-.17, .035, .034], [-.225, .029, .026], [-.25, .03, .024]], { seg: 12 }), 'skin', (x, y) => mixHex(sk, skD, -y * 1.4));
    b.add(loft([[-.335, .022, .034], [-.31, .024, .044], [-.27, .021, .04], [-.24, .024, .028]], { seg: 10 }), 'skin', sk);
    for (let i = 0; i < 4; i++) { const z = .03 - i * .0195; b.add(taper([[0, -.322, z], [-s * .006, -.362, z + .002], [-s * .034, -.376, z + .002], [-s * .044, -.352, z]], [.0115, .012, .0105, .008], 7, 6), 'skin', i % 2 ? sk : '#e0b896'); }
    b.add(taper([[-s * .008, -.262, .032], [-s * .024, -.3, .05], [-s * .044, -.335, .036]], [.013, .0135, .009], 6, 6), 'skin', sk);
    if (s < 0) b.add(loft([[-.205, .034, .032], [-.2, .039, .037], [-.17, .041, .039], [-.165, .036, .034]], { seg: 12, sub: 1 }), 'cloth', '#2f5160').rbox(.028, .024, .012, .006, 'hard', '#1d3440', [0, -.185, .04]);
    else b.add(loft([[-.2, .035, .032], [-.13, .044, .042]], { seg: 12, sub: 2, mod: fold(8, .03) }), 'cloth', '#d8cdae');
    F.add(b.mesh()); R[s > 0 ? 'aL' : 'aR'] = A; R[s > 0 ? 'fL' : 'fR'] = F;
  }

  /* legs: cargo trousers tucked in laced boots */
  for (const s of [-1, 1]) {
    const L = limb(R.hips, s * .09, -.08, 0), S = limb(L, 0, -.44, 0);
    b = new Body(); b.add(loft([[.06, .07, .085, -s * .01], [0, .098, .108], [-.12, .1, .108, s * .004], [-.26, .084, .092], [-.38, .073, .08], [-.45, .07, .076]], { seg: 16, mod: fold(13, .03) }), 'cloth', (x, y) => mixHex(pant, pantD, -y * 1.2));
    b.rbox(.045, .15, .115, .02, 'cloth', pantD, [s * .1, -.24, .004], [0, 0, s * .06]).rbox(.052, .05, .125, .014, 'cloth', pant, [s * .104, -.175, .004], [0, 0, s * .06]).sph(.009, 'hard', brass, [s * .134, -.19, .004]); L.add(b.mesh());
    b = new Body(); b.add(loft([[.05, .066, .072], [0, .075, .083, 0, .006], [-.07, .069, .076], [-.15, .07, .078, 0, -.008], [-.21, .078, .083, 0, -.004], [-.235, .06, .062]], { seg: 16, mod: fold(15, .04) }), 'cloth', (x, y) => mixHex(pantD, '#4a3824', -y * 3));
    b.add(patch([[-.045, .04], [.045, .04], [.05, -.05], [-.05, -.05]], (x, y) => .074 + Math.sqrt(Math.max(0, .0049 - x * x)) * .12, .012), 'cloth', '#665035');
    b.add(loft([[-.445, .052, .062], [-.38, .055, .07, 0, .002], [-.3, .056, .063], [-.22, .063, .067], [-.2, .066, .07], [-.19, .058, .062]], { seg: 14, sub: 2 }), 'hard', boot).add(sculpt(.058, .056, .128, [[0, .9, -.4, .5, -.1], [0, .7, .7, .5, -.12]], 16, 12), 'hard', boot, [0, -.415, .055]);
    b.rbox(.118, .036, .265, .016, 'hard', '#1a1512', [0, -.443, .045]).box(.1, .03, .08, 'hard', '#1a1512', [0, -.445, -.05]); for (let i = 0; i < 5; i++) b.add(taper([[-.03, -.24 - i * .032, .066 + (i > 2 ? (i - 2) * .014 : 0)], [0, -.25 - i * .032, .076 + (i > 2 ? (i - 2) * .018 : 0)], [.03, -.24 - i * .032, .066 + (i > 2 ? (i - 2) * .014 : 0)]], [.0035, .0045, .0035], 4, 4), 'cloth', '#a08a64');
    b.ring(.062, .008, 'hard', leaD, [0, -.21, 0]); S.add(b.mesh()); R[s > 0 ? 'lL' : 'lR'] = L; R[s > 0 ? 'sL' : 'sR'] = S;
  }

  /* machete */
  R.weapon = limb(R.fR, .01, -.325, .006); b = new Body(); const bl = new THREE.Shape(); bl.moveTo(-.022, 0); bl.lineTo(-.024, .3); bl.quadraticCurveTo(-.03, .46, .012, .56); bl.quadraticCurveTo(.052, .5, .046, .36); bl.lineTo(.024, .02); bl.closePath();
  const bg = new THREE.ExtrudeGeometry(bl, { depth: .008, bevelEnabled: true, bevelThickness: .003, bevelSize: .006, bevelSegments: 1, curveSegments: 6 }); bg.translate(0, 0, -.004); bg.rotateX(Math.PI / 2); bg.rotateZ(Math.PI / 2);
  b.add(bg, 'hard', (x, y, z) => y < -.014 ? '#f4f6f0' : z > .42 && y > .0 ? '#a08d80' : '#aeb7b4', [0, 0, .075]).add(taper([[0, .004, -.075], [0, 0, 0], [0, 0, .075]], [.021, .0165, .019], 6, 8), 'cloth', '#4a2c20').box(.03, .06, .014, 'hard', brass, [0, 0, .078]).sph(.02, 'hard', brass, [0, .004, -.082]);
  R.weapon.add(b.mesh()); R.tip = limb(R.weapon, 0, -.01, .62); R.mid = limb(R.weapon, 0, 0, .16);
  R.joints = [R.hips, R.torso, R.head, R.aL, R.aR, R.fL, R.fR, R.lL, R.lR, R.sL, R.sR, R.weapon]; return R;
}

/* ================= MUTANTS, after Image_10 and the design document =================
   0: phase 1, corrupted humanoid. 1: phase 2 blue, agile. 2: phase 2 red, strong. */
const KIND = [
  { name: 'Evre 1', hp: 3, sp: [2.3, 3], r: .36, sk: ['#8f948d', '#9a978a', '#828a86'], dk: '#5f655f', bone: '#d9d2b8', cloth: '#8a6242', cloth2: '#2f4c5e', claw: '#d08a28', eye: '#ffe9a0', bulk: 1, arm: 1, leg: 1, scale: 1, lean: .72, head: 1 },
  { name: 'Evre 2 mavi', hp: 3.4, sp: [3.7, 4.4], r: .34, sk: ['#73898f', '#6a8089'], dk: '#2f4654', bone: '#c9cfc2', cloth: '#3a4652', cloth2: '#28333d', claw: '#e6e0c0', eye: '#8ffbff', bulk: .84, arm: 1.12, leg: 1.12, scale: 1.02, lean: .98, head: .92 },
  { name: 'Evre 2 kırmızı', hp: 9, sp: [1.9, 2.2], r: .62, sk: ['#a05a48', '#96523f'], dk: '#5c2620', bone: '#cdb795', cloth: '#5e4632', cloth2: '#3a3a34', claw: '#3a2a22', eye: '#ffb347', bulk: 1.62, arm: 1.08, leg: 1, scale: 1.24, lean: .6, head: .86 }
];
function makeMutant(seed = 1, kind = 0) {
  const K = KIND[kind], r = rng(seed * 97 + kind), root = new THREE.Group(), mat = charMat.clone(); mat.onBeforeCompile = charMat.onBeforeCompile; mat.emissive = new THREE.Color(0); const R = { root, mat, kind, rags: [] }, B = K.bulk, sk = K.sk[seed % K.sk.length], dk = K.dk, fl = '#a3233b', flD = '#5a0f20', bone = K.bone;
  const muscle = (n, a) => (q, t) => 1 + a * Math.sin(q * 3 + t * 4) * Math.sin(t * n), tone = (y0, y1, a = sk, c = dk) => (x, y, z) => mixHex(a, c, (y - y0) / (y1 - y0));
  const legY = .84 * K.leg; R.hipY = legY; R.hips = limb(root, 0, legY, 0); R.torso = limb(R.hips, 0, .05, 0); R.torso.rotation.x = K.lean;
  const strip = (parent, w, l, c, p, ry) => { const g = limb(parent, ...p); g.rotation.y = ry; const q = new Body(); q.add(rag(w, l, r), 'cloth', (x, y) => mixHex(c, '#1f1a16', -y / l * .55)); g.add(q.mesh(mat)); R.rags.push({ g, ph: r() * 6, ry }); };
  let b = new Body();
  /* hips and waistcloth */
  b.add(loft([[-.12, .08, .08], [-.06, .12 * (B * .5 + .5), .1], [.03, .105 * (B * .6 + .4), .085], [.08, .09 * B, .075 * B]], { seg: 16 }), 'skin', dk);
  if (kind !== 1) { b.add(loft([[.055, .118 * B, .1 * B], [.03, .135 * B, .115 * B], [-.04, .15 * B, .13 * B], [-.13, .158 * B, .142 * B], [-.17, .15 * B, .135 * B]], { seg: 20, open: true, mod: (a, t) => 1 + .05 * Math.sin(a * 7), dy: (a, t) => t < .3 ? Math.sin(a * 5 + seed) * .045 * (1 - t * 3) : 0 }), 'cloth', (x, y) => mixHex(K.cloth2, '#18222a', -y * 3)); b.add(taper([[-.12 * B, .045, .02], [0, .03, .115 * B], [.12 * B, .05, .02], [0, .055, -.105 * B], [-.12 * B, .045, .02]], [.016, .02, .016], 20, 6), 'cloth', '#a58a58'); }
  R.hips.add(b.mesh(mat)); const nr = kind === 1 ? 3 : 6; for (let i = 0; i < nr; i++) { const a = i / nr * TAU + r() * .6; strip(R.hips, .11 + r() * .06, .2 + r() * .26, i % 2 ? K.cloth2 : K.cloth, [Math.sin(a) * .13 * B, -.09, Math.cos(a) * .12 * B], a); }
  /* torso: starved waist, barrel ribs, spine, an open wound */
  b = new Body(); const T = [[0, .092, .076], [.09, .078, .07], [.2, .13, .115, 0, .012], [.32, .182, .15, 0, .012], [.42, .2, .142, 0, -.012], [.49, .145, .11, 0, -.02], [.54, .07, .066, 0, 0]].map(q => [q[0], q[1] * B * (kind === 2 && q[0] < .15 ? 1.25 : 1), q[2] * (B * .85 + .15) * (kind === 2 && q[0] < .15 ? 1.3 : 1), 0, q[4] || 0]);
  const zS = (x, y) => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < y) i++; const p = T[i], q = T[i + 1], t = clamp((y - p[0]) / (q[0] - p[0]), 0, 1); return lerp(p[4], q[4], t) + lerp(p[2], q[2], t) * Math.sqrt(Math.max(.05, 1 - (x / lerp(p[1], q[1], t)) ** 2)); };
  b.add(loft(T, { seg: 22, mod: (a, t) => 1 + .045 * Math.sin(a * 4) * Math.sin(t * 14) + (Math.cos(a) > .2 && t < .35 ? -.06 : 0) }), 'skin', (x, y, z) => mixHex(sk, dk, z > .02 ? .45 - y * .5 : .05 + (y < .15 ? .35 : 0)));
  const zc = .13 * (B * .85 + .15);
  { const pts = []; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, q = .8 + r() * .45; pts.push([(-.05 + Math.sin(a) * .088 * q) * B, .325 + Math.cos(a) * .105 * q]); } b.add(patch(pts, (x, y) => zS(x, y) - .004, .012), 'skin', (x, y) => mixHex(flD, fl, .25 + Math.sin(y * 120 + x * 40) * .35)); for (let i = 0; i < 13; i++) { const [x, y] = pts[i], [u, v] = pts[(i + 1) % 13]; b.add(taper([[x, y, zS(x, y) + .003], [u, v, zS(u, v) + .003]], [.011, .008], 2, 5), 'skin', dk); } }
  for (let i = 0; i < 5; i++) { const y = .235 + i * .042, p = (x, y) => [x * B, y, zS(x * B, y) + .008]; b.add(taper([p(-.15, y + .03), p(-.1, y + .006), p(-.045, y - .004), p(.006, y + .012)], [.007, .0125, .012, .005], 9, 5), 'hard', bone); } for (let i = 0; i < 4; i++) { const x = -.115 + i * .038, p = (x, y) => [x * B, y, zS(x * B, y) + .004]; b.add(taper([p(x, .42), p(x + .012, .33), p(x + .004, .235)], [.004, .0065, .003], 7, 4), 'skin', i % 2 ? '#c94a55' : '#dd8d82'); }
  for (let i = 0; i < 8; i++) { const y = .05 + i * .062, q = i / 7, z = -(.068 + Math.sin(q * 2.7) * .082) * (B * .85 + .15) - .008, l = kind === 1 ? .1 + Math.sin(q * 3) * .16 : kind === 2 ? .06 + Math.sin(q * 3) * .05 : .035 + Math.sin(q * 3) * .02; b.add(taper([[0, y, z + .025], [0, y + .012, z - l * .5], [0, y - l * .35, z - l]], [.022, .014, .002], 5, 6), 'hard', kind === 1 ? '#dfe8e2' : bone); }
  if (kind === 2) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add(sculpt(.1 - i * .012, .035, .095 - i * .01, [[0, 1, .3, .6, .4]], 12, 8), 'hard', bone, [s * (.17 + i * .055), .47 - i * .035, -.05 + i * .012], [-.5, s * .3, s * (-.45 - i * .28)]);
  R.torso.add(b.mesh(mat));
  if (kind !== 1) { for (let i = 0; i < 4; i++) strip(R.torso, .1 + r() * .05, .26 + r() * .3, i % 2 ? K.cloth : '#6f4d33', [(i - 1.5) * .075 * B, .19, zc * .95], 0); }
  /* head: sculpted skull */
  R.head = limb(R.torso, 0, .53, .03); R.head.rotation.x = -K.lean + .02; const H = new THREE.Group(); H.scale.setScalar(K.head); R.head.add(H); b = new Body();
  b.add(taper([[0, -.06, -.05], [0, .0, -.02], [0, .06, .0]], [.062 * Math.sqrt(B), .05 * Math.sqrt(B), .05], 6, 9), 'skin', dk); for (const s of [-1, 1]) b.add(taper([[s * .06, -.05, .0], [s * .045, .01, .04], [s * .05, .07, .05]], [.013, .009, .007], 6, 5), 'skin', '#c25560');
  const crest = kind === 1 ? [[0, .55, -1, .5, .42]] : [], sock = [[.42, .1, .9, .27, -.4], [-.42, .1, .9, .27, -.4]];
  const skull = (x, y, z) => { const n = [x / .135, y / .165, z / .17], e = Math.min(Math.hypot(n[0] - .33, n[1] - .075, n[2] - .68), Math.hypot(n[0] + .33, n[1] - .075, n[2] - .68)), ns = Math.hypot(n[0], (n[1] + .25) * 1.1, n[2] - .92); if (e < .35) return mixHex('#120206', '#6b1526', Math.pow(e / .35, 1.6)); if (ns < .15) return '#2a070d'; return n[1] < -.46 ? mixHex(bone, fl, (-.46 - n[1]) * 3) : mixHex(bone, dk, z < -.03 ? .28 : e < .42 ? .4 : .02); };
  b.add(sculpt(.135, .165, .17, [...sock, [0, -.27, .95, .13, -.24], [.72, -.22, .62, .24, .13], [-.72, -.22, .62, .24, .13], [.75, -.6, .45, .3, -.16], [-.75, -.6, .45, .3, -.16], [.92, .05, .3, .28, -.1], [-.92, .05, .3, .28, -.1], [.38, .4, .86, .2, .09], [-.38, .4, .86, .2, .09], [0, .3, .95, .16, .04], [0, .75, -.45, .7, .1], [0, -.8, -.4, .6, -.22], [0, -.62, .85, .3, .05], ...crest], 36, 28), 'hard', skull, [0, .175, .035]);
  for (const [p, q] of [[[[.03, .345, .06], [.05, .31, .13], [.035, .28, .155], [.062, .245, .178]], .0052], [[[.05, .31, .13], [.085, .3, .11], [.1, .27, .1]], .004], [[[-.06, .33, .03], [-.085, .29, .09], [-.07, .265, .125]], .004]]) b.add(taper(p, [q * .5, q, q * .4], 8, 4), 'hard', '#1c0f0c');
  // gums and crooked teeth
  b.add(taper([[-.074, .062, .085], [-.052, .056, .148], [0, .055, .17], [.052, .056, .148], [.074, .062, .085]], [.01, .0145, .0155, .0145, .01], 14, 7), 'skin', '#701a2a');
  for (let i = 0; i < 11; i++) { const a = (i / 10 - .5) * 2.5, l = .03 + r() * .035 + (i === 3 || i === 7 ? .022 : 0), x = Math.sin(a) * .07, z = .088 + Math.cos(a) * .083; b.add(taper([[x, .056, z], [x * 1.02, .056 - l * .5, z + .006], [x * .96 + (r() - .5) * .01, .056 - l, z - .004]], [.0098, .0088, .0015], 4, 5), 'hard', ['#d9ab3a', '#e6c768', '#b98a2c'][i % 3]); }
  H.add(b.mesh(mat));
  R.eyes = []; for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.0165, 8, 6), new THREE.MeshBasicMaterial({ color: K.eye })); e.position.set(s * .05, .187, .143); H.add(e); R.eyes.push(e); }
  R.jaw = limb(H, 0, .075, .02); R.jaw.rotation.x = .45; b = new Body();
  b.add(taper([[-.078, 0, -.005], [-.074, -.06, .055], [-.045, -.085, .13], [0, -.088, .152], [.045, -.085, .13], [.074, -.06, .055], [.078, 0, -.005]], [.013, .02, .022, .024, .022, .02, .013], 20, 7), 'hard', (x, y, z) => mixHex(bone, dk, .25)).add(sculpt(.062, .018, .078, [[0, 1, 0, .6, .2]], 14, 8), 'skin', flD, [0, -.066, .07]).add(taper([[0, -.06, .02], [.006, -.042, .08], [-.004, -.05, .135], [.01, -.075, .175]], [.022, .024, .018, .005], 9, 6), 'skin', '#c4475a');
  for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 2.3, l = .026 + r() * .03, x = Math.sin(a) * .06, z = .066 + Math.cos(a) * .08; b.add(taper([[x, -.075, z], [x, -.075 + l * .6, z + .005], [x * .95, -.075 + l, z]], [.009, .008, .0015], 4, 5), 'hard', i % 2 ? '#d9ab3a' : '#b98a2c'); }
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) b.add(taper([[s * .072, .018, .02 + i * .03], [s * .078, -.02, .03 + i * .032], [s * .068, -.058, .05 + i * .035]], [.008, .0055, .008], 6, 5), 'skin', i ? '#c94a55' : fl); R.jaw.add(b.mesh(mat));
  /* arms almost to the ground */
  const club = kind === 2;
  for (const s of [-1, 1]) {
    const big = club && s < 0 ? 1.45 : 1, q = Math.pow(B, .9) * (club && s > 0 ? .85 : 1), U = .43 * K.arm, L = .44 * K.arm, A = limb(R.torso, s * .185 * B, .43, -.015), F = limb(A, s * .02, -U, 0);
    b = new Body(); b.add(loft([[.05, .03 * q, .035 * q, -s * .02], [.02, .062 * q, .066 * q], [-.07, .056 * q, .06 * q, s * .006, .006], [-.2, .041 * q, .046 * q, s * .01, .004], [-U + .07, .029 * q, .032 * q, s * .016], [-U, .037 * q, .04 * q, s * .02, -.008]], { seg: 13, mod: muscle(9, .06) }), 'skin', tone(-.05, -U, sk, mixHex(sk, dk, .6))); if (kind === 0 && s > 0) b.add(loft([[-.1, .06, .064], [-.17, .054, .058], [-.21, .06, .063]], { seg: 14, open: true, dy: (a, t) => t < .4 ? Math.sin(a * 4) * .03 : 0 }), 'cloth', K.cloth); A.add(b.mesh(mat));
    b = new Body(); b.add(loft([[.025, .03 * q, .036 * q, 0, -.012], [-.02, .039 * q * big, .042 * q * big], [-.11, .045 * q * big, .043 * q * big, s * .004, .006], [-.24, .031 * q * big, .029 * q * big], [-L + .05, .023 * q * big * big, .02 * q * big * big], [-L, .03 * q * big, .022 * q * big]], { seg: 13, mod: muscle(11, .07) }), 'skin', tone(-.05, -L, mixHex(sk, dk, .15), dk));
    const hs = 1.12 * Math.pow(B, .55) * big; b.add(loft([[-L - .115 * hs, .036 * hs, .014 * hs, 0, .01], [-L - .06 * hs, .044 * hs, .02 * hs], [-L + .005, .028 * hs, .02 * hs]], { seg: 12 }), 'skin', dk);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .023 * hs, l = (.155 - Math.abs(i - 1.4) * .016) * hs * (kind === 1 ? 1.15 : 1), y = -L - .105 * hs, sp = (i - 1.5) * .02 * hs; b.add(taper([[x, y, .008], [x + sp * .5, y - l * .42, .038 * hs], [x + sp, y - l, .022 * hs]], [.0115 * hs, .0125 * hs, .0075 * hs], 7, 6), 'skin', mixHex(sk, dk, .5)).sph(.0135 * hs, 'skin', dk, [x + sp * .5, y - l * .42, .04 * hs]).add(taper([[x + sp, y - l * .94, .024 * hs], [x + sp * 1.1, y - l - .035 * hs, .03 * hs], [x + sp, y - l - (kind === 1 ? .12 : .072) * hs, .008 * hs]], [.0095 * hs, .0085 * hs, .001], 5, 5), 'hard', K.claw); }
    b.add(taper([[-s * .03 * hs, -L - .03 * hs, .012], [-s * .062 * hs, -L - .085 * hs, .04 * hs], [-s * .054 * hs, -L - .135 * hs, .045 * hs]], [.012 * hs, .0115 * hs, .008 * hs], 6, 6), 'skin', mixHex(sk, dk, .5)).add(taper([[-s * .054 * hs, -L - .13 * hs, .045 * hs], [-s * .048 * hs, -L - .185 * hs, .04 * hs]], [.0085 * hs, .001], 4, 5), 'hard', K.claw);
    if (big > 1) for (let i = 0; i < 6; i++) b.add(taper([[Math.sin(i) * .05, -.08 - i * .055, Math.cos(i * 1.7) * .05], [Math.sin(i) * .11, -.07 - i * .055, Math.cos(i * 1.7) * .11]], [.024, .001], 4, 5), 'hard', bone); if (kind === 1) for (let i = 0; i < 3; i++) b.add(taper([[0, -.06 - i * .08, -.03], [0, -.03 - i * .08, -.1], [0, .03 - i * .08, -.16 + i * .02]], [.014, .01, .001], 5, 5), 'hard', '#dfe8e2');
    F.add(b.mesh(mat)); R[s > 0 ? 'aL' : 'aR'] = A; R[s > 0 ? 'fL' : 'fR'] = F;
    /* legs */
    const th = .4 * K.leg, sn = legY - .06 - th, G = limb(R.hips, s * .08 * (B * .6 + .4), -.06, 0), S = limb(G, 0, -th, 0), w = Math.pow(B, .85);
    b = new Body(); b.add(loft([[.05, .045 * w, .05 * w], [-.02, .066 * w, .072 * w], [-.14, .058 * w, .064 * w, 0, .008], [-th + .06, .035 * w, .04 * w], [-th, .042 * w, .046 * w, 0, .006]], { seg: 13, mod: muscle(8, .05) }), 'skin', tone(0, -th, mixHex(sk, dk, .2), mixHex(sk, dk, .7))); G.add(b.mesh(mat));
    b = new Body(); b.add(loft([[.03, .036 * w, .04 * w], [-.03, .04 * w, .044 * w, 0, -.004], [-.11, .04 * w, .05 * w, 0, -.014], [-.24, .025 * w, .028 * w], [-sn + .04, .028 * w, .03 * w]], { seg: 12, mod: muscle(9, .05) }), 'skin', tone(0, -sn, mixHex(sk, dk, .35), dk)); if (kind === 0) b.add(loft([[-.2, .036, .04], [-.24, .046, .05], [-.3, .05, .054], [-.33, .044, .048]], { seg: 13, open: true, dy: (a, t) => t < .4 ? Math.sin(a * 5 + s) * .02 : 0 }), 'cloth', K.cloth2);
    b.add(sculpt(.042 * w, .032, .11, [[0, .8, .6, .5, -.2]], 13, 9), 'skin', dk, [0, -sn + .032, .055]); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .022 * w; b.add(taper([[x, -sn + .03, .13], [x * 1.25, -sn + .034, .18], [x * 1.3, -sn + .014, .205]], [.012 * w, .011 * w, .007], 5, 5), 'skin', dk).add(taper([[x * 1.3, -sn + .018, .2], [x * 1.35, -sn + .018, .232], [x * 1.35, -sn + .004, .255]], [.008, .007, .001], 4, 4), 'hard', K.claw); }
    S.add(b.mesh(mat)); R[s > 0 ? 'lL' : 'lR'] = G; R[s > 0 ? 'sL' : 'sR'] = S;
  }
  if (kind === 0) { b = new Body(); for (const [y, w, d, q, c] of [[.185, .14, .125, .28, K.cloth], [.15, .12, .11, -.22, '#6f4d33'], [.225, .16, .14, .12, '#7b563a']]) { const p = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU; p.push([Math.sin(a) * w, y + Math.sin(a) * q * w + Math.sin(a * 3) * .008, Math.cos(a) * d + .008]); } b.add(taper(p, [.021, .027, .019, .026, .021], 30, 6), 'cloth', c); } R.torso.add(b.mesh(mat)); }
  const s = K.scale * (.97 + r() * .08); root.scale.setScalar(s); R.scale = s; R.joints = [R.hips, R.torso, R.head, R.jaw, R.aL, R.aR, R.fL, R.fR, R.lL, R.lR, R.sL, R.sR]; return R;
}
