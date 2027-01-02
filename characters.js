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
/* a face: same idea, but the fine end of the mesh looks forward, so nose and lids are part of the skin, not stuck on */
function face(rx, ry, rz, dents, w = 40, h = 40) {
  const g = new THREE.SphereGeometry(1, w, h); g.rotateX(Math.PI / 2); const P = g.attributes.position, D = dents.map(d => { const l = Math.hypot(d[0], d[1], d[2]); return [d[0] / l, d[1] / l, d[2] / l, d[3], d[4]]; });
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let k = 1; for (const d of D) { const q = (x - d[0]) ** 2 + (y - d[1]) ** 2 + (z - d[2]) ** 2; k += d[4] * Math.exp(-q / (d[3] * d[3])); } P.setXYZ(i, x * rx * k, y * ry * k, z * rz * k); }
  g.computeVertexNormals(); const N = g.attributes.normal, seen = {}; for (let i = 0; i < P.count; i++) { const k = P.getX(i).toFixed(4) + P.getY(i).toFixed(4) + P.getZ(i).toFixed(4), q = seen[k] || (seen[k] = [0, 0, 0, []]); q[0] += N.getX(i); q[1] += N.getY(i); q[2] += N.getZ(i); q[3].push(i); }
  for (const k in seen) { const q = seen[k], l = Math.hypot(q[0], q[1], q[2]) || 1; for (const i of q[3]) N.setXYZ(i, q[0] / l, q[1] / l, q[2] / l); } return g;
}
/* the sole of a shoe seen from above, with a flat bottom */
function sole(l, wt, wh, d) { const s = new THREE.Shape(), a = l * .5; s.moveTo(0, -a); s.bezierCurveTo(wh, -a, wh, -a * .5, wh * .86, -a * .1); s.bezierCurveTo(wh * .86, a * .2, wt, a * .3, wt * .96, a * .62); s.bezierCurveTo(wt * .8, a * 1.02, -wt * .8, a * 1.02, -wt * .96, a * .62); s.bezierCurveTo(-wt, a * .3, -wh * .86, a * .2, -wh * .86, -a * .1); s.bezierCurveTo(-wh, -a * .5, -wh, -a, 0, -a); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 7 }); g.rotateX(Math.PI / 2); return g; }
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
const TILES = { cloth: [0, 1.7], hair: [1, 3.2], skin: [2, 2.2], hard: [3, 2], flesh: [4, 2.6], smooth: [3, 0] }; // smooth: clean skin, no drawn lines
let charMat;
function makeCharMaterial() {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonRamp, map: makeCharSheet(), side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
      float tl=floor((vUv.x+32.)/64.); vec2 cu=vec2(vUv.x-tl*64.,vUv.y); float wet=step(3.5,tl); if(wet>.5) tl=2.; vec2 cell=vec2(mod(tl,2.),floor(tl*.5+.01));
      vec4 tx=texture2DGradEXT(map,(fract(cu)*.992+.004+cell)*.5,dFdx(vUv)*.5,dFdy(vUv)*.5); diffuseColor*=mapTexelToLinear(tx);`)
      .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `
      float lit=dot(reflectedLight.directDiffuse,vec3(.33))/(dot(diffuseColor.rgb,vec3(.33))+.004);
      float co=(cu.x+cu.y)*15., fw=fwidth(co), sh=1.-smoothstep(.10,.17,lit);
      outgoingLight*=1.-sh*.42*(1.-smoothstep(.16,.5,fw))*smoothstep(.30-fw,.30+fw,abs(fract(co)-.5));
      float gl=pow(max(dot(normal,normalize(vec3(-.35,.8,.5))),0.),26.); outgoingLight+=wet*smoothstep(.42,.55,gl)*vec3(.34,.30,.26)*(.3+lit);
      // A thin cool ink edge preserves the silhouette in deep shade.
      float rm=1.-abs(dot(normal,normalize(vViewPosition)));
      float edge=smoothstep(.34,.69,rm)*smoothstep(-.35,.38,normal.y-.6*normal.x);
      outgoingLight+=(vec3(.145,.202,.245)*edge + .21*diffuseColor.rgb)*(1.-smoothstep(.12,.60,lit)); outgoingLight+=diffuseColor.rgb*smoothstep(.55,.68,rm)*smoothstep(-.1,.35,normal.y-normal.x*.6)*.55*(.25+lit);
      gl_FragColor = vec4( outgoingLight, diffuseColor.a );`);
  };
  charMat = m;
}
/* builder for characters: colour may be a function of the vertex, everything lands in one mesh */
class Body extends Builder {
  add(geo, tile, col, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
    const T = TILES[tile] || TILES.hard, g = geo.index ? geo.toNonIndexed() : geo.clone(), P0 = g.attributes.position.array.slice();
    _m.compose(new V3(...p), _q.setFromEuler(_e.set(...r)), new V3(...s)); _m.premultiply(this.base); g.applyMatrix4(_m); const o = this.b.c || (this.b.c = { p: [], n: [], u: [], c: [] }), P = g.attributes.position.array, N = g.attributes.normal.array, k = T[1], fn = typeof col === 'function'; if (!fn) _c.set(col).convertSRGBToLinear();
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

// eyelids and an open mouth, hidden until a scene uses them
function faceBits(R, sk, e, er, m, mr) {
  const add = (c, p, s) => { const q = new Body(); q.add(new THREE.SphereGeometry(1, 14, 10), 'smooth', c); const g = q.mesh(); g.position.set(...p); g.scale.set(...s); g.castShadow = false; g.visible = false; R.head.add(g); return g; };
  R.lids = [-1, 1].map(s => add(mixHex(sk, '#b98268', .28), [s * e[0], e[1], e[2]], er)); R.mouth = add('#3a1214', m, mr); R.mouth.k = mr[1]; R.lidH = er[1];
}
/* ================= HERO, after Image_09 ================= */
function makeHero(o = {}) {
  const root = new THREE.Group(), R = { root }, { sk = '#ecc9a8', skD = '#c79472', sh = '#8b683c', shD = '#6a4d2b', hair = '#54301f', beard = '#3a241b', pant = '#75593a', pantD = '#574028', boot = '#352a22' } = o, lea = '#54301f', leaD = '#371f16', pack = '#526155', packD = '#3b483f', brass = '#c9a24e';
  const main = !o.npc && !o.lab && !o.sol, bst = !!o.beast, slv = o.coat || (o.lab ? '#ecebe0' : sh), slvD = o.coatD || (o.lab ? '#c9ccbe' : shD), lap = o.coat ? mixHex(o.coat, '#ffffff', .12) : '#f4f3ea';
  const r = rng(5), fold = (n, a) => (q, t) => 1 + a * Math.sin(q * 2 + t * n) * Math.sin(t * n * 1.7 + 1) + a * .6 * Math.sin(q * 5 - t * n * 1.3);
  const down = (top, bot, y0, y1) => (x, y) => mixHex(top, bot, (y - y0) / (y1 - y0));
  R.spin = limb(root, 0, .62, 0); R.hips = limb(R.spin, 0, .36, 0); R.torso = limb(R.hips, 0, .06, 0);
  let b = new Body();
  b.add(loft([[-.13, .1, .1], [-.09, .155, .118], [-.02, .172, .13], [.05, .165, .122], [.09, .158, .117]], { seg: 18, mod: fold(9, .02) }), 'cloth', pant);
  b.add(loft([[.05, .17, .128], [.055, .178, .135], [.115, .177, .134], [.12, .168, .126]], { seg: 20, sub: 1 }), 'hard', lea).rbox(.075, .066, .022, .012, 'hard', brass, [0, .085, .137]).box(.04, .034, .03, 'hard', leaD, [0, .085, .137]);
  for (const a of [-.9, .75, 2.2, -2.3]) b.box(.02, .085, .012, 'hard', leaD, [Math.sin(a) * .176, .085, Math.cos(a) * .134], [0, a, 0]);
  // pouch at the hip, canteen and rope at the back
  if (!o.lab) {
  b.rbox(.105, .15, .07, .022, 'hard', lea, [.205, -.02, .035], [0, 1.35, .04]).rbox(.112, .07, .08, .018, 'hard', '#6a4030', [.21, .035, .037], [0, 1.35, .04]).sph(.011, 'hard', brass, [.248, .005, .045]);
  b.add(loft([[-.09, .035, .028], [-.075, .062, .036], [.03, .062, .036], [.05, .035, .025], [.075, .018, .018]], { seg: 12 }), 'hard', '#6d7d6c', [-.165, -.01, -.1], [.1, -.6, 0]).ring(.05, .014, 'cloth', '#b59a68', [.1, -.03, -.178], [.12, .2, 0]).ring(.043, .013, 'cloth', '#a58a58', [.105, -.045, -.192], [.12, .2, .3]);
  }
  if (main || o.lab) b.add(loft([[-.1, .198, .162], [-.02, .19, .152], [.05, .185, .146], [.085, .184, .144]], { seg: 30, sub: 3, open: true, mod: (a, t) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .85 ? .5 : 1 + .015 * Math.sin(a * 7) }), 'cloth', (x, y) => mixHex(o.coatD || (o.lab ? '#c3c6b8' : '#232b32'), o.coat || (o.lab ? '#e9e8dc' : '#415770'), .5 + y * 2)); if (main) b.rbox(.07, .17, .06, .02, 'hard', '#5e3a28', [-.25, -.2, .01], [0, -1.4, -.12]).box(.03, .05, .04, 'hard', '#23282a', [-.236, -.1, .01], [0, -1.4, 0]);
  R.hips.add(b.mesh());

  /* torso: shirt */
  const TR = [[0, .155, .114], [.09, .162, .118], [.2, .186, .132, 0, .008], [.32, .213, .143, 0, .01], [.42, .212, .13], [.48, .165, .106, 0, -.006], [.525, .098, .082, 0, -.01], [.55, .07, .066, 0, -.008]];
  const zAt = (x, y) => { let i = 0; while (i < TR.length - 2 && TR[i + 1][0] < y) i++; const A = TR[i], B = TR[i + 1], t = clamp((y - A[0]) / (B[0] - A[0]), 0, 1), rx = lerp(A[1], B[1], t), rz = lerp(A[2], B[2], t), oz = lerp(A[4] || 0, B[4] || 0, t); return oz + rz * Math.sqrt(Math.max(.02, 1 - (x / rx) ** 2)); };
  b = new Body(); b.add(loft(TR, { seg: 22, mod: fold(11, .018) }), 'cloth', (x, y, z) => mixHex(shD, sh, .35 + y * 1.6));
  b.add(patch([[-.062, .52], [.062, .52], [.03, .42], [.004, .335], [-.012, .335], [-.034, .42]], (x, y) => zAt(x, y) + .004, .005), 'skin', sk); if (!o.npc) b.add(taper([[-.045, .5, zAt(-.045, .5) + .008], [-.02, .42, zAt(-.02, .42) + .012], [0, .385, zAt(0, .385) + .014], [.02, .42, zAt(.02, .42) + .012], [.045, .5, zAt(.045, .5) + .008]], [.0028, .0028], 12, 4), 'hard', '#3a2a20').rbox(.017, .026, .005, .004, 'hard', '#c4ccc8', [0, .372, zAt(0, .372) + .016]);
  for (const s of [-1, 1]) { // collar, placket pockets with flaps
    b.add(patch(s > 0 ? [[.05, .528], [.108, .49], [.092, .405], [.034, .43]] : [[-.05, .528], [-.034, .43], [-.092, .405], [-.108, .49]], (x, y) => zAt(x, y) + .008, .012), 'cloth', o.npc ? sh : '#9a7646');
    b.add(patch([[s * .1 - .045, .355], [s * .1 + .045, .355], [s * .1 + .045, .255], [s * .1, .24], [s * .1 - .045, .255]], (x, y) => zAt(x, y) + .002, .008), 'cloth', sh).add(patch([[s * .1 - .049, .362], [s * .1 + .049, .362], [s * .1 + .049, .325], [s * .1, .308], [s * .1 - .049, .325]], (x, y) => zAt(x, y) + .009, .009), 'cloth', shD).sph(.008, 'hard', '#e8dfc6', [s * .1, .322, zAt(s * .1, .322) + .02]);
  }
  b.add(patch([[-.016, .33], [.014, .33], [.016, .02], [-.014, .02]], (x, y) => zAt(x, y) + .001, .007), 'cloth', o.npc || o.sol ? shD : '#7d5d34'); for (let i = 0; i < 4; i++) b.sph(.009, 'hard', '#efe6cd', [0, .29 - i * .075, zAt(0, .29 - i * .075) + .012]);
  b.add(loft([[.5, .062, .062], [.56, .056, .058, 0, .004], [.63, .058, .062, 0, .012]], { seg: 14 }), 'skin', (x, y, z) => mixHex(sk, skD, z < 0 ? .5 : .15));
  // straps and the crossbody belt
  if (!o.lab && !bst) for (const s of [-1, 1]) { const pts = [[s * .12, .5, -.12], [s * .128, .53, -.02], [s * .135, .47, .095], [s * .14, .34, .148], [s * .15, .2, .135], [s * .185, .09, .02], [s * .16, .1, -.1]]; b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), 26, .02, 5), 'hard', lea).rbox(.052, .04, .014, .008, 'hard', brass, [s * .143, .3, .158], [0, s * .3, 0]); }
  if (!o.lab) b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.13, .5, .06], [-.08, .43, .142], [.02, .28, .166], [.12, .13, .125], [.185, .02, .05]].map(p => new V3(...p))), 24, .0125, 5), 'hard', '#734633');
  if (bst) { for (let i = 0; i < 7; i++) { const y = .06 + i * .078, l = .1 + Math.sin(i / 6 * Math.PI) * .13; b.add(taper([[0, y, -.12], [0, y + l * .35, -.17 - l * .5], [0, y + l * .95, -.19 - l]], [.034, .022, .002], 5, 6), 'hard', i % 2 ? '#cfc4a2' : '#a8987a'); } for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add(taper([[s * (.17 + i * .02), .43 - i * .05, -.05], [s * (.25 + i * .02), .5 - i * .05, -.09], [s * (.3 + i * .02), .6 - i * .07, -.13]], [.026, .016, .002], 5, 6), 'hard', '#b8a987'); }
  if (main && !bst) { b.at(0, .055, -.045, 0, .84); // backpack, worn lower and slimmer
  b.add(loft([[.03, .14, .075, 0, 0, 4], [.06, .165, .095, 0, 0, 4], [.24, .172, .105, 0, 0, 4], [.42, .16, .092, 0, 0, 4], [.455, .13, .07, 0, 0, 3]], { seg: 24, mod: fold(8, .012) }), 'cloth', down(packD, pack, .05, .3), [0, 0, -.225]).add(loft([[.36, .172, .104, 0, 0, 4], [.38, .18, .112, 0, 0, 4], [.45, .165, .1, 0, 0, 4], [.485, .11, .07, 0, 0, 3]], { seg: 24 }), 'cloth', '#5d6d60', [0, 0, -.225]);
  b.rbox(.2, .17, .06, .03, 'cloth', packD, [0, .16, -.342]).rbox(.21, .06, .07, .02, 'cloth', pack, [0, .235, -.343]); for (const s of [-1, 1]) b.rbox(.07, .19, .12, .025, 'cloth', packD, [s * .19, .17, -.23]).box(.022, .3, .012, 'hard', lea, [s * .07, .3, -.338], [.06, 0, 0]).rbox(.034, .034, .02, .006, 'hard', brass, [s * .07, .275, -.352]);
  b.add(loft([[-.19, .066, .066], [-.18, .073, .073], [.18, .073, .073], [.19, .066, .066]], { seg: 14, sub: 1, mod: fold(20, .03) }), 'cloth', '#8a5238', [0, .535, -.215], [0, 0, Math.PI / 2]).ring(.05, .012, 'cloth', '#5e3524', [.192, .535, -.215], [0, Math.PI / 2, 0]).ring(.026, .012, 'cloth', '#5e3524', [.192, .535, -.215], [0, Math.PI / 2, 0]);
  for (const s of [-1, 1]) b.ring(.078, .011, 'hard', leaD, [s * .1, .535, -.215], [0, Math.PI / 2, 0]); b.at(0, 0, 0); }
  if (main || o.lab) { // long coat: open at the front, collar up
    const ct = o.coat || (o.lab ? '#e9e8dc' : '#415770'), cD = o.coatD || (o.lab ? '#c3c6b8' : '#232b32'), open = (a, t) => { const q = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); return (q < .62 - t * .12 ? .64 : 1) * (1 + .02 * Math.sin(a * 5 + t * 9)); };
    b.add(loft([[-.02, .182, .142], [.09, .186, .144], [.2, .206, .154, 0, .006], [.32, .23, .162, 0, .006], [.42, .228, .15, 0, -.004], [.485, .176, .124, 0, -.012], [.52, .118, .1, 0, -.016]], { seg: 34, sub: 4, mod: open }), 'cloth', (x, y, z) => mixHex(cD, ct, .45 + y));
    for (const s of [-1, 1]) b.add(taper([[s * .118, .02, .128], [s * .112, .2, .152], [s * .122, .36, .148], [s * .1, .49, .085]], [.012, .015, .02, .02], 12, 6), 'cloth', cD).add(patch(s > 0 ? [[.062, .535], [.15, .5], [.142, .37], [.092, .34]] : [[-.062, .535], [-.092, .34], [-.142, .37], [-.15, .5]], (x, y) => zAt(x, y) + .03, .013), 'cloth', o.lab ? lap : '#4d5a64');
    if (main) for (const s of [-1, 1]) b.rbox(.1, .018, .062, .008, 'cloth', '#56646f', [s * .165, .486, -.012], [0, 0, s * -.42]).sph(.009, 'hard', brass, [s * .135, .507, .0]).add(taper([[s * .2, .44, -.08], [s * .216, .36, -.05], [s * .214, .24, -.02], [s * .188, .1, -.02]], [.004, .006, .006, .004], 10, 4), 'cloth', cD);
    b.add(loft([[.49, .118, .1, 0, -.02], [.55, .112, .1, 0, -.022], [.6, .124, .112, 0, -.03]], { seg: 26, open: true, mod: a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .95 ? .62 : 1 }), 'cloth', o.lab ? lap : '#4d5a64');
    if (main) { b.add(loft([[.505, .1, .092, 0, .004], [.53, .125, .118, 0, .012], [.565, .128, .122, 0, .014], [.6, .1, .098, 0, .008]], { seg: 24, sub: 4, mod: (a, t) => 1 + .05 * Math.sin(a * 3 + t * 6) + .07 * Math.sin(t * 15 + a * 2) }), 'cloth', (x, y, z) => mixHex('#661812', '#d44629', .3 + (y - .5) * 7 + Math.sin(y * 150 + x * 30) * .25)); for (const [y, q, R0] of [[.522, .5, .136], [.56, -.35, .138], [.588, .2, .12]]) { const p = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU; p.push([Math.sin(a) * R0, y + Math.sin(a + q * 4) * .018, Math.cos(a) * R0 * .95 + .012]); } b.add(taper(p, [.012, .019, .014, .02, .012], 34, 6), 'cloth', q > 0 ? '#df4e30' : '#a62c20'); } b.add(taper([[.02, .44, -.2], [.0, .1, -.19], [-.02, -.12, -.17]], [.03, .032, .02], 8, 6), 'hard', leaD, undefined, undefined, undefined); } }
  R.torso.add(b.mesh());

  /* head */
  R.head = limb(R.torso, 0, .625, .012); b = new Body(); if (o.bald) { const add = b.add; b.add = function (g, k, ...q) { return k === 'hair' ? this : add.call(this, g, k, ...q); }; } // under a helmet
  const skin = (x, y, z) => { const e = Math.min(Math.hypot((x - .042) * .8, y - .004), Math.hypot((x + .042) * .8, y - .004)), q = z < .02 ? 9 : Math.min(Math.hypot(x - .06, y + .03), Math.hypot(x + .06, y + .03)); if (!o.npc && z > -.045) { const lip = Math.abs(x) < .026 && y > -.076 && y < -.056, line = -.052 - .02 * clamp(z / .1, 0, 1) + Math.abs(x) * .62 + blotch(x, y, z, 2.4) * .006, mu = Math.abs(x) < .04 && y < -.036 - Math.abs(x) * .3 && y > -.058; if (!lip && (y < line || mu)) return mixHex(mixHex(sk, beard, .5), sk, clamp(1 - (line - y) / .02, 0, .55) * (mu ? .4 : 1)); }
    return e < .026 && z > .05 ? mixHex(sk, '#b98268', .55 * (1 - e / .026) + .1) : z < .02 ? mixHex(sk, skD, .3) : y < -.012 && y > -.042 && Math.abs(x) < .02 ? mixHex(sk, '#d98a6c', .3) : mixHex(sk, '#dc8f74', Math.max(0, .32 - q * 9)); };
  b.add(face(.101, .138, .117, [[.4, .05, .92, .17, -.085], [-.4, .05, .92, .17, -.085], [.36, .27, .9, .17, .045], [-.36, .27, .9, .17, .045], [.66, -.14, .72, .2, .06], [-.66, -.14, .72, .2, .06], // sockets, brow, cheekbones
    [0, .12, 1, .075, .075], [0, -.02, 1, .07, .12], [0, -.15, 1, .085, .2], [.105, -.2, .98, .055, .07], [-.105, -.2, .98, .055, .07], [0, -.31, .95, .09, -.03], // bridge, tip, nostrils
    [0, -.75, .7, .3, .1], [.9, -.5, .1, .4, -.08], [-.9, -.5, .1, .4, -.08], [0, .3, -1, .5, .07]]), 'smooth', skin, [0, .115, 0]);
  b.add(taper([[.0125, .132, .118], [.0165, .112, .1255], [.0195, .1, .1275]], [.0006, .0016, .0008], 8, 4), 'skin', '#a9674d').add(taper([[.021, .092, .126], [.0115, .0855, .1345], [0, .0835, .1365], [-.0115, .0855, .1345], [-.021, .092, .126]], [.0006, .0018, .0012, .0018, .0006], 12, 4), 'skin', '#96553f');
  for (const s of [-1, 1]) {
    b.sph(.0185, 'hard', '#fbf6e8', [s * .0415, .1205, .0925], [1.12, .62, .5]).sph(.0098, 'hard', '#6b4a2c', [s * .0405, .1205, .0985], [1, 1.05, .5]).sph(.0052, 'hard', '#120d0a', [s * .0402, .1205, .1022], [1, 1, .5]).sph(.0021, 'hard', '#ffffff', [s * .0402 + .003, .1245, .1048]);
    b.add(taper([[s * .066, .1165, .084], [s * .056, .129, .0965], [s * .04, .1335, .1035], [s * .022, .1215, .1015]], [.0016, .0036, .0036, .0014], 9, 5), 'hard', '#2a1a12').add(taper([[s * .067, .125, .084], [s * .052, .1385, .099], [s * .034, .1385, .1055], [s * .02, .128, .105]], [.002, .0052, .005, .002], 9, 6), 'skin', mixHex(sk, skD, .45)).add(taper([[s * .06, .1085, .091], [s * .042, .1035, .1], [s * .025, .1095, .1025]], [.001, .0026, .001], 7, 5), 'skin', mixHex(sk, skD, .6));
    b.add(taper([[s * .015, .1445, .1165], [s * .036, .1535, .1155], [s * .058, .1545, .106], [s * .08, .144, .083]], [.0062, .0098, .0078, .002], 10, 6), 'hair', beard);
    b.add(sculpt(.017, .032, .025, [[s, 0, .3, .45, -.4], [s * .3, -.8, .3, .4, .1]], 14, 11), 'skin', skD, [s * .1, .115, -.006], [0, s * -.35, s * -.08]);
  }
  if (o.npc) { b.add(taper([[-.021, .046, .118], [0, .042, .123], [.021, .046, .118]], [.003, .007, .003], 5, 5), 'skin', '#a8604f'); for (let i = 0; i < 9; i++) { const a = 1.75 + i * .35; b.add(taper([[Math.sin(a) * .1, .2, Math.cos(a) * .11 - .02], [Math.sin(a) * .13, .08, Math.cos(a) * .13 - .02], [Math.sin(a) * .11, -.05 - (i % 2) * .02, Math.cos(a) * .12 - .02]], [.024, .028, .004], 8, 5), 'hair', hair); } } else {
  // Thin angular cheek scar and a catchlight, visible in the in-game portrait.
  if (main) {
    b.add(taper([[.042,.099,.098],[.05,.088,.095],[.065,.078,.084],[.069,.07,.079]],[.0008,.0026,.0016,.0005],6,5),'skin','#963b30');
    for(const s of [-1,1]) b.sph(.0021,'hard','#fffadc',[s*.041-.003,.123,.104]);
  }
  // a short beard: painted stubble (see skin above) and a thin row of hair along the jaw, chin and lip
  for (let i = 0; i < 25; i++) { const a = (i / 24 - .5) * 2.75, c = Math.cos(a), q = Math.sin(a), y = .012 + (1 - c) * .062, k = .0062 + .0022 * c; b.add(taper([[q * .0905, y + .024, .012 + c * .0905], [q * .0895, y + .006, .017 + c * .092], [q * .078, y - .013 - r() * .005, .017 + c * .08]], [k * .5, k, .0008], 6, 5), 'hair', i % 3 ? beard : '#5a3a2a'); }
  for (let i = 0; i < 7; i++) { const x = (i - 3) * .0075; b.add(taper([[x, .03, .1185 - Math.abs(x) * .3], [x * .95, .012, .117 - Math.abs(x) * .3], [x * .7, -.012 - r() * .005, .098]], [.003, .0066, .0008], 6, 5), 'hair', i % 2 ? beard : '#5a3a2a'); }
  for (const e of [-1, 1]) b.add(taper([[e * .002, .0665, .1275], [e * .017, .0655, .1255], [e * .034, .0535, .1165], [e * .0385, .036, .1075]], [.0045, .0066, .0052, .0008], 9, 6), 'hair', beard); }
  b.add(taper([[-.021, .049, .122], [0, .046, .1265], [.021, .049, .122]], [.002, .005, .002], 5, 5), 'skin', '#a8604f');
  // hair: a rounded crown combed back and to one side, short over the ears
  const h2 = o.npc ? hair : '#6b4029', h3 = o.npc ? hair : '#46271a';
  b.add(sculpt(.109, .104, .123, [[0, -.45, .9, .6, -.24], [.9, -.6, .3, .5, -.12], [-.9, -.6, .3, .5, -.12]], 26, 18), 'hair', hair, [0, .166, -.018]);
  for (let L = 0; L < 2; L++) for (let i = 0; i < 9; i++) { const u = (i + L * .5) / 8.5, x = lerp(-.082, .082, u), c = Math.pow(Math.max(0, 1 - (x / .108) ** 2), .8), up = .026 + .016 * Math.sin(u * 2.6 + .4) + .007 * Math.sin(i * 2.7 + L) - L * .01, sw = .016 + L * .006; b.add(taper([[x * .98, .184 + c * .014, .066 + c * .037], [x * 1.0 + sw * .3, .2 + c * (.034 + up), .05 + c * (.04 + .008 * Math.sin(i * 1.9))], [x + sw, .2 + c * (.05 + up * .75), -.008], [x * .98 + sw * 1.2, .176 + c * (.046 + up * .5), -.074], [x * .86 + sw, .13 + c * .02, -.122], [x * .7 + sw * .6, .078, -.126]], [.006, .0185, .022, .021, .015, .002], 15, 7), 'hair', (i + L) % 3 === 0 ? h2 : (i + L) % 3 === 1 ? hair : h3); }
  for (let i = 0; i < 13; i++) { const a = 1.0 + i * .357, S = Math.sin(a), C = Math.cos(a), ear = Math.abs(S) > .8 && C > -.45, y1 = ear ? .15 : .052 - (i % 2) * .012; b.add(taper([[S * .084, .222, C * .088 - .014], [S * .108, .186, C * .114 - .014], [S * .109, (y1 + .19) / 2, C * .117 - .014], [S * .097, y1, C * .108 - .012]], [.012, .021, .02, .003], 9, 6), 'hair', i % 3 === 1 ? h3 : hair); }
  for (let i = 0; i < 9; i++) { const a = Math.PI + (i - 4) * .24, S = Math.sin(a), C = Math.cos(a); b.add(taper([[S * .1, .15, C * .118 - .014], [S * .104, .1, C * .114 - .012], [S * .092, .05 - (i % 2) * .006, C * .102 - .01], [S * .08, .018 + (i % 3) * .006, C * .088 - .006]], [.012, .0215, .0185, .003], 10, 6), 'hair', i % 2 ? hair : h3); }
  for (const s of [-1, 1]) { b.add(taper([[s * .088, .206, .056], [s * .1, .17, .045], [s * .1025, .125, .034], [s * .1, .09, .034]], [.008, .013, .011, .004], 9, 6), 'hair', o.npc ? hair : '#3a2116'); if (main && !bst) for (let i = 0; i < 2; i++) b.add(taper([[s * (.09 + i * .006), .2, .046 - i * .03], [s * .112, .175, .03 - i * .036], [s * .111, .152, .016 - i * .04]], [.002, .0042, .001], 6, 4), 'hair', '#9a8672'); }
  if (!o.npc) for (const [x, q] of [[-.036, -.014], [.05, .02]]) b.add(taper([[x, .222, .085], [x * 1.2, .216, .112], [x * 1.5 + q, .182, .118], [x * 1.45 + q * 1.6, .152, .112]], [.007, .0075, .005, .0008], 10, 5), 'hair', h2);
  if (main) b.add(taper([[.052, .172, .1025], [.057, .157, .1085]], [.001, .0024], 4, 4), 'skin', '#b5705a').add(taper([[.061, .108, .0945], [.064, .09, .0965], [.061, .074, .0955]], [.0024, .0026, .0008], 6, 4), 'skin', '#b5705a');
  if (bst) { for (let i = 0; i < 6; i++) { const x = (i - 2.5) * .014; b.add(taper([[x, .064, .126 - Math.abs(x) * .4], [x * 1.05, .04, .134 - Math.abs(x) * .4]], [.0062, .0008], 3, 5), 'hard', '#efe6cd'); } for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.0165, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffb23a' })); e.position.set(s * .041, .1255, .104); e.scale.set(1.2, .62, .6); R.head.add(e); b.add(taper([[s * .078, .2, .035], [s * .125, .245, -.01], [s * .14, .27, -.09], [s * .115, .315, -.16]], [.024, .021, .014, .002], 7, 6), 'hard', '#b8a987'); } }
  R.head.add(b.mesh()); if (!bst) faceBits(R, sk, [.0415, .1205, .0935], [.0205, .0128, .0115], [0, .0478, .1235], [.017, .0062, .004]);

  /* arms: rolled sleeves, sinewy forearms */
  for (const s of [-1, 1]) {
    const A = limb(R.torso, s * (o.npc ? .213 : .224), .43, -.004), F = limb(A, s * .012, -.275, 0);
    b = new Body(); b.add(loft([[.042, .026, .032, -s * .03], [.026, .05, .056, -s * .02], [-.02, .067, .071, -s * .004], [-.08, .066, .069], [-.15, .058, .062, s * .004], [-.21, .055, .059, s * .008], [-.255, .058, .062, s * .01]], { seg: 18, sub: 4, mod: fold(15, .04) }), 'cloth', (x, y) => mixHex(slvD, slv, .55 + y * 1.2));
    b.add(loft([[-.266, .052, .054], [-.264, .064, .067], [-.238, .069, .072], [-.21, .066, .069], [-.206, .052, .055]], { seg: 18, sub: 2, mod: fold(3, .04) }), 'cloth', slvD, [s * .01, 0, 0]).add(loft([[-.236, .066, .069], [-.232, .073, .076], [-.216, .072, .075], [-.212, .064, .067]], { seg: 18, sub: 1, mod: fold(4, .05) }), 'cloth', slv, [s * .01, 0, 0]); A.add(b.mesh());
    b = new Body(); const ill = main && (s > 0 || bst), il = (x, y, z) => { const q = blotch(x, y, z, 1.6); return q > .55 ? '#6d1f2c' : mixHex('#4a3b46', '#1d161d', clamp(.35 + q * .35 - y, 0, 1)); };
    if (o.lab) b.add(loft([[.03, .06, .062], [-.1, .064, .066], [-.2, .052, .054], [-.225, .05, .05]], { seg: 14, mod: fold(9, .04) }), 'cloth', o.coat || '#e3e3d6');
    b.add(loft([[.03, .042, .044], [-.03, .05, .052], [-.09, .049, .047, s * .003, .003], [-.17, .035, .034], [-.225, .029, .026], [-.25, .03, .024]], { seg: 12 }), 'skin', ill ? il : (x, y) => mixHex(sk, skD, -y * 1.4));
    b.add(loft([[-.335, .022, .034], [-.31, .024, .044], [-.27, .021, .04], [-.24, .024, .028]], { seg: 10 }), 'skin', ill ? il : main && s < 0 ? '#3d2a20' : sk);
    for (let i = 0; i < 4; i++) { const z = .03 - i * .0195; b.add(taper([[0, -.322, z], [-s * .006, -.362, z + .002], [-s * .034, -.376, z + .002], [-s * .044, -.352, z]], [.0115, .012, .0105, .008], 7, 6), 'skin', ill ? '#2b2029' : main && s < 0 ? '#33221a' : i % 2 ? sk : '#e0b896'); }
    b.add(taper([[-s * .008, -.262, .032], [-s * .024, -.3, .05], [-s * .044, -.335, .036]], [.013, .0135, .009], 6, 6), 'skin', ill ? '#2b2029' : main && s < 0 ? '#3d2a20' : sk);
    if (s < 0 && !bst) b.add(loft([[-.205, .034, .032], [-.2, .039, .037], [-.17, .041, .039], [-.165, .036, .034]], { seg: 12, sub: 1 }), 'cloth', '#2f5160').rbox(.028, .024, .012, .006, 'hard', '#1d3440', [0, -.185, .04]);
    else if (main) { // what the bandage no longer hides
      b.add(loft([[-.105, .051, .05], [-.075, .056, .057], [-.03, .057, .058], [.0, .05, .052]], { seg: 14, sub: 3, dy: (a, t) => Math.sin(a * 3) * .012, mod: fold(14, .05) }), 'cloth', '#cfc3a2').add(taper([[.045, -.09, .02], [.07, -.16, .03], [.06, -.24, .01]], [.012, .012, .003], 6, 5), 'cloth', '#b9ab88'); for (let i = 0; i < 4; i++) b.add(taper([[0, -.374, .03 - i * .0195], [-s * .04, -.4, .032 - i * .02]], [.008, .0008], 3, 4), 'hard', '#17110f');
      const v = new Builder(); for (let i = 0; i < 7; i++) { const a = i * .95, p = []; for (let q = 0; q < 6; q++) { const y = -.09 - q * .038, R0 = .05 - q * .0042; p.push([Math.sin(a + Math.sin(q * 1.7 + i) * .35) * R0, y, Math.cos(a + Math.sin(q * 1.7 + i) * .35) * R0 * .96 + .002]); } v.add(taper(p, [.0045, .0065, .005, .0025], 12, 4), 'glow', '#ffffff'); } R.vein = v.done(false).children[0]; R.vein.material = new THREE.MeshBasicMaterial({ color: '#7a2a1a' }); F.add(R.vein); (R.veins = R.veins || []).push(R.vein);
    } else b.add(loft([[-.2, .035, .032], [-.13, .044, .042]], { seg: 12, sub: 2, mod: fold(8, .03) }), 'cloth', '#d8cdae');
    if (bst) { for (let i = 0; i < 4; i++) { const z = .034 - i * .0225; b.add(taper([[0, -.35, z], [-s * .012, -.44, z * 1.5 + .02], [-s * .05, -.55, z * 1.8 + .035]], [.014, .0115, .001], 6, 6), 'hard', '#17110f'); } for (let i = 0; i < 3; i++) b.add(taper([[s * .03, -.05 - i * .07, -.03], [s * .07, -.07 - i * .07, -.07], [s * .085, -.03 - i * .07, -.13]], [.018, .012, .001], 5, 5), 'hard', '#b8a987'); A.scale.setScalar(1.24); }
    F.add(b.mesh()); R[s > 0 ? 'aL' : 'aR'] = A; R[s > 0 ? 'fL' : 'fR'] = F;
  }

  /* legs: cargo trousers tucked in laced boots */
  for (const s of [-1, 1]) {
    const L = limb(R.hips, s * .09, -.08, 0), S = limb(L, 0, -.44, 0);
    b = new Body(); b.add(loft([[.06, .07, .085, -s * .01], [0, .098, .108], [-.12, .1, .108, s * .004], [-.26, .084, .092], [-.38, .073, .08], [-.45, .07, .076]], { seg: 16, mod: fold(13, .03) }), 'cloth', (x, y) => mixHex(pant, pantD, -y * 1.2));
    b.rbox(.045, .15, .115, .02, 'cloth', pantD, [s * .1, -.24, .004], [0, 0, s * .06]).rbox(.052, .05, .125, .014, 'cloth', pant, [s * .104, -.175, .004], [0, 0, s * .06]).sph(.009, 'hard', brass, [s * .134, -.19, .004]); L.add(b.mesh());
    b = new Body(); b.add(loft([[.05, .066, .072], [0, .075, .083, 0, .006], [-.07, .069, .076], [-.15, .07, .078, 0, -.008], [-.21, .078, .083, 0, -.004], [-.235, .06, .062]], { seg: 16, mod: fold(15, .04) }), 'cloth', (x, y) => mixHex(pantD, '#4a3824', -y * 3));
    b.add(patch([[-.045, .04], [.045, .04], [.05, -.05], [-.05, -.05]], (x, y) => .074 + Math.sqrt(Math.max(0, .0049 - x * x)) * .12, .012), 'cloth', o.lab || o.npc ? pantD : '#665035');
    b.add(loft([[-.44, .046, .058, 0, -.004], [-.4, .045, .06, 0, -.002], [-.345, .046, .055], [-.28, .056, .063, 0, -.004], [-.22, .064, .069, 0, -.004], [-.2, .068, .073], [-.186, .06, .065]], { seg: 16, sub: 3, mod: fold(16, .022) }), 'hard', (x, y) => mixHex(boot, '#5a4534', (y + .44) * 1.6)).add(sculpt(.055, .052, .122, [[0, .9, -.4, .5, -.12], [0, .7, .7, .5, -.1], [0, -1, 0, .7, -.18]], 20, 14), 'hard', boot, [0, -.402, .056]);
    b.add(sole(.262, .056, .044, .026), 'hard', '#15110e', [0, -.436, .045]).add(sole(.254, .053, .041, .012), 'hard', '#5a4636', [0, -.428, .045]).box(.082, .022, .078, 'hard', '#15110e', [0, -.457, -.042]).add(sculpt(.05, .03, .05, [[0, 1, 0, .6, .1]], 14, 9), 'hard', '#4a3b30', [0, -.4, .132]).add(patch([[-.024, -.2], [.024, -.2], [.027, -.36], [-.027, -.36]], (x, y) => .054 + Math.max(0, -y - .28) * .32, .008), 'hard', '#2a211b'); for (let i = 0; i < 5; i++) b.add(taper([[-.03, -.24 - i * .032, .066 + (i > 2 ? (i - 2) * .014 : 0)], [0, -.25 - i * .032, .076 + (i > 2 ? (i - 2) * .018 : 0)], [.03, -.24 - i * .032, .066 + (i > 2 ? (i - 2) * .014 : 0)]], [.0035, .0045, .0035], 4, 4), 'cloth', '#a08a64');
    b.ring(.062, .008, 'hard', leaD, [0, -.21, 0]); S.add(b.mesh()); R[s > 0 ? 'lL' : 'lR'] = L; R[s > 0 ? 'sL' : 'sR'] = S;
  }

  R.tails = []; if (main || o.lab) { const ct = o.coat || (o.lab ? '#e9e8dc' : '#415770'), cD = o.coatD || (o.lab ? '#c3c6b8' : '#1d242a'); for (let i = 0; i < 7; i++) { const a = .85 + i * (TAU - 1.7) / 6, g = limb(R.hips, Math.sin(a) * .184, .05, Math.cos(a) * .144); g.rotation.y = a; const q = new Body(), W = .1, H = o.lab ? .5 : .56, v = [], ix = [], N = 8, M = 8; for (let y = 0; y <= N; y++) for (let x = 0; x <= M; x++) { const t = y / N, u = x / M - .5, X = u * W * 2.15 * (1 + t * .62), R0 = .19 + t * .12; v.push(X, -H * t + (y === N && !o.lab ? Math.sin(x * 2.1 + i) * .014 : 0), .012 + t * t * .05 - (R0 - Math.sqrt(Math.max(.0001, R0 * R0 - X * X))) + (i % 2 ? .007 : 0) + Math.sin(u * 9 + i * 1.7) * .012 * t); } for (let y = 0; y < N; y++) for (let x = 0; x < M; x++) { const p = y * (M + 1) + x; ix.push(p, p + M + 1, p + 1, p + 1, p + M + 1, p + M + 2); } const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); cg.setIndex(ix); cg.computeVertexNormals(); q.add(cg, 'cloth', (x, y) => y < -H + .05 ? mixHex(cD, '#0f1418', o.lab ? 0 : .35) : mixHex(ct, cD, -y * 1.3)); g.add(q.mesh()); R.tails.push({ g, a, k: 1 }); } if (main) for (const s of [-1, 1]) { const g = limb(R.torso, s * .04 - .03, .55, -.12), q = new Body(); q.add(rag(.1, s > 0 ? .42 : .32, rng(40 + s), -.12), 'cloth', (x, y) => mixHex('#e84029', '#922319', -y * 1.7)); g.add(q.mesh()); R.tails.push({ g, a: Math.PI, k: 1.7, sc: 1 }); } }
  /* machete */
  R.weapon = limb(R.fR, .01, -.325, .006); b = new Body(); const bl = new THREE.Shape(); bl.moveTo(-.022, 0); bl.lineTo(-.024, .3); bl.quadraticCurveTo(-.03, .46, .012, .56); bl.quadraticCurveTo(.052, .5, .046, .36); bl.lineTo(.024, .02); bl.closePath();
  const bg = new THREE.ExtrudeGeometry(bl, { depth: .008, bevelEnabled: true, bevelThickness: .003, bevelSize: .006, bevelSegments: 1, curveSegments: 6 }); bg.translate(0, 0, -.004); bg.rotateX(Math.PI / 2); bg.rotateZ(Math.PI / 2);
  b.add(bg, 'hard', (x, y, z) => y < -.014 ? '#f4f6f0' : z > .42 && y > .0 ? '#a08d80' : '#aeb7b4', [0, 0, .075]).add(taper([[0, .004, -.075], [0, 0, 0], [0, 0, .075]], [.021, .0165, .019], 6, 8), 'cloth', '#4a2c20').box(.03, .06, .014, 'hard', brass, [0, 0, .078]).sph(.02, 'hard', brass, [0, .004, -.082]);
  R.blade = b.mesh(); R.weapon.add(R.blade); if (o.npc || o.lab) R.blade.visible = false; if (!o.npc) R.head.scale.setScalar(.93); R.gun = limb(R.fR, .008, -.32, .008); b = new Body(); b.rbox(.034, .235, .046, .008, 'hard', '#2c3235', [0, -.075, .03]).rbox(.03, .2, .03, .006, 'hard', '#454e52', [0, -.07, -.004]).rbox(.034, .046, .125, .01, 'hard', '#5b3a28', [0, .008, -.045], [.18, 0, 0]).box(.008, .05, .035, 'hard', '#23282a', [0, -.05, -.03]).box(.008, .014, .014, 'hard', '#efe7cf', [0, -.185, .058]); R.gun.add(b.mesh()); R.gun.visible = false; R.tip = limb(R.weapon, 0, -.01, .62); R.mid = limb(R.weapon, 0, 0, .16); if (bst) { R.tip = limb(R.fR, .04, -.58, .04); R.mid = limb(R.fR, 0, -.3, 0); }
  // what the infection adds: veins climb from the sick arm over the neck and face, then the arm starts to grow bone
  if (main && !bst) {
    const vm = new THREE.MeshBasicMaterial({ color: new THREE.Color('#5c1020').convertSRGBToLinear() }), vein = (J, L) => { const q = new Builder(); for (const [p, k] of L) q.add(taper(p.map(v => [v[0] * 1.085, v[1], v[2] * 1.06]), p.map((_, i) => k * 1.5 * (1 - i / p.length * .75)), p.length * 4, 5), 'glow', '#ffffff'); const m = q.done(false).children[0]; m.material = vm; m.visible = false; J.add(m); return m; };
    const spur = L => { const q = new Body(); for (const [y, a, l] of L) q.add(taper([[Math.sin(a) * .03, y, Math.cos(a) * .03], [Math.sin(a) * (.05 + l * .5), y + .012, Math.cos(a) * (.05 + l * .5)], [Math.sin(a) * (.05 + l), y + .05, Math.cos(a) * (.05 + l)]], [.014, .009, .0008], 6, 5), 'hard', '#d8c8a4'); const m = q.mesh(); m.visible = false; m.userData.grow = 1; R.fL.add(m); return m; };
    R.rot = [[vein(R.head, [[[[.05, -.03, .05], [.066, .012, .058], [.073, .05, .056], [.071, .085, .066]], .0042], [[[.066, .012, .058], [.06, .036, .078], [.056, .06, .089]], .0032]])],
      [vein(R.head, [[[[.071, .085, .066], [.07, .125, .07], [.062, .158, .074]], .0038], [[[.056, .06, .089], [.045, .084, .1], [.034, .1, .105]], .003], [[[.073, .05, .056], [.079, .075, .03], [.08, .11, .012]], .0034]]), spur([[-.1, 1.2, .07], [-.17, 1.9, .085]])],
      [vein(R.head, [[[[.034, .1, .105], [.022, .075, .109], [.02, .05, .106]], .003], [[[.062, .158, .074], [.04, .176, .086], [.01, .168, .096]], .0032], [[[-.05, -.03, .05], [-.064, .02, .06], [-.066, .07, .07], [-.05, .09, .095]], .0036]]), spur([[-.05, .7, .09], [-.13, 2.5, .1], [-.21, 1.4, .08], [-.06, 2.1, .07]])]];
  }
  R.joints = [R.hips, R.torso, R.head, R.aL, R.aR, R.fL, R.fR, R.lL, R.lR, R.sL, R.sR, R.weapon]; return R;
}

/* ================= MUTANTS =================
   They were townspeople: torn clothes stay on, the body underneath has gone wrong, and no two halves match.
   0: phase 1, corrupted neighbour. 1: phase 2 blue, crawler. 2: phase 2 red, carrier with an open chest. */
const KIND = [
  { name: 'Evre 1', hp: 3, sp: [2.3, 3], r: .36, sk: ['#8b8c80', '#93897b', '#7d8580'], dk: '#474a46', claw: '#6b4a2a', eye: '#ffd98a', scale: 1, lean: .62 },
  { name: 'Evre 2 mavi', hp: 3.4, sp: [3.7, 4.4], r: .36, sk: ['#5d7078', '#566a75'], dk: '#1f2c35', claw: '#d8d6c4', eye: '#8ffbff', scale: 1.02, lean: 1.12 },
  { name: 'Evre 2 kırmızı', hp: 9, sp: [1.9, 2.2], r: .66, sk: ['#8a4a3f', '#7f4238'], dk: '#3a1513', claw: '#2b1c18', eye: '#ffb347', scale: 1.24, lean: .5 },
  { name: 'Evre 3 tükürücü', hp: 4.2, sp: [2.0, 2.4], r: .42, sk: ['#7f8a58', '#73804f'], dk: '#36401f', claw: '#4b4a22', eye: '#d8ff7a', scale: 1.08, lean: .5, core: ['#e8ff8a', '#7ab52e'] },
  { name: 'Bekçi', hp: 42, sp: [2.0, 2.0], r: .95, sk: ['#6b4650'], dk: '#24141c', claw: '#1a1214', eye: '#ff6a3a', scale: 1.78, lean: .5 },
  { name: 'Boğulmuş', hp: 4.4, sp: [1.7, 2.3], r: .4, sk: ['#7fa09a', '#6f938f'], dk: '#2c4a4c', claw: '#3d5548', eye: '#e8fff4', scale: 1.1, lean: .7 },
  { name: 'Kök', hp: 29, sp: [0, 0], r: .85, sk: ['#8f3040'], dk: '#4a1420', claw: '#4a1420', eye: '#ff8a4a', scale: 1, lean: 0 },
  { name: 'Kalkanlı', hp: 6, sp: [1.7, 2.1], r: .46, sk: ['#84867c'], dk: '#3f4441', claw: '#5a432c', eye: '#ffb45a', scale: 1.14, lean: .3 },
  { name: 'Avcı', hp: 4.6, sp: [2.7, 3.2], r: .36, sk: ['#46505a'], dk: '#2c343c', claw: '#2c343c', eye: '#e0472c', scale: 1, lean: 0 },
  { name: 'Korkuluk', hp: 26, sp: [6, 6], r: .5, sk: ['#c9b07a'], dk: '#4b3a28', claw: '#4b3a28', eye: '#ffb04a', scale: 1.5, lean: 0 },
  { name: 'Dalgıç', hp: 44, sp: [2.4, 2.4], r: .8, sk: ['#8a7a52'], dk: '#4b4230', claw: '#4b4230', eye: '#8fe8ff', scale: 1.7, lean: 0 }
];
/* who they were: eight townspeople, so a crowd is not one man copied eight times */
const FOLK = [
  { s: '#8f3f36', s2: '#5e2925', p: '#3d4856' }, // farmer, straw hat
  { s: '#7f6a86', s2: '#54445c', p: '#54445c', skirt: '#54445c', hair: '#5a3722', w: .9 }, // long hair, long skirt
  { s: '#c9c3ae', s2: '#8d8672', p: '#5a5246', belly: 1, w: 1.12 }, // the big one in an undershirt
  { s: '#4b5058', s2: '#2c3036', p: '#3a3f47', tie: '#a03226', w: .92, h: 1.1 }, // suit and tie
  { s: '#4a6078', s2: '#33414f', p: '#5b5648', vest: '#e07a2a', hat: 'hard' }, // site worker
  { s: '#8fb5a8', s2: '#5f8a7e', p: '#8fb5a8', hat: 'nurse', hair: '#2c211c', w: .92 }, // nurse
  { s: '#6b7a4a', s2: '#465232', p: '#3b434e', hood: '#5d6b40' }, // hooded coat
  { s: '#3b4b66', s2: '#27324a', p: '#2c3444', hat: 'police' } // policeman
];
FOLK[0].hat = 'straw';
const OUTFIT = [{ s: '#8f3f36', s2: '#5e2925', p: '#3d4856' }, { s: '#9db3a8', s2: '#6f8a80', p: '#9db3a8' }, { s: '#4a5c70', s2: '#33414f', p: '#3c4a5a' }, { s: '#a08a58', s2: '#6d5c38', p: '#4b4234' }];
const blotch = (x, y, z, k = 1) => Math.sin(x * 23 * k + y * 11 * k) * Math.sin(y * 19 * k - z * 13 * k) + Math.sin(z * 29 * k + x * 7 * k) * .6;
// every look is built once; each enemy after that is a cheap copy that shares the shapes
const MUTS = {}, LOOKS = [8, 3, 2, 3, 1, 4, 1, 2];
function makeMutant(seed = 1, kind = 0) {
  const n = LOOKS[kind] || 1, v = (seed % n + n) % n, key = kind + ':' + v, T = MUTS[key] || (MUTS[key] = buildMutant(v + 1, kind)), R = cloneRig(T), j = .96 + Math.random() * .08; R.root.scale.multiplyScalar(j); R.scale *= j; return R;
}
// the same geometry again with its own material, so one of them can flash without the others
function cloneRig(T) {
  const T0 = T.mat || charMat, map = new Map(), root = T.root.clone(true), mat = T0.clone(); mat.onBeforeCompile = T0.onBeforeCompile; mat.emissive = new THREE.Color(0);
  const walk = (a, b) => { map.set(a, b); if (b.material === T0) b.material = mat; else if (b.material && (b.material.isMeshBasicMaterial || b.isSprite)) b.material = b.material.clone(); a.children.forEach((c, i) => walk(c, b.children[i])); }; walk(T.root, root);
  const R = {}, g = q => q && q.isObject3D ? map.get(q) : q; for (const k in T) { const q = T[k]; R[k] = Array.isArray(q) ? q.map(e => e.isObject3D ? map.get(e) : { ...e, g: g(e.g) }) : g(q); } R.mat = mat; if (!R.scale) R.scale = 1; return R;
}
function buildMutant(seed = 1, kind = 0) {
  const K = KIND[kind], r = rng(seed * 97 + kind * 13 + 5), root = new THREE.Group(), mat = charMat.clone(); mat.onBeforeCompile = charMat.onBeforeCompile; mat.emissive = new THREE.Color(0);
  const R = { root, mat, kind, rags: [], eyes: [] }, sk = K.sk[seed % K.sk.length], dk = K.dk, riot = kind === 7, O = kind === 0 ? FOLK[(seed - 1) % FOLK.length] : riot ? { s: '#2f3a48', s2: '#1e2630', p: '#2a323d' } : OUTFIT[(seed * 7 + 1) % OUTFIT.length], raw = '#8c2230', rawD = '#3d0a14', bone = '#cfc4a2', boneD = '#8d7f5e', red = kind === 2 || kind === 4, blue = kind === 1, acid = kind === 3;
  let fo = seed; const flesh = (x, y, z) => { const n = blotch(x + fo, y + fo * 1.7, z, .8); return n > 1.12 ? mixHex(mixHex(sk, dk, .6), rawD, (n - 1.12) * 4) : mixHex(sk, dk, clamp(.3 + n * .3 - y * .1, 0, 1)); }, fold = (n, a) => (q, t) => 1 + a * Math.sin(q * 2 + t * n) * Math.sin(t * n * 1.7 + 1) + a * .6 * Math.sin(q * 5 - t * n * 1.3), torn = (n, h) => (a, t) => t < .22 ? (Math.sin(a * n + seed) * .5 + Math.sin(a * n * 2.3) * .5) * h * (1 - t / .22) : 0;
  const strip = (parent, w, l, c, p, ry) => { const g = limb(parent, ...p); g.rotation.y = ry; const q = new Body(); q.add(rag(w, l, r), 'cloth', (x, y) => mixHex(c, '#1b1714', -y / l * .6)); g.add(q.mesh(mat)); R.rags.push({ g, ph: r() * 6, ry }); };
  const sores = (b, x, y, z, R0, n, dir) => { for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R0, s = R0 * (.2 + r() * .3) * (1 - d / R0 * .4), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * .9, pz = z + dir * (R0 * .55 - d * .5); b.sph(s, 'flesh', mixHex(sk, raw, .35 + r() * .4), [px, py, pz]).sph(s * .45, 'flesh', '#d8b45a', [px + s * .2, py + s * .35, pz + dir * s * .72]); } };
  const legY = blue ? .92 : .86; R.hipY = legY; R.hips = limb(root, 0, legY, 0); R.torso = limb(R.hips, 0, .05, 0); let b = new Body();

  /* hips and what is left of the trousers */
  const hw = red ? 1.55 : 1; b.add(loft([[-.13, .085 * hw, .09 * hw], [-.07, .135 * hw, .108 * hw], [.02, .14 * hw, .108 * hw], [.1, .125 * hw, .098 * hw]], { seg: 16, mod: fold(9, .03) }), 'cloth', (x, y) => mixHex(O.p, '#1b1c1e', .2 - y)); if (!blue) b.add(taper([[-.135 * hw, .075, .02], [0, .06, .112 * hw], [.135 * hw, .08, .02], [0, .075, -.105 * hw], [-.135 * hw, .075, .02]], [.013, .016, .013], 18, 5), 'hard', '#3a2a20'); R.hips.add(b.mesh(mat));

  /* torso */
  const T = acid ? [[0, .125, .1], [.1, .155, .155, 0, .035], [.21, .185, .205, 0, .055], [.33, .175, .165, 0, .025], [.43, .18, .125, .01, -.014], [.5, .13, .1, .01, -.02], [.55, .07, .065, 0, .004]] : red ? [[0, .19, .15], [.12, .22, .19, .01], [.26, .3, .235, .02, .01], [.4, .33, .22, .03, -.01], [.52, .24, .17, .02, -.03], [.6, .1, .1, .05, 0]] : blue ? [[0, .088, .075], [.1, .07, .066], [.22, .125, .125, 0, .01], [.36, .165, .16, 0, .01], [.47, .15, .125, 0, -.012], [.55, .08, .075]] : [[0, .115, .09], [.1, .098, .082], [.22, .14, .118, 0, .008], [.34, .178, .14, 0, .008], [.43, .19, .13, .01, -.014], [.5, .135, .1, .01, -.02], [.55, .066, .062, 0, .004]];
  const zS = (x, y, back) => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < y) i++; const p = T[i], q = T[i + 1], t = clamp((y - p[0]) / (q[0] - p[0]), 0, 1), ox = lerp(p[3] || 0, q[3] || 0, t); return lerp(p[4] || 0, q[4] || 0, t) + (back ? -1 : 1) * lerp(p[2], q[2], t) * Math.sqrt(Math.max(.05, 1 - ((x - ox) / lerp(p[1], q[1], t)) ** 2)); };
  b = new Body(); b.add(loft(T, { seg: 24, sub: 4, mod: (a, t) => 1 + (blue ? .045 * Math.sin(t * 46) * Math.abs(Math.sin(a)) : .035 * Math.sin(a * 4) * Math.sin(t * 14)) + (!red && Math.cos(a) > .1 && t < .34 ? -.1 : 0) }), blue ? 'skin' : 'flesh', flesh);
  if (!red) { // open side: the ribs show through
    const k = blue ? .82 : 1, pts = []; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, q = .8 + r() * .45; pts.push([(-.055 + Math.sin(a) * .08 * q) * k, .315 + Math.cos(a) * .1 * q]); } b.add(patch(pts, (x, y) => zS(x, y) - .003, .01), 'flesh', (x, y) => mixHex(rawD, raw, .2 + Math.sin(y * 120 + x * 40) * .35)); for (let i = 0; i < 13; i++) { const [x, y] = pts[i], [u, v] = pts[(i + 1) % 13]; b.add(taper([[x, y, zS(x, y) + .003], [u, v, zS(u, v) + .003]], [.01, .007], 2, 5), 'flesh', dk); }
    for (let i = 0; i < 5; i++) { const y = .232 + i * .04, p = (x, y) => [x * k, y, zS(x * k, y) + .006]; b.add(taper([p(-.145, y + .03), p(-.1, y + .006), p(-.045, y - .004), p(.004, y + .012)], [.005, .0105, .01, .003], 9, 5), 'hard', (x, y2) => mixHex(bone, '#5a2a22', Math.abs(blotch(x, y2, i)) * .4)); }
  }
  for (let i = 0; i < 9; i++) { const y = .05 + i * .058, l = blue ? .07 + Math.sin(i / 8 * 3) * .15 : .02 + Math.sin(i / 8 * 3) * .02, z = zS(0, y, true); b.add(taper([[0, y, z + .02], [0, y + .014, z - l * .5], [0, y - l * .3, z - l]], [.02, .013, .002], 5, 6), 'hard', blue ? '#aeb4a6' : boneD); }
  if (kind === 0 || riot) { // the shirt: sunk below the skin where it has been torn away
    b.add(loft([[.03, .142, .112], [.12, .138, .115, 0, .004], [.24, .162, .138, 0, .008], [.35, .194, .156, 0, .008], [.44, .206, .146, .01, -.014], [.505, .15, .115, .01, -.02]], { seg: 28, sub: 4, open: true, dy: torn(5, .07), mod: (a, t) => { const q = Math.atan2(Math.sin(a), Math.cos(a)); return (!riot && !O.belly && !O.hood && q > -1.25 && q < .22 && t > .2 + .08 * Math.sin(q * 9) && t < .86 ? .72 : 1) * fold(11, .035)(a, t); } }), 'cloth', (x, y, z) => blotch(x, y, z, .7) > .85 ? '#4a1518' : mixHex(O.s, O.s2, .25 + Math.sin(y * 60) * (seed % 2 ? .35 : .05) + (y < .1 ? .3 : 0)));
    if (!riot) sores(b, .13, .43, -.06, .07, 9, -1);
    if (O.belly) b.add(sculpt(.205, .185, .2, [[.3, -.3, .9, .3, .06]], 22, 16), 'cloth', (x, y, z) => y < -.1 ? mixHex(sk, raw, .25) : blotch(x, y, z, .8) > .7 ? '#7a3a2e' : mixHex(O.s, O.s2, .2 - y), [0, .19, .06]).add(patch([[-.05, .3], [.04, .32], [.07, .2], [.0, .14], [-.07, .2]], (x, y) => .06 + .2 * Math.sqrt(Math.max(.05, 1 - (x / .205) ** 2 - ((y - .19) / .185) ** 2)) + .004, .008), 'flesh', '#6d1a24');
    if (O.tie) { b.add(taper([[0, .5, .1], [.006, .4, .16], [-.012, .24, .165], [.02, .06, .15]], [.014, .022, .034, .012], 10, 5), 'cloth', O.tie); for (const e of [-1, 1]) b.add(taper([[e * .05, .52, .085], [e * .075, .4, .15], [e * .03, .24, .165], [e * .06, .04, .14]], [.018, .036, .026, .02], 10, 5), 'cloth', '#3a3f47'); }
    if (O.vest) { const op = (a, t) => (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .38 ? .84 : 1) * (1 + .02 * Math.sin(a * 5 + t * 9)); b.add(loft([[.02, .162, .134], [.14, .162, .138, 0, .004], [.26, .186, .162, 0, .008], [.37, .212, .172, 0, .006], [.45, .206, .152, .01, -.014], [.505, .152, .118, .01, -.02]], { seg: 30, sub: 3, open: true, mod: op }), 'cloth', (x, y) => (y > .1 && y < .145) || (y > .26 && y < .305) ? '#e8e4c4' : mixHex(O.vest, '#8a4518', .1 + Math.sin(y * 40) * .12)); }
    if (riot) { const pl = '#39434d', pd = '#20272d'; b.add(sculpt(.205, .17, .1, [[.4, .4, .9, .3, .07], [-.4, .4, .9, .3, .07], [0, 0, 1, .16, -.06]], 24, 18), 'hard', (x, y) => mixHex(pd, pl, .5 + y * 3), [0, .335, .085]).rbox(.26, .055, .03, .012, 'hard', '#d8dcd2', [0, .385, .19], [-.16, 0, 0]); for (let i = 0; i < 3; i++) b.rbox(.27 - i * .02, .05, .05, .015, 'hard', i % 2 ? pd : pl, [0, .19 - i * .06, .13 - i * .004]); for (const e of [-1, 1]) b.add(sculpt(.1, .075, .105, [[0, 1, 0, .6, .1]], 14, 10), 'hard', pl, [e * .2, .455, -.01], [0, 0, e * -.35]).rbox(.05, .2, .02, .008, 'hard', pd, [e * .1, .47, .1], [.6, 0, 0]); b.rbox(.3, .32, .1, .03, 'cloth', pd, [0, .32, -.15]).rbox(.07, .12, .05, .014, 'hard', '#14181b', [-.15, .1, .13]); sores(b, .15, .46, .07, .045, 6, 1); } }
  if (blue) { sores(b, -.07, .42, -.1, .055, 7, -1); }
  if (acid) { // a swollen sac glows under the skin
    sores(b, .1, .45, -.04, .09, 12, -1); sores(b, -.13, .4, .02, .07, 8, 1); R.core = new THREE.Mesh(new THREE.SphereGeometry(.115, 16, 12), new THREE.MeshBasicMaterial({ color: '#9fd84a' })); R.core.position.set(.05, .19, zS(.05, .19) - .05); R.torso.add(R.core); R.coreH = halo('#9fd84a', .8); R.coreH.position.copy(R.core.position); R.coreH.position.z += .1; R.torso.add(R.coreH); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, p = k => [.05 + Math.cos(a) * k, .19 + Math.sin(a) * k, zS(.05 + Math.cos(a) * k, .19 + Math.sin(a) * k) + .006]; b.add(taper([p(.085), p(.12), p(.16)], [.007, .011, .002], 6, 5), 'flesh', i % 2 ? '#5f7a2a' : dk); } }
  if (red) { // the chest has opened: ribs like fingers around a burning core
    const cy = .3; b.add(sculpt(.135, .165, .06, [[0, 0, 1, .7, -.55]], 20, 14), 'flesh', (x, y, z) => mixHex(rawD, raw, .25 + Math.sin(y * 70 + x * 30) * .3), [0, cy, zS(0, cy) - .015]);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const y = cy + .13 - i * .062, z = zS(s * .15, y); b.add(taper([[s * .185, y + .02, z - .03], [s * .15, y + .012, z + .05], [s * .075, y - .004, z + .095], [s * (.018 + (i % 2) * .02), y - .02, z + .07]], [.022, .02, .014, .002], 9, 6), 'hard', (x, y2) => mixHex(bone, '#6a2a20', Math.abs(x) > .13 ? .6 : .05)); }
    R.core = new THREE.Mesh(new THREE.SphereGeometry(.07, 14, 10), new THREE.MeshBasicMaterial({ color: '#ff9a3a' })); R.core.position.set(0, cy, zS(0, cy) + .008); R.torso.add(R.core); R.coreH = halo('#ff7a2a', .7); R.coreH.position.copy(R.core.position); R.coreH.position.z += .06; R.torso.add(R.coreH);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.add(taper([[Math.cos(a) * .06, cy + Math.sin(a) * .07, zS(0, cy) + .01], [Math.cos(a) * .16, cy + Math.sin(a) * .17, zS(Math.cos(a) * .16, cy + Math.sin(a) * .17) + .004], [Math.cos(a) * .24, cy + Math.sin(a) * .24, zS(Math.cos(a) * .24, cy + Math.sin(a) * .2) + .002]], [.009, .012, .002], 7, 5), 'flesh', '#c25a35'); }
    sores(b, -.27, .47, -.02, .17, 14, -1); sores(b, -.4, .4, .02, .07, 6, 1); b.add(sculpt(.16, .15, .17, [[.4, .1, 1, .3, .1]], 16, 12), 'flesh', flesh, [-.27, .47, -.02]);
    // someone else's face, half swallowed by the shoulder
    b.add(sculpt(.078, .135, .075, [[.42, .24, .9, .2, -.42], [-.42, .24, .9, .2, -.42], [0, -.55, .85, .34, -.55], [0, .05, 1, .14, .22], [.7, -.05, .7, .2, .12], [-.7, -.05, .7, .2, .12], [.4, .5, .8, .16, .1], [-.4, .5, .8, .16, .1]], 26, 22), 'flesh', (x, y, z) => Math.min(Math.hypot(x - .03, y - .03), Math.hypot(x + .03, y - .03)) < .019 || Math.hypot(x, (y + .066) * .62) < .027 ? '#140306' : mixHex(mixHex(bone, '#9a8f86', .5), raw, clamp(Math.abs(blotch(x, y, z, 1.4)) * .45 - .1, 0, .6)), [-.29, .5, .135], [-.3, -.3, .32]);
    for (let i = 0; i < 6; i++) { const a = -1.1 + i * .44; b.add(taper([[-.29 + Math.sin(a) * .06, .5 + Math.cos(a) * .1, .17], [-.29 + Math.sin(a) * .13, .5 + Math.cos(a) * .17, .11], [-.27 + Math.sin(a) * .2, .48 + Math.cos(a) * .2, .0]], [.005, .012, .006], 7, 5), 'flesh', i % 2 ? raw : '#a8543f'); } for (let i = 0; i < 5; i++) b.add(taper([[-.305 + i * .011, .468, .19], [-.302 + i * .011, .448, .192]], [.0055, .001], 3, 4), 'hard', '#d8cba0');
    b.add(loft([[.02, .235, .185], [.12, .25, .215, .01], [.2, .285, .235, .02, .008]], { seg: 24, open: true, dy: (a, t) => t > .75 ? Math.sin(a * 6) * .05 : 0, mod: fold(9, .03) }), 'cloth', (x, y) => mixHex(O.s, '#1c1614', .45)); }
  R.torso.add(b.mesh(mat));
  if (kind === 5) for (let i = 0; i < 7; i++) { const a = r() * TAU; strip(R.torso, .05 + r() * .05, .35 + r() * .4, i % 2 ? '#4f6b3a' : '#38543a', [Math.sin(a) * .15, .3 + r() * .1, Math.cos(a) * .12], a); }
  if (O.skirt) { const q = new Body(); q.add(loft([[-.5, .27, .26], [-.38, .245, .23], [-.2, .2, .185], [-.02, .155, .135], [.09, .13, .108]], { seg: 26, sub: 4, open: true, dy: torn(7, .16), mod: (a, t) => 1 + .07 * (1 - t) * Math.sin(a * 9) }), 'cloth', (x, y, z) => blotch(x, y, z, .8) > .95 ? '#3a1216' : mixHex(O.skirt, '#1b1714', -y * .9)); R.hips.add(q.mesh(mat)); }
  if (kind === 0) for (let i = 0; i < 3; i++) strip(R.torso, .08 + r() * .05, .16 + r() * .2, O.s, [(i - 1) * .085, .1, .11], 0); if (!blue) for (let i = 0; i < 3; i++) { const a = r() * TAU; strip(R.hips, .1, .18 + r() * .2, O.s2, [Math.sin(a) * .14 * hw, .03, Math.cos(a) * .115 * hw], a); }

  /* head */
  R.head = limb(R.torso, red ? .09 : 0, red ? .55 : .52, red ? .05 : .035); const H = new THREE.Group(); R.head.add(H); b = new Body(); const eye = (x, y, z, s) => { const e = new THREE.Mesh(new THREE.SphereGeometry(s, 8, 6), new THREE.MeshBasicMaterial({ color: K.eye })); e.position.set(x, y, z); H.add(e); R.eyes.push(e); };
  const tooth = (x, y, z, l, up, w = .007) => b.add(taper([[x, y, z], [x * 1.02, y + up * l * .55, z + .006], [x * .95 + (r() - .5) * .008, y + up * l, z - .003]], [w, w * .85, .001], 4, 5), 'hard', ['#b59a5c', '#cdb67c', '#8d6f3a'][r() * 3 | 0]);
  if (blue) { // long jaws, a row of small eyes, no nose
    b.add(taper([[0, -.08, -.06], [0, .0, -.03], [0, .06, .01]], [.06, .05, .055], 7, 9), 'flesh', flesh);
    b.add(sculpt(.092, .098, .205, [[0, .35, -1, .7, .2], [.75, .12, .55, .22, .1], [-.75, .12, .55, .22, .1], [0, .5, .8, .35, -.12], [.6, -.4, .6, .3, -.18], [-.6, -.4, .6, .3, -.18], [.5, .42, .5, .2, -.16], [-.5, .42, .5, .2, -.16], [.35, .2, .95, .2, -.1], [-.35, .2, .95, .2, -.1], [0, .5, .75, .2, .1], [.8, -.1, .5, .25, -.16], [-.8, -.1, .5, .25, -.16]], 34, 26), 'hard', (x, y, z) => { const q = blotch(x, y, z, 1.4), e = z + q * .018; return y < -.03 ? mixHex(raw, rawD, .4 + q * .3) : e > .035 ? mixHex('#b9b49c', '#5b4a3c', clamp(.3 + q * .35 + (Math.abs(x) > .05 ? .25 : 0), 0, 1)) : e > .012 ? '#5a1a20' : mixHex(sk, dk, clamp(.45 + q * .3, 0, 1)); }, [0, .095, .06]); for (let i = 0; i < 7; i++) { const a = 1.7 + i * .46; b.add(taper([[Math.sin(a) * .075, .15, Math.cos(a) * .1 - .02], [Math.sin(a) * .13, .08, Math.cos(a) * .15 - .03], [Math.sin(a) * .13, -.08 - r() * .1, Math.cos(a) * .15 - .02]], [.011, .01, .001], 8, 4), 'hair', '#14110f'); }
    for (let i = 0; i < 6; i++) b.add(taper([[0, .175 - i * .004, .1 - i * .055], [0, .215 + i * .008, .06 - i * .06], [0, .2 + i * .02, -.02 - i * .065]], [.012, .009, .001], 5, 5), 'hard', '#aeb4a6'); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) tooth(s * (.03 + .036 * Math.sin((i + 1) / 10 * 2.6)), .045, .225 - i * .02, .028 + r() * .034, -1, .0062);
    for (const s of [-1, 1]) b.add(taper([[s * .012, .118, .245], [s * .02, .135, .232], [s * .022, .147, .212]], [.002, .0065, .002], 5, 5), 'hard', '#170a0a').add(taper([[s * .03, .155, .2], [s * .062, .14, .13], [s * .078, .12, .05]], [.002, .007, .003], 8, 5), 'flesh', '#4a1018'); // blind: only slits where a face was
  } else {
    const kH = red ? .92 : 1, side = seed % 2 ? 1 : -1; // one half has kept its skin, the other is bone
    b.add(taper([[0, -.08, -.05], [0, -.01, -.022], [0, .06, .0]], [red ? .15 : .058, red ? .1 : .05, red ? .07 : .052], 7, 9), 'flesh', flesh); for (const s of [-1, 1]) b.add(taper([[s * .055, -.05, .0], [s * .042, .01, .035], [s * .046, .07, .05]], [.011, .008, .006], 6, 5), 'flesh', raw);
    const skull = (x, y, z) => { const n = [x / .108, y / .142, z / .135], e = Math.min(Math.hypot(n[0] - .4, n[1] - .02, (n[2] - .72) * .8), Math.hypot(n[0] + .4, n[1] - .02, (n[2] - .72) * .8)), ns = Math.hypot(n[0] * 1.3, n[1] + .28, n[2] - .92), q = blotch(x, y, z, 1.3); if (e < .36) return mixHex('#0b0304', '#4a1018', Math.pow(e / .36, 2)); if (ns < .17) return '#1c0508'; const bare = x * side + q * .014 < -.012 + (n[1] > .5 ? .04 : 0); return bare ? mixHex(bone, '#6e4a34', clamp(.25 + q * .35 + (e < .5 ? .4 : 0), 0, 1)) : n[1] < -.42 ? mixHex(raw, rawD, .3 + q * .3) : mixHex(sk, dk, clamp(.25 + q * .35 + (e < .55 ? .45 : 0), 0, 1)); };
    b.add(sculpt(.108 * kH, .142 * kH, .135 * kH, [[.42, .03, .9, .26, -.36], [-.42, .03, .9, .26, -.36], [0, -.22, .97, .13, -.2], [.4, .32, .88, .2, .09], [-.4, .32, .88, .2, .09], [.76, -.2, .55, .22, .1], [-.76, -.2, .55, .22, .1], [.74, -.62, .4, .32, -.24], [-.74, -.62, .4, .32, -.24], [side * .8, .55, .1, .3, .13], [side * -.55, .75, .3, .22, -.13], [0, -.85, -.2, .5, -.25], [0, .4, -1, .6, .1]], 36, 28), 'flesh', skull, [0, .16, .025]);
    for (let i = 0; i < 9; i++) { const a = side * (.3 + i * .32), y = .25 - (i % 3) * .02; b.add(taper([[Math.sin(a) * .07, y + .035, Math.cos(a) * .08 + .01], [Math.sin(a) * .115, y - .05, Math.cos(a) * .125 + .015], [Math.sin(a) * (.115 + r() * .02), y - .17 - r() * .08, Math.cos(a) * .12 + .02]], [.012, .01, .001], 8, 4), 'hair', '#1d1713'); }
    for (let i = 0; i < 10; i++) { const a = (i / 9 - .5) * 2.4; tooth(Math.sin(a) * .054, .05, .066 + Math.cos(a) * .07, .014 + r() * .024, -1); } eye(.043, .164, .118, side > 0 ? .0095 : .006); eye(-.043, .164, .118, side > 0 ? .006 : .0095);
  }
  if (red) { H.rotation.z = -.28; H.position.x = .03; } H.add(b.mesh(mat));
  if (kind === 0 || riot) { // brow, cheekbones and what they wore on their heads
    b = new Body(); for (const e of [-1, 1]) b.add(taper([[e * .012, .182, .148], [e * .045, .2, .143], [e * .082, .186, .1]], [.006, .0125, .006], 8, 6), 'flesh', e * (seed % 2 ? 1 : -1) < 0 ? '#b9ab86' : mixHex(sk, dk, .35)).add(taper([[e * .03, .118, .137], [e * .07, .112, .112], [e * .098, .135, .05]], [.005, .012, .005], 8, 6), 'flesh', e * (seed % 2 ? 1 : -1) < 0 ? '#b3a47e' : mixHex(sk, dk, .3));
    if (O.hat === 'hard') b.add(loft([[.215, .142, .168, 0, .012], [.25, .143, .168, 0, .012], [.305, .122, .146, 0, .01], [.35, .074, .09, 0, .006], [.368, .018, .02, 0, .004]], { seg: 24, sub: 3 }), 'hard', (x, y, z) => blotch(x, y, z, 1.2) > 1.1 ? '#8a6420' : '#e6ac2a').add(loft([[.208, .146, .172, 0, .014], [.213, .172, .222, 0, .036], [.224, .144, .17, 0, .014]], { seg: 24, sub: 2 }), 'hard', '#c98f1c').add(taper([[0, .25, .172], [0, .345, .1], [0, .374, 0], [0, .345, -.09], [0, .25, -.15]], [.012, .018, .02, .018, .012], 14, 6), 'hard', '#f0c04a');
    if (O.hat === 'straw') b.add(loft([[.212, .3, .315, .01, .01], [.222, .27, .28, .01, .01], [.232, .14, .165, .01, .012], [.29, .128, .15, .012, .01], [.33, .1, .118, .014, .008], [.338, .02, .02, .014, .008]], { seg: 26, sub: 3, mod: (a, t) => 1 + .05 * Math.sin(a * 5 + seed) * (1 - t) }), 'hair', (x, y) => mixHex('#a88a4e', '#dcc07a', (y - .2) * 9)).ring(.142, .014, 'cloth', '#7a2f28', [.01, .243, .012], [Math.PI / 2, 0, 0]);
    if (O.hat === 'police') b.add(loft([[.23, .136, .158, 0, .012], [.27, .14, .162, 0, .012], [.3, .175, .19, 0, .0], [.328, .168, .182, 0, -.006], [.342, .06, .07, 0, -.006]], { seg: 24, sub: 3 }), 'cloth', (x, y) => y < .272 ? '#161b26' : '#33415c').add(taper([[-.1, .232, .125], [0, .218, .225], [.1, .232, .125]], [.012, .034, .012], 12, 6), 'hard', '#12151b', [0, 0, 0], [0, 0, 0], [1, 1, 1]).sph(.024, 'hard', '#d9a52c', [0, .292, .176], [1, 1.2, .5]);
    if (O.hat === 'nurse') b.rbox(.17, .075, .06, .02, 'cloth', '#efeee2', [0, .305, .07], [-.35, 0, 0]).box(.05, .016, .012, 'hard', '#b3352a', [0, .31, .104], [-.35, 0, 0]).box(.016, .05, .012, 'hard', '#b3352a', [0, .31, .104], [-.35, 0, 0]);
    if (O.hood) b.add(loft([[-.03, .16, .14, 0, -.035], [.06, .148, .15, 0, -.03], [.17, .146, .165, 0, -.022], [.26, .13, .158, 0, -.02], [.325, .07, .1, 0, -.04], [.345, .012, .02, 0, -.06]], { seg: 28, sub: 4, open: true, mod: (a, t) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .85 && t < .74 ? .62 : 1 }), 'cloth', (x, y, z) => mixHex(O.hood, '#2a3120', .15 + (z > .06 ? .4 : 0) + Math.sin(y * 50) * .08));
    if (O.hair) { b.add(sculpt(.117, .1, .142, [[0, -.6, .85, .7, -.3]], 18, 12), 'hair', O.hair, [0, .222, .012]); for (let i = 0; i < 15; i++) { const a = .95 + i * .312, l = (O.skirt ? .34 : .16) + r() * .09; b.add(taper([[Math.sin(a) * .085, .27, Math.cos(a) * .1 + .01], [Math.sin(a) * .126, .16, Math.cos(a) * .142 + .008], [Math.sin(a) * .13, .16 - l * .6, Math.cos(a) * .135 - .01], [Math.sin(a) * (.11 + r() * .03), .16 - l, Math.cos(a) * .12 - .015]], [.022, .027, .02, .002], 10, 5), 'hair', i % 3 ? O.hair : mixHex(O.hair, '#0e0a08', .45)); } }
    if (riot) { b.add(loft([[.06, .128, .14, 0, -.02], [.13, .15, .168, 0, -.008], [.22, .156, .178, 0, .0], [.3, .13, .15, 0, -.002], [.355, .07, .085, 0, -.006], [.372, .015, .02, 0, -.006]], { seg: 28, sub: 4, open: true, mod: (a, t) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < .95 && t < .55 ? .7 : 1 }), 'hard', (x, y, z) => blotch(x, y, z, 1.1) > 1.15 ? '#7c8790' : '#28323c').add(loft([[.225, .162, .186], [.245, .165, .19], [.255, .158, .18]], { seg: 24, sub: 1, open: true }), 'hard', '#d8dcd2');
      const vs = []; for (let i = 0; i < 6; i++) for (const y of [.225, .1]) { const a = -.95 + i * .27; vs.push([Math.sin(a) * .158, y - (y < .2 ? (i % 2) * .035 : 0), Math.cos(a) * .182]); } const vg = new THREE.BufferGeometry(), ix = []; for (let i = 0; i < 5; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); vg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(vs.flat()), 3)); vg.setIndex(ix); vg.computeVertexNormals(); b.add(vg, 'hard', (x, y) => mixHex('#4d7486', '#9cc4d0', (y - .08) * 5 + x)); }
    H.add(b.mesh(mat)); }
  R.jaw = limb(H, 0, blue ? .055 : .062, blue ? .02 : .012); b = new Body();
  if (blue) { b.add(taper([[0, -.005, -.02], [0, -.03, .07], [0, -.03, .19]], [.055, .046, .018], 9, 8), 'flesh', (x, y, z) => y > -.02 ? raw : mixHex(sk, dk, .5)); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) tooth(s * (.016 + .034 * Math.sin((i + 1) / 9 * 2.6)), -.02, .19 - i * .021, .03 + r() * .03, 1, .006); b.add(taper([[0, -.01, .02], [.01, .006, .1], [-.015, -.012, .2], [.02, -.06, .26]], [.02, .018, .012, .003], 10, 6), 'flesh', '#a8384a'); }
  else { b.add(taper([[-.064, .01, -.005], [-.064, -.058, .03], [-.042, -.098, .095], [0, -.108, .118], [.042, -.098, .095], [.064, -.058, .03], [.064, .01, -.005]], [.01, .016, .017, .02, .017, .016, .01], 20, 7), 'hard', (x, y, z) => mixHex(bone, '#6a2a20', clamp(.3 + blotch(x, y, z, 1.4) * .4, 0, 1))).add(sculpt(.05, .016, .06, [[0, 1, 0, .6, .2]], 14, 8), 'flesh', rawD, [0, -.085, .05]).add(taper([[0, -.075, .01], [.006, -.066, .06], [-.01, -.08, .115], [.012, -.14, .135], [-.004, -.19, .125]], [.02, .019, .015, .011, .003], 11, 6), 'flesh', '#97303f'); for (let i = 0; i < 8; i++) { const a = (i / 7 - .5) * 2.1; tooth(Math.sin(a) * .048, -.09, .052 + Math.cos(a) * .058, .014 + r() * .022, 1, .0065); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.add(taper([[s * .062, .035, .01 + i * .024], [s * (.07 - i * .003), -.02, .018 + i * .026], [s * .058, -.075, .03 + i * .03]], [.007, .0038, .007], 6, 5), 'flesh', i % 2 ? '#a8384a' : raw); }
  R.jaw.add(b.mesh(mat));

  /* arms: never a matching pair */
  for (const s of [-1, 1]) {
    fo = seed * 1.3 + s * .7; const club = red && s < 0, q = club ? 1.75 : red ? 1.1 : blue ? .86 : s < 0 ? 1.04 : .9, U = blue ? .42 : club ? .4 : s < 0 ? .4 : .37, L = blue ? .45 : club ? .46 : s < 0 ? .45 : .4, A = limb(R.torso, s * (red ? .29 : blue ? .15 : .185), (red ? .45 : .42) + (kind === 0 ? s * -.02 : 0), -.015), F = limb(A, s * .015, -U, 0);
    b = new Body(); b.add(loft([[.045, .028 * q, .034 * q, -s * .02], [.015, .056 * q, .062 * q], [-.08, .054 * q, .06 * q, s * .006, .006], [-.2, .041 * q, .046 * q, s * .008, .004], [-U + .07, .03 * q, .033 * q, s * .012], [-U, .038 * q, .042 * q, s * .015, -.008]], { seg: 14, sub: 4, mod: (a, t) => 1 + .07 * Math.sin(a * 3 + t * 5) * Math.sin(t * 9) }), blue ? 'skin' : 'flesh', flesh);
    if (riot) b.add(loft([[-.36, .05, .054], [-.2, .062, .068], [-.05, .07, .074], [.03, .066, .07], [.045, .045, .05, -s * .02]], { seg: 16, mod: fold(9, .04) }), 'cloth', (x, y) => mixHex(O.s, O.s2, .3 - y)); if (kind === 0) b.add(loft([[s < 0 && !O.belly ? -.24 : -.12, .058, .062], [-.05, .07, .073], [.02, .07, .073], [.045, .045, .05, -s * .02]], { seg: 16, open: true, dy: torn(4, .05), mod: fold(9, .04) }), 'cloth', (x, y) => mixHex(O.s, O.s2, .3 - y)); if (club) sores(b, 0, -.12, .05, .1, 7, 1); A.add(b.mesh(mat));
    b = new Body(); b.add(loft([[.025, .03 * q, .036 * q, 0, -.012], [-.03, .04 * q, .043 * q], [-.12, .044 * q, .043 * q, s * .004, .006], [-.25, .031 * q, .029 * q], [-L + .05, (club ? .038 : .023) * q, (club ? .036 : .02) * q], [-L, (club ? .046 : .028) * q, (club ? .04 : .021) * q]], { seg: 14, sub: 4, mod: (a, t) => 1 + .08 * Math.sin(a * 4 + t * 7) * Math.sin(t * 11) }), blue ? 'skin' : 'flesh', (x, y, z) => mixHex(flesh(x, y, z), dk, clamp(-y * 1.1, 0, .75)));
    const hs = blue ? 1.05 : club ? 1.9 : red ? 1.2 : s < 0 ? 1.18 : .98, hc = mixHex(sk, dk, .62); b.add(loft([[-L - .1 * hs, .036 * hs, .015 * hs, 0, .012], [-L - .05 * hs, .042 * hs, .022 * hs], [-L + .01, .027 * hs, .021 * hs]], { seg: 12 }), 'flesh', hc); const nf = blue ? 3 : club ? 3 : 4;
    for (let i = 0; i < nf; i++) { const x = (i - (nf - 1) / 2) * (nf === 3 ? .031 : .022) * hs, l = (.13 + r() * .03) * hs * (club ? .72 : 1), y = -L - .092 * hs, sp = (i - (nf - 1) / 2) * .026 * hs, w = club ? 1.5 : 1; b.add(taper([[x, y, .01], [x + sp * .5, y - l * .45, .042 * hs], [x + sp, y - l, .018 * hs]], [.0115 * hs * w, .0105 * hs * w, .0075 * hs * w], 7, 6), 'flesh', hc).sph(.0128 * hs * w, 'flesh', dk, [x + sp * .5, y - l * .45, .043 * hs]); const c = blue ? .2 : club ? .07 : .045; b.add(taper([[x + sp, y - l * .94, .02 * hs], [x + sp * 1.15, y - l - c * .5, .034 * hs], [x + sp, y - l - c, .0]], [.0085 * hs, .0075 * hs, .0008], 6, 5), 'hard', K.claw); }
    b.add(taper([[-s * .028 * hs, -L - .025 * hs, .012], [-s * .058 * hs, -L - .075 * hs, .04 * hs], [-s * .05 * hs, -L - .125 * hs, .04 * hs]], [.0115 * hs, .011 * hs, .003], 6, 6), 'flesh', hc);
    if (blue) b.add(taper([[s * .03, -.02, -.02], [s * .06, .05, -.07], [s * .055, .2, -.12]], [.022, .017, .001], 8, 6), 'hard', '#aeb4a6'); if (club) for (let i = 0; i < 7; i++) { const a = i * 2.4, y = -.1 - i * .05; b.add(taper([[Math.sin(a) * .05, y, Math.cos(a) * .05], [Math.sin(a) * .12, y + .02, Math.cos(a) * .12]], [.034, .001], 4, 5), 'hard', mixHex(bone, '#6a2a20', r() * .5)); } if (kind === 0 && s < 0) b.add(taper([[.0, -.2, .022], [.012, -.29, .03], [.004, -.37, .02]], [.004, .0095, .004], 7, 5), 'hard', bone).add(taper([[-.02, -.17, .018], [-.014, -.29, .025], [-.018, -.39, .014]], [.008, .012, .005], 7, 5), 'flesh', raw);
    if (riot) { b.add(loft([[-.31, .044, .046], [-.29, .056, .058], [-.06, .062, .066], [-.03, .05, .054]], { seg: 14, sub: 2 }), 'hard', '#39434d'); if (s < 0) b.cyl(.019, .022, .78, 'hard', '#15181b', [0, -L - .11, .24], [Math.PI / 2 - .12, 0, 0], 9).cyl(.026, .026, .1, 'hard', '#39434d', [0, -L - .13, .03], [Math.PI / 2 - .12, 0, 0], 9); }
    F.add(b.mesh(mat)); R[s > 0 ? 'aL' : 'aR'] = A; R[s > 0 ? 'fL' : 'fR'] = F;

    /* legs in torn trousers */
    const th = blue ? .44 : .41, sn = legY - .06 - th, w = red ? 1.5 : blue ? .82 : 1, G = limb(R.hips, s * .082 * (red ? 1.5 : 1), -.06, 0), Sh = limb(G, 0, -th, 0), cut = kind === 0 ? (s > 0 ? -.3 : -.2) : 0;
    b = new Body(); b.add(loft([[-th, .043 * w, .047 * w, 0, .006], [-th + .08, .04 * w, .045 * w], [-.14, .062 * w, .07 * w, 0, .008], [.02, .07 * w, .078 * w], [.05, .05 * w, .055 * w]], { seg: 14 }), 'flesh', flesh).add(loft([[blue ? -.2 : -th - .02, .074 * w, .08 * w], [-.24, .078 * w, .085 * w], [-.1, .088 * w, .096 * w], [.02, .085 * w, .094 * w], [.055, .06 * w, .07 * w]], { seg: 18, open: true, dy: blue ? torn(5, .06) : null, mod: fold(12, .035) }), 'cloth', (x, y) => mixHex(O.p, '#17181a', clamp(.15 - y * .9, 0, .8))); G.add(b.mesh(mat));
    b = new Body(); b.add(loft([[.03, .036 * w, .04 * w], [-.03, .041 * w, .045 * w, 0, -.004], [-.11, .04 * w, .05 * w, 0, -.014], [-.24, .025 * w, .028 * w], [-sn + .04, .029 * w, .031 * w]], { seg: 13, sub: 4, mod: (a, t) => 1 + .06 * Math.sin(a * 3 + t * 6) }), 'flesh', (x, y, z) => mixHex(flesh(x, y, z), dk, clamp(-y * 1.4, 0, .8))); if (!blue) b.add(loft([[red ? -.17 : cut, .06 * w, .066 * w], [-.1, .066 * w, .076 * w, 0, -.008], [0, .073 * w, .08 * w], [.05, .068 * w, .074 * w]], { seg: 18, open: true, dy: torn(5, .06), mod: fold(9, .04) }), 'cloth', (x, y) => mixHex(O.p, '#141416', clamp(.4 - y, 0, .85)));
    b.add(sculpt(.042 * w, .034, .115, [[0, .8, .6, .5, -.2]], 14, 10), 'flesh', dk, [0, -sn + .034, .05]); for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .021 * w; b.add(taper([[x, -sn + .03, .12], [x * 1.25, -sn + .036, .17], [x * 1.3, -sn + .012, .2], [x * 1.35, -sn + .004, .228]], [.012 * w, .0115 * w, .008, .001], 7, 5), i ? 'flesh' : 'flesh', mixHex(dk, '#1a1210', .4)); }
    if (riot) b.add(sculpt(.062, .085, .05, [[0, 0, 1, .5, .15]], 12, 10), 'hard', '#39434d', [0, .0, .055]).add(loft([[-sn + .1, .044, .048], [-.12, .058, .064, 0, .006], [-.07, .05, .056, 0, .006]], { seg: 12, sub: 2 }), 'hard', '#2b343c').add(sculpt(.062, .06, .13, [[0, .9, -.4, .5, -.1]], 14, 10), 'hard', '#1a1d20', [0, -sn + .045, .045]);
    Sh.add(b.mesh(mat)); R[s > 0 ? 'lL' : 'lR'] = G; R[s > 0 ? 'sL' : 'sR'] = Sh;
  }
  if (riot) { // the shield: curved, scratched, somebody's hand still printed on it
    R.shield = limb(R.torso, .13, .16, .5); const q = new Body(), cv = (x, y) => -x * x * .9; const pt = [[-.3, -.5], [.3, -.5], [.31, .38], [.25, .5], [-.25, .5], [-.31, .38]], sc = k => pt.map(([x, y]) => [x * k, y * k]);
    const grid = (w, h, y0, z, col) => { const N = 8, M = 6, v = [], ix = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const x = (i / N - .5) * w, y = y0 + (j / M - .5) * h; v.push(x, y, cv(x, y) + z); } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; ix.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); g.setIndex(ix); g.computeVertexNormals(); q.add(g, 'hard', col); };
    grid(.64, 1.04, 0, 0, (x, y) => mixHex('#55798a', '#86adba', .5 + y * .7 + Math.sin(x * 30 + y * 17) * .12)); grid(.64, .2, -.02, .012, '#1d2b3f'); grid(.4, .13, .3, .012, (x, y) => mixHex('#a9ccd4', '#dfeff0', .5 + x * 2));
    const e = .32, bar = p => q.add(taper(p, [.019, .019], 10, 6), 'hard', '#20272d'); bar([[-e, -.52, cv(e)], [-e, 0, cv(e)], [-e, .52, cv(e)]]); bar([[e, -.52, cv(e)], [e, 0, cv(e)], [e, .52, cv(e)]]); for (const y of [-.52, .52]) bar([[-e, y, cv(e)], [-.16, y, cv(.16)], [0, y, 0], [.16, y, cv(.16)], [e, y, cv(e)]]);
    for (const [x, y, a, l] of [[-.1, -.3, .6, .2], [.12, -.22, .5, .16], [.05, .13, -.8, .14], [-.2, .18, .7, .12]]) q.add(taper([[x, y, cv(x) + .014], [x + Math.cos(a) * l, y + Math.sin(a) * l, cv(x + Math.cos(a) * l) + .014]], [.007, .001], 3, 4), 'hard', '#e9f2f0'); for (let i = 0; i < 4; i++) q.add(taper([[.1 + i * .03, .14, cv(.15) + .016], [.105 + i * .034, .05 - i * .02, cv(.17) + .016], [.11 + i * .03, -.2 - i * .05, cv(.17) + .016]], [.013, .011, .002], 6, 5), 'flesh', '#6d1420');
    R.shield.add(q.mesh(mat)); const n = sign(.46, .15, signText('#1d2b3f', '#eef2ea', ['POLİS'])); n.position.set(0, -.02, .03); R.shield.add(n); }
  const s = K.scale * (kind === 0 ? 1 : .96 + r() * .1); root.scale.set(s * (O.w || 1), s * (O.h || 1), s * (O.w || 1)); R.scale = s; R.joints = [R.hips, R.torso, R.head, R.jaw, R.aL, R.aR, R.fL, R.fR, R.lL, R.lR, R.sL, R.sR]; return R;
}
