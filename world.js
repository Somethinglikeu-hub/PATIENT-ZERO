// PATIENT ZERO demo: the two places, farmhouse country (rural) and shelter floor -1.
'use strict';
// RURAL0: where these stood when the tree numbers in the saves were dealt. Only the generator may read it.
const RURAL0 = { house: [-1, -3], bunker: [18, -11], wreck: [-17, 12] }, RURAL = { house: [-1, -3], bunker: [4, 46], wreck: [-77, 17] };

/* small moving blobs: smoke, fire, blood, sparks. They get ink outlines too. */
class Puffs {
  constructor(scene, n = 90) {
    const g = new THREE.SphereGeometry(1, 9, 7); this.p = []; this.i = 0;
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(g, new THREE.MeshToonMaterial({ gradientMap: toonRamp })); m.visible = false; scene.add(m); this.p.push({ m, life: 0 }); }
  }
  emit(x, y, z, o) {
    const q = this.p[this.i = (this.i + 1) % this.p.length]; q.m.visible = true; q.m.position.set(x, y, z);
    Object.assign(q, { vx: 0, vy: 0, vz: 0, g: 0, r: .1, grow: 0, max: 1, stick: false }, o); q.life = q.max; q.m.material.color.set(o.col).convertSRGBToLinear(); q.m.material.emissive.set(o.glow || 0).convertSRGBToLinear(); q.m.scale.setScalar(q.r);
  }
  burst(x, y, z, n, col, sp = 3) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU; this.emit(x, y, z, { vx: Math.cos(a) * sp * Math.random(), vz: Math.sin(a) * sp * Math.random(), vy: 1 + Math.random() * 3, g: 12, r: .03 + Math.random() * .055, col, max: 5, stick: true }); } }
  update(dt, floor) {
    for (const q of this.p) if (q.life > 0) {
      q.life -= dt; if (q.life <= 0) { q.m.visible = false; continue; }
      q.vy -= q.g * dt; q.r += q.grow * dt; const p = q.m.position; p.x += q.vx * dt; p.y += q.vy * dt; p.z += q.vz * dt;
      const k = Math.min(1, q.life / (q.max * .35)); q.m.scale.setScalar(Math.max(.001, q.r * k));
      if (q.stick) { const f = floor(p.x, p.z); if (p.y < f + .02) { p.y = f + .02; q.vx = q.vy = q.vz = q.g = 0; q.m.scale.set(q.r * 2.2 * k, .006, q.r * 1.8 * k); } }
    }
  }
}
function halo(col, s) {
  const t = canvasTex(64, 64, (g) => { g.clearRect(0, 0, 64, 64); const a = g.createRadialGradient(32, 32, 0, 32, 32, 32); a.addColorStop(0, 'rgba(255,255,255,.9)'); a.addColorStop(.35, 'rgba(255,255,255,.28)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 64, 64); }, false);
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); m.scale.setScalar(s); m.layers.set(1); return m;
}
const pushOut = (w, p, r0) => {
  for (const o of w.solids) {
    if (!stops(o, p.y)) continue; const r = o.top === undefined ? r0 : Math.min(r0, .3); // a wide body still fits on a stair
    if (o.r) { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), m = o.r + r; if (d < m && d > 1e-4) { p.x = o.x + dx / d * m; p.z = o.z + dz / d * m; } }
    else {
      const cx = clamp(p.x, o.x0, o.x1), cz = clamp(p.z, o.z0, o.z1), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
      if (d >= r) continue;
      if (d > 1e-4) { p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
      else { const a = [p.x - o.x0, o.x1 - p.x, p.z - o.z0, o.z1 - p.z], i = a.indexOf(Math.min(...a)); if (i === 0) p.x = o.x0 - r; else if (i === 1) p.x = o.x1 + r; else if (i === 2) p.z = o.z0 - r; else p.z = o.z1 + r; }
    }
  }
  const d = Math.hypot(p.x, p.z), r = r0, m = w.radius - r; if (d > m) { let x = p.x * m / d, z = p.z * m / d, b = d - m; for (const q of w.zone || []) { const a = clamp(p.x, q[0] + r, q[1] - r), c = clamp(p.z, q[2] + r, q[3]), e = Math.hypot(p.x - a, p.z - c); if (e < b) { b = e; x = a; z = c; } } p.x = x; p.z = z; }
};

/* ================= RURAL ================= */
function pineProto(r, h) {
  const b = new Builder(), f = new Builder(), tr = .17 + h * .014;
  b.cyl(.05, tr, h, 'tbark', '#4a4a47', [0, h / 2, 0], [0, 0, 0], 8);
  for (let i = 0; i < 4; i++) { const a = r() * TAU, y = h * (.14 + r() * .16), l = .5 + r() * .7; b.cyl(.012, .035, l, 'tbark', '#3b3a37', [Math.sin(a) * l / 2, y, Math.cos(a) * l / 2], [Math.PI / 2 - .25, 0, 0].map((v, k) => k === 0 ? v * Math.cos(a) : k === 2 ? -v * Math.sin(a) : v), 5); }
  // Vary crowns without advancing the map seed or adding draw calls.
  const T = 6, lean = Math.sin(h * 13.4), width = 1 + .13 * Math.cos(h * 7.3);
  for (let i = 0; i < T; i++) {
    const t = i / (T - 1), y = lerp(h * .4, h * .95, t), R = lerp(h * .19, h * .045, t) * (.9 + r() * .2), H = lerp(h * .26, h * .15, t), g = new THREE.ConeGeometry(R, H, 18, 2, true), P = g.attributes.position;
    for (let k = 0; k < P.count; k++) { const px = P.getX(k), pz = P.getZ(k), py = P.getY(k), a = Math.atan2(px, pz), low = (H / 2 - py) / H, j = 1 + low * (.34 * Math.sin(a * 9 + i * 2) + .12 * Math.sin(a * 5 + i)); P.setXYZ(k, px * j * width * (1 + .16 * Math.sin(3*a + h + i)), py - low * low * R * (.24 + .22 * Math.sin(a * 9 + i * 2) + .14 * Math.cos(a * 3 + h)), pz * j * (1 + .12 * Math.cos(4*a + h))); }
    g.computeVertexNormals(); f.add(g, 'tleaf', ['#274837','#2b503d','#325740','#385b45','#426548','#507353'][i], [(r() - .5) * .2 + lean*h*.055*t*t, y, (r() - .5) * .2 + .11*Math.cos(h+i)], [0, r() * 6, 0]);
  }
  return { trunk: b.done(), leaf: f.done(), h };
}
function bushProto(r, berry) {
  const b = new Builder();
  for (let i = 0; i < 6; i++) { const a = r() * TAU, d = i ? .25 + r() * .35 : 0; b.ball(.3 + r() * .22, 'leaf', ['#4c6e3c', '#577a43', '#416236'][i % 3], [Math.cos(a) * d, .28 + r() * .28, Math.sin(a) * d], [1, .85, 1]); }
  const G = b.done(); if (!berry) return G;
  const c = new Builder(); for (let i = 0; i < 20; i++) { const a = r() * TAU, y = .3 + r() * .55; c.ball(.05, 'flat', '#b3243b', [Math.cos(a) * .62, y, Math.sin(a) * .62]); } G.fruit = c.done(); G.add(G.fruit); return G;
}
function rock(b, r, x, y, z, s) { const g = new THREE.DodecahedronGeometry(s, 0), P = g.attributes.position; const seen = {}; for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(2)).join(); const m = seen[k] || (seen[k] = .75 + r() * .5); P.setXYZ(i, P.getX(i) * m, P.getY(i) * m * .75, P.getZ(i) * m); } g.computeVertexNormals(); b.add(g, 'concrete', '#9a9f98', [x, y, z], [0, r() * 6, 0]); }

function groundTexture(r) {
  const S = 2048, W = 64, k = S / W, X = x => (x + W / 2) * k;
  const hi = Math.min(innerWidth, innerHeight) > 620 ? 2 : 1;
  return canvasTex(S * hi, S * hi, (g) => {
    g.scale(hi, hi); g.fillStyle = '#75904f'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 420; i++) { g.fillStyle = r() < .5 ? 'rgba(48,78,40,.16)' : 'rgba(160,170,92,.13)'; g.beginPath(); g.ellipse(r() * S, r() * S, 30 + r() * 120, 20 + r() * 60, r() * 3, 0, TAU); g.fill(); }
    // worn yard round the house and a rutted road, as in the first concept image
    const [hx, hz] = RURAL.house, blot = (x, z, R, c, n = 26) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const a = r() * TAU, d = r() * R; g.beginPath(); g.ellipse(X(x + Math.cos(a) * d * 1.35), X(z + Math.sin(a) * d), (R * .32 + r() * R * .22) * k, (R * .2 + r() * R * .16) * k, 0, 0, TAU); g.fill(); } };
    blot(hx, hz + 3.5, 5, '#a4875e'); blot(RURAL0.wreck[0], RURAL0.wreck[1], 3.6, 'rgba(0,0,0,0)'); blot(RURAL0.wreck[0], RURAL0.wreck[1], 2.2, 'rgba(0,0,0,0)');
    const path = [[-30, 17], [-20, 15], [-12, 10.5], [-5, 7], [3, 5.2], [10, 3], [15, -1], [18, -7]], main = new THREE.CatmullRomCurve3(path.map(p => new V3(p[0], 0, p[1]))).getSpacedPoints(260), side = new THREE.CatmullRomCurve3([[7, 4.4], [12, 6.6], [18, 8.1], [26, 8.3]].map(p => new V3(p[0], 0, p[1]))).getSpacedPoints(260); let cur = main;
    const line = (off, w, c, wob = 0) => { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); cur.forEach((p, i) => { const q = cur[Math.min(i + 1, 260)], o = cur[Math.max(i - 1, 0)], dx = q.x - o.x, dz = q.z - o.z, l = Math.hypot(dx, dz) || 1, j = off + (r() - .5) * wob; const x = X(p.x - dz / l * j), y = X(p.z + dx / l * j); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
    cur = side; line(0, 3.0, '#5d5540', .3); line(0, 2.6, '#a08a5e', .25); for (const s of [-.7, .7]) line(s, .55, '#8b7f66', .12); cur = main; line(0, 3.1, '#5d5540', .3); line(0, 2.7, '#a08a5e', .25); for (const s of [-.72, .72]) { line(s, .75, '#6f6450', .12); line(s, .5, '#8b7f66', .12); }
    line(0, .42, '#7d9152', .2);
    // Scumbled earth around the ruts. Baked once, even on mobile.
    const dry = rng(7351);
    for (let i=0; i<560; i++) {
      const p=main[1+Math.floor(dry()*258)], d=(dry()<.5?-1:1)*(.55+dry()*1.42);
      g.fillStyle = dry()<.53 ? 'rgba(55,50,37,.105)' : 'rgba(219,193,139,.125)';
      g.beginPath(); g.ellipse(X(p.x)+d*k*.4,X(p.z)+d*k,3+dry()*19,1+dry()*5,-.36+dry()*.45,0,TAU); g.fill();
    }
    // Short alternate tread marks in worn stretches of mud. Keep map generation deterministic.
    const wear = rng(1107);
    for(let i=1;i<260;i++){
      const p=main[i],prev=main[i-1],angle=Math.atan2(p.z-prev.z,p.x-prev.x);
      if(Math.sin(i*.21)+wear()<.22)continue;
      g.save();g.translate(X(p.x),X(p.z));g.rotate(angle);
      for(const side of [-1,1]){
        g.fillStyle='rgba(54,36,24,'+(.09+wear()*.26)+')';
        for(const edge of [-1,1]){
          g.save();g.translate(0,k*(side*.72+edge*.11));g.rotate(edge*.52);
          g.fillRect(-1.3,-3,2.6,6);g.restore();
        }
      }g.restore();
    }
    for (let i = 0; i < 20; i++) { const p = cur[20 + r() * 225 | 0], s = r() < .5 ? -.72 : .72; puddle(g, r, X(p.x), X(p.z) + s * k, 16 + r() * 26, 5 + r() * 5, '104,112,100'); } for (let i = 0; i < 700; i++) { const p = cur[r() * 260 | 0]; g.fillStyle = r() < .5 ? 'rgba(66,56,38,.5)' : 'rgba(206,190,150,.5)'; g.beginPath(); g.arc(X(p.x) + (r() - .5) * 60, X(p.z) + (r() - .5) * 74, .8 + r() * 2, 0, TAU); g.fill(); }
    for (let i = 0; i < 3400; i++) { const x = r() * S, y = r() * S; g.strokeStyle = `rgba(28,36,20,${ .09 + r() * .18})`; g.lineWidth = 1.15 + r(); const tilt = Math.sin(x*.018 + y*.042)*7; g.beginPath(); for (let q = -1; q < 2; q++) { g.moveTo(x + q * 4, y); g.lineTo(x + q * 7 + tilt + (r() - .5) * 4, y - 5 - r() * 9); } g.stroke(); }
    for (let i = 0; i < 150; i++) { const x = r() * S, y = r() * S; for (let q = 0; q < 1 + r() * 4; q++) { const a = x + (r() - .5) * 26, b = y + (r() - .5) * 18, s = 2 + r() * 4.4; g.fillStyle = 'rgba(30,38,20,.35)'; g.beginPath(); g.ellipse(a + 1.4, b + 1.8, s, s * .72, 0, 0, TAU); g.fill(); g.fillStyle = ['#9c9e8e', '#8b8d80', '#aeae9c'][r() * 3 | 0]; blobPath(g, a, b, s, s * .74, r, 9, .22); g.fill(); g.strokeStyle = 'rgba(28,30,20,.55)'; g.lineWidth = 1; g.stroke(); } } for (let i = 0; i < 260; i++) { const x = r() * S, y = r() * S, c = ['#e9e2c0', '#d9b84a', '#c9d0e0'][r() * 3 | 0]; for (let q = 0; q < 3; q++) { g.fillStyle = c; g.beginPath(); g.arc(x + (r() - .5) * 14, y + (r() - .5) * 10, 1.5 + r(), 0, TAU); g.fill(); } }
  }, false);
}

function makeHouse(w, r) {
  const [HX, HZ] = RURAL.house, G = new THREE.Group(); G.position.set(HX, 0, HZ); w.scene.add(G);
  const W = '#8b7d69', W2 = '#776a58', TR = '#5e5343', DK = '#1d1a17', RF = '#75675a', GR = '#3d5f49', F = .9;
  const base = new Builder(), full = new Builder(), low = new Builder(), inn = new Builder();
  // floor and foundations
  base.box(7, .16, 6, 'floor', '#8d7758', [0, F - .08, -3]).box(8, .16, 2.7, 'floor', W2, [-.3, F - .08, 1.35]).box(8.1, .2, .1, 'wood', TR, [-.3, F - .14, 2.72]).box(.1, .2, 2.7, 'wood', TR, [3.74, F - .14, 1.35]).box(.1, .2, 2.7, 'wood', TR, [-4.34, F - .14, 1.35]);
  for (const x of [-4, -1.9, 1.3, 3.4]) base.cyl(.2, .13, .3, 'bark', W2, [x, .62, 2.35]).cyl(.13, .2, .38, 'bark', W2, [x, .3, 2.35]).cyl(.25, .27, .12, 'bark', TR, [x, .06, 2.35]);
  for (let i = 0; i < 26; i++) base.box(.2, .8, .06, 'flat', i % 3 ? '#5a4f41' : '#4c4236', [3.5, .4, -5.9 + i * .23], [0, Math.PI / 2, (r() - .5) * .07]);
  base.box(7, .75, .1, 'flat', DK, [0, .38, 0]).box(7, .8, .1, 'wood', W2, [0, .4, -6]).box(.1, .8, 6, 'wood', W2, [-3.5, .4, -3]);
  // steps
  for (let i = 0; i < 5; i++) base.box(2, .07, .42, 'floor', W, [-.4, F - .09 - i * .18, 2.92 + i * .36]).box(2, .12, .05, 'flat', DK, [-.4, F - .18 - i * .18, 2.76 + i * .36]);
  for (const s of [-1, 1]) { const x = -.4 + s * 1.04; base.box(.09, .24, 2, 'wood', TR, [x, .42, 3.58], [Math.atan(.5), 0, 0]).box(.11, .1, 2.05, 'wood', W2, [x, 1.36, 3.55], [Math.atan(.5), 0, 0]).box(.16, 1.15, .16, 'wood', W2, [x, .55, 4.42]).box(.2, .06, .2, 'flat', TR, [x, 1.15, 4.42]); for (let i = 0; i < 4; i++) base.box(.05, .85, .05, 'flat', TR, [x, 1.2 - i * .2, 3.05 + i * .38]); }
  // railings
  const rail = (x0, x1, z, solid) => { const l = x1 - x0; base.box(l, .09, .12, 'wood', W2, [(x0 + x1) / 2, F + .86, z]).box(l, .07, .08, 'wood', TR, [(x0 + x1) / 2, F + .14, z]); if (solid) base.box(l, .6, .05, 'wood', W, [(x0 + x1) / 2, F + .5, z]); else for (let i = 1; i < l / .19; i++) if (r() > .09) base.box(.045, .7, .045, 'flat', TR, [x0 + i * .19, F + .5, z], [0, 0, (r() - .5) * .12]); };
  rail(-4.2, -1.55, 2.5, false); rail(.8, 3.6, 2.5, false);
  for (const x of [-4.22, 3.62]) { base.box(.1, .09, 2.4, 'wood', W2, [x, F + .86, 1.3]); for (let i = 0; i < 12; i++) if (r() > .1) base.box(.045, .75, .045, 'flat', TR, [x, F + .46, .2 + i * .19]); }
  // walls: full height, and a cut-away version used when you walk in
  const wall = (b, x0, x1, z0, z1, y0, y1, c = W) => b.box(x1 - x0, y1 - y0, z1 - z0, 'wood', c, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]);
  const parts = [[-3.5, -.05, -.16, 0], [1.05, 3.5, -.16, 0], [-3.5, -3.34, -6, 0], [3.34, 3.5, -6, 0], [-3.5, 3.5, -6, -5.84]];
  parts.forEach((p, i) => { wall(full, ...p, F, i < 2 ? 4.5 : 4.95); wall(low, ...p, F, i > 1 && i !== 3 ? 3.4 : F + .42, i > 1 && i !== 3 ? '#a08d72' : W); });
  wall(full, -.05, 1.05, -.16, 0, 3.15, 4.5);
  for (const [x, z] of [[-3.5, 0], [3.5, 0], [-3.5, -6], [3.5, -6]]) full.box(.24, 4.05, .24, 'wood', TR, [x, F + 2.02, z]);
  // front gable
  const tri = (w2, h, d) => { const s = new THREE.Shape(); s.moveTo(-w2, 0); s.lineTo(w2, 0); s.lineTo(0, h); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); };
  full.box(7, .5, .16, 'wood', W, [0, 4.72, -.08]).add(tri(3.5, 3.35, .16), 'wood', W, [0, 4.92, -.16]).add(tri(3.5, 3.35, .16), 'wood', W2, [0, 4.92, -6]);
  full.add(tri(1.05, 1.0, .07), 'shingle', W2, [0, 7.2, .02]).box(2.6, .13, .14, 'wood', TR, [0, 7.18, .06]).box(.13, 1.1, .12, 'wood', TR, [0, 7.65, .08]);
  const slope = Math.atan2(3.75, 4.0), len = 5.65;
  for (const s of [-1, 1]) {
    full.box(len, .14, 7.1, 'shingle', RF, [s * 2.02, 6.62, -2.85], [0, 0, -s * slope]).box(len + .05, .26, .13, 'wood', TR, [s * 2.02, 6.56, .74], [0, 0, -s * slope]).box(len + .05, .26, .13, 'wood', TR, [s * 2.02, 6.56, -6.42], [0, 0, -s * slope]);
    for (let i = 0; i < 9; i++) full.box(.62, .035, .5, 'flat', ['#5c5046', '#877768'][i % 2], [s * (.5 + r() * 3.2), 0, -5.6 + r() * 5.6].map((v, k, a) => k === 1 ? 8.56 - Math.abs(a[0]) * .9375 : v), [0, (r() - .5) * .2, -s * slope]);
  }
  full.box(.3, .12, 7.15, 'wood', TR, [0, 8.52, -2.85]);
  // windows
  const win = (b, x, y, z, ww, h, ry, sh) => {
    const c = Math.cos(ry), s = Math.sin(ry), P = (a, yy, d) => [x + a * c + d * s, y + yy, z - a * s + d * c], R = [0, ry, 0];
    b.box(ww, h, .1, 'flat', '#15171a', P(0, 0, .02), R).box(ww * .42, h * .3, .012, 'flat', '#2c3a40', P(-ww * .2, h * .22, .075), R);
    for (const k of [-1, 1]) b.box(.13, h + .2, .14, 'flat', TR, P(k * ww / 2, 0, .05), R); b.box(ww + .36, .14, .18, 'flat', TR, P(0, h / 2 + .06, .06), R).box(ww + .3, .1, .24, 'flat', TR, P(0, -h / 2 - .05, .08), R).box(ww, .07, .07, 'flat', TR, P(0, 0, .09), R).box(.05, h, .05, 'flat', TR, P(0, 0, .08), R);
    if (sh) for (const k of [-1, 1]) { const q = P(k * (ww / 2 + .36), k > 0 ? -.05 : 0, .08); b.box(.5, h + .1, .06, 'wood', GR, q, [0, ry, k > 0 ? -.05 : 0]); for (let i = 0; i < 7; i++) b.box(.36, .035, .09, 'flat', '#2f4a39', [q[0], q[1] - h * .4 + i * h * .13, q[2]], R); }
  };
  win(full, 0, 5.85, .0, 1.35, 1.6, 0, true); win(full, -2.1, 2.35, 0, 1.15, 1.5, 0, false); win(full, 3.5, 2.6, -1.2, .8, 1.7, Math.PI / 2, false);
  // porch roof and posts
  full.box(8.5, .12, 3.25, 'shingle', RF, [-.3, 4.02, 1.55], [.235, 0, 0]).box(8.5, .24, .12, 'wood', TR, [-.3, 3.58, 3.1]).box(8.1, .2, .16, 'wood', W2, [-.3, 3.5, 2.5]);
  for (let i = 0; i < 12; i++) full.box(.09, .12, .5, 'flat', TR, [-4.2 + i * .71, 3.62, 2.9], [.235, 0, 0]);
  for (const x of [-4.1, -1.65, .92, 3.5]) { base.cyl(.12, .14, .95, 'bark', W2, [x, F + .47, 2.5], [0, 0, 0], 10); full.cyl(.095, .11, 1.6, 'bark', W, [x, F + 1.75, 2.5], [0, 0, 0], 10).box(.32, .12, .32, 'flat', TR, [x, F + .96, 2.5]).box(.32, .12, .32, 'flat', TR, [x, F + 2.5, 2.5]); }
  // door ajar, frame, lantern
  full.box(.14, 2.35, .24, 'wood', TR, [-.08, F + 1.15, .02]).box(.14, 2.35, .24, 'wood', TR, [1.08, F + 1.15, .02]).box(1.4, .16, .26, 'wood', TR, [.5, F + 2.32, .02]);
  full.box(.12, .3, .12, 'flat', '#26231f', [-.62, F + 1.95, .16]).box(.18, .05, .18, 'flat', '#26231f', [-.62, F + 2.13, .16]).box(.075, .2, .075, 'glow', '#c79a4a', [-.62, F + 1.95, .2]);
  { const d = new Builder(); d.at(1.02, F, .06, -1.95); d.box(1.02, 2.15, .07, 'wood', '#998a72', [-.51, 1.09, 0]); for (const [x, y, h] of [[-.28, 1.6, .7], [-.74, 1.6, .7], [-.28, .62, .8], [-.74, .62, .8]]) d.box(.33, h, .1, 'flat', '#7f715c', [x, y, 0]); d.ball(.045, 'flat', '#b08a3c', [-.94, 1.05, .07]); G.add(d.done()); }
  // rear wing with cross gable and brick chimney
  full.box(2.7, 4.4, 3.9, 'wood', W, [4.8, 2.6, -3.7]).box(2.75, .8, 3.95, 'flat', '#4c4236', [4.8, .4, -3.7]);
  full.add(tri(1.95, 1.9, .14), 'wood', W, [6.02, 4.8, -3.7], [0, Math.PI / 2, 0]);
  for (const s of [-1, 1]) full.box(4.9, .13, 2.95, 'shingle', '#80705f', [4.3, 5.72, -3.7 + s * 1.1], [s * Math.atan2(1.9, 2.0), 0, 0]).box(.12, .22, 2.95, 'wood', TR, [6.75, 5.67, -3.7 + s * 1.1], [s * Math.atan2(1.9, 2.0), 0, 0]);
  win(full, 6.15, 2.6, -4.9, .7, 1.4, Math.PI / 2, true);
  full.box(.95, 5.2, 1.15, 'brick', '#8a6a58', [6.55, 2.6, -3.1]).box(.72, 4, .85, 'brick', '#8a6a58', [6.55, 7, -3.1]).box(.95, .22, 1.08, 'brick', '#b0633c', [6.55, 8.9, -3.1]).box(.5, .16, .6, 'flat', DK, [6.55, 9.02, -3.1]);
  full.box(1.7, .08, .9, 'shingle', RF, [5.3, 3.35, -1.45], [.4, 0, 0]);
  // loose boards and yard junk
  base.box(1.9, .07, .3, 'floor', '#7f6f5a', [4.7, .12, 3.4], [.06, .4, .05]).box(1.6, .07, .28, 'floor', '#6c5d4b', [4.9, .2, 3.6], [0, -.35, .08]).box(2.2, .07, .3, 'floor', '#74654f', [5, .5, -1.1], [0, .15, -.55]);
  base.cyl(.5, .5, .1, 'metal', '#9a9a8e', [1.7, .5, 3.35], [1.25, 0, .2], 20).ring(.48, .045, 'flat', '#6f6f66', [1.7, .5, 3.35], [-.32, 0, .1]);
  // inside
  inn.box(2.3, .03, 1.5, 'cloth', '#8d3e35', [-.4, F + .02, -2.7]).box(2.0, .032, 1.2, 'cloth', '#b9764c', [-.4, F + .022, -2.7]);
  inn.box(1.4, .08, .8, 'floor', '#7d6243', [-.5, F + .78, -2.7]); for (const x of [-1.1, .1]) for (const z of [-3, -2.4]) inn.box(.08, .78, .08, 'flat', TR, [x, F + .39, z]);
  inn.cyl(.05, .05, .13, 'flat', '#c9c3ae', [-.8, F + .88, -2.6]).cyl(.13, .1, .03, 'flat', '#c9c3ae', [-.3, F + .84, -2.75]).box(.25, .02, .2, 'flat', '#e8dfc6', [-.05, F + .83, -2.5], [0, .4, 0]);
  for (const [x, z, a] of [[-1.7, -2.5, 1.3], [.8, -2.9, -1.8]]) { inn.at(x, F, z, a); inn.box(.45, .05, .45, 'flat', '#6d5338', [0, .45, 0]).box(.45, .55, .05, 'wood', '#6d5338', [0, .75, -.2]); for (const s of [-1, 1]) inn.box(.05, .45, .05, 'flat', TR, [s * .18, .22, .18]).box(.05, .45, .05, 'flat', TR, [s * .18, .22, -.18]); inn.at(0, 0, 0); }
  inn.box(1.5, 2.1, .5, 'wood', '#6d5a45', [-2.3, F + 1.05, -5.5]).box(1.6, .1, .56, 'flat', TR, [-2.3, F + 2.12, -5.5]).box(.62, 1.7, .05, 'wood', '#8a745a', [-2.68, F + 1.1, -5.23]).box(.62, 1.7, .05, 'wood', '#8a745a', [-1.65, F + 1.1, -5.05], [0, -.9, 0]);
  for (let i = 0; i < 5; i++) inn.cyl(.07, .07, .2, 'flat', ['#a54a34', '#4f6f78', '#c49a45'][i % 3], [-2.2 + i * .13, F + 1.0 + (i % 2) * .5, -5.3]);
  inn.box(1.6, 1.4, .5, 'brick', '#8a6a58', [1.5, F + .7, -5.55]).box(.9, .8, .3, 'flat', DK, [1.5, F + .45, -5.38]).box(1.8, .12, .62, 'wood', TR, [1.5, F + 1.45, -5.5]).box(1.1, 1.1, .4, 'brick', '#8a6a58', [1.5, F + 2.0, -5.6]).cyl(.06, .06, .7, 'bark', '#6b4d33', [1.5, F + .14, -5.3], [0, 0, 1.45], 7);
  inn.at(2.35, F, -2.2, 0); inn.box(1.15, .3, 2.1, 'wood', TR, [0, .2, 0]).rbox(1.1, .2, 2, .07, 'cloth', '#b9b59f', [0, .43, 0]).rbox(1.14, .16, 1.3, .06, 'cloth', '#4f6a63', [0, .5, .33]).rbox(.7, .15, .35, .06, 'cloth', '#d8d2bd', [0, .58, -.75]).box(1.15, 1, .08, 'wood', TR, [0, .5, -1.05]); inn.at(0, 0, 0);
  // ivy running down the right corner, as in the drawing
  const lf = new THREE.Shape(); lf.moveTo(0, .13); lf.quadraticCurveTo(.13, .11, .11, -.01); lf.quadraticCurveTo(.05, -.1, 0, -.15); lf.quadraticCurveTo(-.05, -.1, -.11, -.01); lf.quadraticCurveTo(-.13, .11, 0, .13);
  const lg = new THREE.ShapeGeometry(lf, 4), N = 1500, im = new THREE.InstancedMesh(lg, new THREE.MeshToonMaterial({ gradientMap: toonRamp, side: THREE.DoubleSide }), N), o = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const t = r(); let x, y, z, ry;
    if (t < .36) { z = lerp(.9, 2.75, r()); y = 3.65 * Math.pow(r(), .8) + .05; x = 3.78 + r() * .22; ry = Math.PI / 2; if (z < 1.4 && y < 1 + r()) y += 1.2; }
    else if (t < .56) { x = 3.72 - Math.pow(r(), 1.5) * 1.1; y = r() * 3.6; z = 2.72 + r() * .2; ry = 0; }
    else if (t < .72) { x = 3.9 - Math.pow(r(), 1.6) * 3.4; z = r() * 3; y = 4.45 - z * .235 + r() * .22; ry = r() * 6; }
    else if (t < .88) { z = lerp(-1.1, .1, r()); y = r() * 4.6; x = 3.62 + r() * .1; ry = Math.PI / 2; }
    else if (t < .95) { x = -4.25 + r() * .3; y = F + r() * 2.7; z = 2.62 + r() * .1; ry = 0; }
    else { x = 3.2 + r() * 1.6; y = .06 + r() * .2; z = 2.2 + r() * 1.7; ry = r() * 6; }
    o.position.set(x, y, z); o.rotation.set((r() - .5) * .9 - .25, ry + (r() - .5) * .8, (r() - .5) * 1.4, 'YXZ'); o.scale.setScalar(.75 + r() * .85); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, col.set(['#3a6b4b', '#2f5a40', '#487c52', '#2a5039'][r() * 4 | 0]).convertSRGBToLinear());
  }
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false;
  const gb = base.done(), gf = full.done(), gl = low.done(), gi = inn.done(); gf.add(im); gl.visible = false; G.add(gb, gf, gl, gi);
  w.house = { cut(v) { gf.visible = !v; gl.visible = v; }, inside: (x, z) => x > HX - 3.5 && x < HX + 3.5 && z > HZ - 6 && z < HZ + .1 };
  // collisions
  const S = (x0, x1, z0, z1) => w.solids.push({ x0: HX + x0, x1: HX + x1, z0: HZ + z0, z1: HZ + z1 });
  parts.forEach(p => S(...p)); S(3.5, 6.95, -5.7, -1.75); S(-4.35, -1.5, 2.45, 2.6); S(.7, 3.75, 2.45, 2.6); S(-4.35, -4.2, 0, 2.6); S(3.6, 3.75, 0, 2.6); S(-1.52, -1.4, 2.5, 4.5); S(.6, .72, 2.5, 4.5); S(-4.35, -3.5, -.2, .1);
  S(-3.1, -1.5, -5.8, -5.2); S(.6, 2.4, -5.8, -5.2); S(1.7, 3, -3.3, -1.1); S(-1.15, .15, -3.05, -2.35);
  const hy = w.floor; w.floor = (x, z) => { const a = x - HX, b = z - HZ; if ((a > -3.5 && a < 3.5 && b > -6 && b <= 0) || (a > -4.35 && a < 3.75 && b > 0 && b < 2.72)) return F; if (a > -1.45 && a < .65 && b >= 2.72 && b < 4.6) return F * clamp(1 - (b - 2.72) / 1.8, 0, 1); return hy(x, z); };
}

function makeBunkerDoor(w, r) {
  const [X, Z] = RURAL.bunker, G = new THREE.Group(); G.position.set(X, 0, Z); w.scene.add(G);
  const b = new Builder(), C = '#a3aba6', C2 = '#87908b';
  b.box(3.6, 4.3, .8, 'concrete', C, [-2.85, 2.15, 0]).box(5.0, 4.3, .8, 'concrete', C, [3.55, 2.15, 0]).box(2.1, 1.5, .8, 'concrete', C, [0, 3.55, 0]).box(9.5, .24, 1.15, 'concrete', C2, [.7, 4.4, 0]);
  b.box(3.4, 3.9, .7, 'concrete', C2, [-6.0, 1.95, 1.15], [0, .75, 0]).box(3.5, .22, 1, 'concrete', C2, [-6.0, 4, 1.15], [0, .75, 0]);
  b.box(2.1, 3, .1, 'flat', '#121413', [0, 1.4, -.36]).box(.1, 3, 1.2, 'concrete', '#565e5a', [-1.02, 1.4, -.5]).box(.1, 3, 1.2, 'concrete', '#565e5a', [1.02, 1.4, -.5]);
  for (let i = 0; i < 4; i++) b.box(2, .16, .42, 'concrete', '#8f9691', [0, .5 - i * .15, -.12 + i * .36]);
  b.box(.22, 2.75, .3, 'metal', '#59635e', [-.98, 1.45, .42]).box(.22, 2.75, .3, 'metal', '#59635e', [.98, 1.45, .42]).box(2.2, .24, .3, 'metal', '#59635e', [0, 2.85, .42]);
  b.at(1.02, .1, .55, -1.15); b.rbox(1.75, 2.55, .2, .3, 'metal', '#6d7a70', [-.85, 1.35, 0]).ring(.36, .045, 'flat', '#a8372c', [-.85, 1.35, .24], [0, 0, 0]).box(.68, .06, .06, 'flat', '#a8372c', [-.85, 1.35, .24]).box(.06, .68, .06, 'flat', '#a8372c', [-.85, 1.35, .24]); b.at(0, 0, 0);
  // pipes: black runs on the wall, red vent on the right
  b.tube([[-6.6, .2, 2.6], [-5.4, 3.3, 1.8], [-4.7, 3.7, .75], [-4.5, 2.2, .62], [-4.5, .1, .62]], .16, 'flat', '#2c3335', 40).tube([[-2.6, 3.0, .5], [-2.8, 3.35, .6], [-2.2, 3.55, .62], [2.5, 3.6, .62], [5.9, 3.5, .62]], .07, 'flat', '#2c3335', 40).tube([[-2.6, 2.7, .55], [.9, 3.15, .62], [3, 3.3, .62], [5.9, 3.3, .62]], .1, 'flat', '#363f41', 40);
  const RD = '#b23a2c'; b.tube([[4.9, 4.9, -.6], [6.0, 5.1, -.2], [6.6, 4.8, .4], [6.7, 3.4, .75], [6.7, 1.7, .8], [7.0, .95, .85], [8.2, .85, .9]], .33, 'flat', RD, 44);
  for (const [p, q] of [[[6.7, 3.4, .75], [Math.PI / 2, 0, 0]], [[6.7, 2.2, .78], [Math.PI / 2, 0, 0]], [[7.75, .87, .88], [0, Math.PI / 2, 0]], [[6.05, 5.08, -.18], [0, 1.1, 0]]]) b.ring(.36, .085, 'flat', '#8e2c21', p, q);
  b.ring(.4, .05, 'flat', '#d8d6ca', [8.25, .85, .9], [0, Math.PI / 2, 0]).box(.05, .7, .05, 'flat', '#d8d6ca', [8.25, .85, .9]);
  for (const [x, y] of [[-3.8, 3.3], [-3.7, 1.0], [2, 1.1], [4.4, 1.3], [5.5, 2.4], [2.2, 2.7], [-1.7, 1.2]]) b.box(.2, .2, .1, 'flat', '#2b3032', [x, y, .42]).box(.09, .09, .13, 'flat', '#7c8580', [x, y, .42]);
  for (const x of [-2.9, 4.5]) { b.box(1.0, .4, .1, 'flat', '#1f2425', [x, 3.95, .4]); for (let i = 0; i < 6; i++) b.box(.04, .4, .06, 'flat', '#7c8580', [x - .42 + i * .17, 3.95, .45]); }
  b.cyl(.03, .04, 2.6, 'flat', '#3a4143', [-4.2, 5.6, -.2]).box(.5, .04, .04, 'flat', '#3a4143', [-4.2, 6.3, -.2]).box(.35, .04, .04, 'flat', '#3a4143', [-4.2, 6.0, -.2]);
  // hill
  const hg = new THREE.SphereGeometry(1, 40, 20), P = hg.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + .05 * Math.sin(x * 7) * Math.cos(z * 6); P.setXYZ(i, x * k, y * k, z * k); } hg.computeVertexNormals();
  b.add(hg, 'leaf', '#6d8b4b', [.6, -.6, -7.4], [0, 0, 0], [10.5, 6, 6.6]);
  // stone steps to the door, half-buried car
  for (let i = 0; i < 7; i++) b.box(1.5 + r() * .7, .14, .55, 'concrete', '#a6aaa2', [-.1 + Math.sin(i * .9) * .35 - i * .12, .05, 1.7 + i * .78], [0, (r() - .5) * .3, 0]);
  { const q = new Builder(), r = rng(2107); carBody(q, 0, 0, 0, '#b5bab4', { kind: 'sedan' }); const c = q.done(); c.position.set(-6.3, -.34, 5.6); c.rotation.set(.07, .5, .11); G.add(c); for (let i = 0; i < 9; i++) b.ball(.3 + r() * .2, 'leaf', i % 2 ? '#5d7a42' : '#6d8b4b', [-7.4 + r() * 2.2, .05, 4 + r() * 3.2], [1.4, .5, 1]); }
  for (const [x, z, s] of [[-3.5, 2.4, .7], [2.6, 2.3, .55], [3.9, 3.4, .85], [7.6, 3.2, .6], [-8.2, 3.4, .9], [-2.6, 5.8, .35]]) rock(b, r, x, .2, z, s);
  G.add(b.done());
  const put = (m, x, y, z, rz = 0) => { m.position.set(x, y, z); m.rotation.z = rz; G.add(m); };
  put(sign(1.35, .34, signText('#e3a02c', INK, ['SIĞINAK 07'])), 0, 3.12, .82, .015);
  put(sign(1.9, 1.0, signText('#e3a02c', INK, ['BULAŞMA', 'BÖLGESİ'], true)), -3.0, 1.9, .43, -.02);
  put(sign(1.35, 1.1, signText('#e9e6d8', '#a62a20', ['DİKKAT', 'YETKİSİZ', 'GİRİLMEZ'])), 3.2, 1.95, .43, .02);
  put(sign(4.3, .34, signText('#8d9690', '#2b3032', ['SİVİL SAVUNMA SIĞINAĞI'])), .9, 4.06, .43);
  w.solids.push({ x0: X - 4.7, x1: X - 1, z0: Z - .6, z1: Z + .5 }, { x0: X + 1, x1: X + 7, z0: Z - .6, z1: Z + .6 }, { x0: X - 1, x1: X + 1, z0: Z - 2, z1: Z - .1 }, { x: X - 6, z: Z + 1.2, r: 1.7 }, { x: X + 7.5, z: Z + .9, r: 1.0 }, { x: X + .6, z: Z - 7, r: 7.4 }, { x: X - 6.3, z: Z + 5.6, r: 1.6 }, { x: X + 3.9, z: Z + 3.4, r: .8 }, { x: X - 3.5, z: Z + 2.4, r: .7 }, { x: X + 2.6, z: Z + 2.3, r: .5 });
}

function makeWreck(w, r) {
  const [X, Z] = RURAL.wreck, G = new THREE.Group(); G.position.set(X, 0, Z); G.rotation.y = .7; w.scene.add(G);
  const b = new Builder(), H = '#5f6b5a', H2 = '#48523f', D = '#1b1e1e';
  b.ball(1.25, 'metal', H, [0, .95, .3], [1, .92, 1.75], [.1, 0, .22]).ball(1.0, 'flat', D, [.1, 1.15, 1.45], [1.02, .75, 1], [.1, 0, .22]);
  for (const x of [-.55, 0, .55]) b.tube([[x, .35, 2.4], [x * 1.1, 1.3, 2.32], [x * .9 + .15, 1.95, 1.4]], .04, 'flat', H2, 10);
  b.box(1.2, 1.2, .08, 'flat', D, [1.18, 1.05, -.1], [0, Math.PI / 2, .22]).box(1.3, 1.25, .07, 'metal', H2, [2.5, .1, -.3], [Math.PI / 2, 0, .4]);
  b.cyl(.38, .75, 1.5, 'metal', H, [-.1, 1.05, -2.2], [-Math.PI / 2 + .08, 0, 0]).cyl(.16, .33, 2.6, 'metal', H, [-.9, .5, -4.6], [-Math.PI / 2 + .12, 0, .35]).box(.1, 1.3, .7, 'metal', '#a8372c', [-1.5, 1.0, -5.9], [.2, .3, .2]);
  b.cyl(.16, .2, .5, 'flat', D, [-.35, 2.2, .1], [0, 0, .22]).box(5.2, .05, .3, 'metal', '#3a4040', [1.4, 1.75, .3], [.1, .5, -.38]).box(2.2, .05, .3, 'metal', '#3a4040', [-1.6, 2.2, -.5], [0, .4, .5]).box(2.6, .05, .3, 'metal', '#3a4040', [3.4, .08, 2.2], [0, 1.1, 0]);
  for (const s of [-1, 1]) b.tube([[s * .95, .1, 1.8], [s * 1.05, .02, .8], [s * 1.1, .06, -1.2]], .055, 'flat', D, 8);
  for (const [x, z, a] of [[2.3, 1.2, .4], [-2.2, 1.6, 1.1], [2.0, -2.2, .8]]) b.box(.75, .5, .5, 'wood', '#7c7350', [x, .25, z], [0, a, .06]).box(.8, .06, .55, 'flat', H2, [x, .52, z], [0, a, .06]);
  G.add(b.done()); w.solids.push({ x: X, z: Z, r: 1.9 }, { x: X - 1.6, z: Z - 1.9, r: .9 });
  const l = new THREE.PointLight('#ff8a2e', 1.2, 9, 1.4); l.position.set(X, 2, Z); w.scene.add(l); w.fire = l;
}

function makeRural() {
  const r = rng(42), w = { name: 'rural', scene: new THREE.Scene(), solids: [], things: [], trees: [], radius: 27.5, floor: () => 0, camD: 19.5, spots: [] };
  const S = w.scene; S.background = new THREE.Color(); S.fog = new THREE.Fog(0xffffff, 34, 78);
  w.hemi = new THREE.HemisphereLight(0xffffff, 0x99a080, .62); w.sun = new THREE.DirectionalLight(0xfff1d6, .82); w.sun.castShadow = true; w.sun.shadow.mapSize.set(2048, 2048);
  const c = w.sun.shadow.camera; c.left = c.bottom = -21; c.right = c.top = 21; c.near = 1; c.far = 80; w.sun.shadow.bias = -.0006; w.sun.shadow.normalBias = .04; S.add(w.hemi, w.sun, w.sun.target);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshToonMaterial({ color: new THREE.Color('#6f8b4b').convertSRGBToLinear(), gradientMap: toonRamp })); far.rotation.x = -Math.PI / 2; far.position.y = -.03; far.receiveShadow = true;
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(64, 64), new THREE.MeshToonMaterial({ map: groundTexture(r), gradientMap: toonRamp })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; S.add(far, gr);
  makeHouse(w, r); makeBunkerDoor(w, r); makeWreck(w, r);
  // pines
  const ro = rng(77), oaks = [['#6f8a45', '#7f9a4c', '#5f7a3c'], ['#c08a35', '#a9762c', '#cf9c43'], ['#8a9a4a', '#a59a45', '#74883f']].map((c, i) => oakProto(ro, 5.4 + i * .5, c)); const protos = [7.2, 8.6, 6.2, 9.6].map(h => pineProto(r, h)), near = (x, z, p, d) => Math.hypot(x - p[0], z - p[1]) < d;
  const road = [[-28, 16.5], [-20, 15], [-16, 13], [-12, 10.5], [-8.5, 8.6], [-5, 7], [-1, 6], [3, 5.2], [7, 4.2], [10, 3], [13, 1], [15, -1], [17, -4], [18, -7], [10, 5.8], [14, 7.2], [18, 8.1], [21, 8.3]];
  const keep = [[-8.5, -1.5, 3.4], [-9, 2], [-13, 5], [6, 9], [11, 8], [-5, 14], [-20, -4], [3, 15], [-7, -9], [9, -4], [12, 14], [-12, -4], [8, 17], [-22, 5], [12.4, -3.5], [-9.5, -13]]; // things to pick up stay reachable
  const free = (x, z, m = 2.6) => !keep.some(p => near(x, z, p, p[2] || 2.4)) && !near(x, z, [RURAL0.house[0] + 1, RURAL0.house[1] - 2], 8.8) && !near(x, z, [RURAL0.house[0] + 5, RURAL0.house[1] + 7], 8.5) && !near(x, z, [RURAL0.bunker[0], RURAL0.bunker[1] - 3], 11.5) && !near(x, z, [RURAL0.bunker[0] + 3, RURAL0.bunker[1] + 7], 8) && !near(x, z, RURAL0.wreck, 5.5) && !road.some(p => near(x, z, p, m));
  const tree = (x, z, deco) => {
    const i0 = r() * 4 | 0, nt = w.trees.length, p = nt % 4 === 2 ? oaks[(nt >> 2) % 3] : protos[i0], g = new THREE.Group(), s = .82 + r() * .4; g.add(p.trunk.clone()); const lf = p.leaf.clone(); g.add(lf); g.position.set(x, 0, z); g.rotation.set((r() - .5) * .06, r() * 6, (r() - .5) * .06); g.scale.setScalar(s); S.add(g);
    const t = { g, lf, x, z, h: p.h * s, k: 1, deco }; w.trees.push(t); if (!deco) { t.solid = { x, z, r: .42 }; w.solids.push(t.solid); w.things.push({ type: 'tree', x, z, r: 1.7, hp: 3, tree: t, label: 'Ağacı kes', hold: .55 }); }
  };
  w.mkTree = tree;
  for (let i = 0, n = 0; i < 900 && n < 38; i++) { const a = r() * TAU, d = 6 + r() * 20, x = Math.cos(a) * d, z = Math.sin(a) * d; if (free(x, z) && !w.trees.some(t => near(x, z, [t.x, t.z], 2.7))) { tree(x, z); n++; } }
  for (let i = 0; i < 95; i++) { const a = i / 95 * TAU, d = 29.5 + r() * 13; tree(Math.cos(a) * d, Math.sin(a) * d, true); }
  // bushes, berries, herbs, scrap
  const plain = [0, 1, 2].map(() => bushProto(r)); for (let i = 0, n = 0; i < 400 && n < 46; i++) { const a = r() * TAU, d = 4 + Math.sqrt(r()) * 28, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!free(x, z, 2.3) || (x > 20 && z > -3 && z < 19) || x > 26) continue; const g = plain[n % 3].clone(); g.position.set(x, 0, z); g.rotation.y = r() * 6; g.scale.setScalar(.8 + r() * .9); S.add(g); n++; }
  const pick = (type, x, z, g, label, o = {}) => { g.position.set(x, 0, z); S.add(g); w.things.push(Object.assign({ type, x, z, r: 1.5, g, label, hold: .5 }, o)); };
  for (const [x, z] of [[-9, 2], [-13, 5], [6, 9], [11, 8], [-5, 14], [-20, -4], [3, 15]]) pick('berry', x, z, bushProto(r, true), 'Böğürtlen topla');
  for (const [x, z] of [[-7, -9], [9, -4], [12, 14], [-12, -4], [8, 17], [-22, 5]]) { const b = new Builder(); for (let i = 0; i < 9; i++) { const a = r() * TAU, l = .35 + r() * .3; b.add(new THREE.ConeGeometry(.045, l, 4), 'flat', '#6f9a58', [Math.cos(a) * .13, l / 2, Math.sin(a) * .13], [Math.sin(a) * .5, 0, -Math.cos(a) * .5]); } for (let i = 0; i < 6; i++) { const a = r() * TAU; b.cyl(.01, .01, .45, 'flat', '#56783f', [Math.cos(a) * .14, .23, Math.sin(a) * .14]).ball(.055, 'flat', '#e8c23c', [Math.cos(a) * .14, .48, Math.sin(a) * .14], [1, .6, 1]); } pick('herb', x, z, b.done(), 'Şifalı ot topla'); }
  for (const [x, z] of [[-14.5, 9.5], [-19.5, 9.8], [-13.2, 13.6], [5.6, 1.8], [12.4, -3.5], [-9.5, -13]]) { const b = new Builder(); b.box(.7, .05, .5, 'metal', '#8f978f', [0, .1, 0], [.1, .4, .15]).cyl(.12, .12, .5, 'metal', '#a85a35', [.1, .2, .1], [1.4, .3, 0]).box(.4, .3, .25, 'metal', '#65706c', [-.2, .18, -.15], [0, 1, .2]).ring(.15, .035, 'flat', '#3a4040', [.25, .12, -.25], [1.2, 0, 0]); pick('scrap', x, z, b.done(), 'Hurda topla'); }
  // well
  { const b = new Builder(), x = -8.5, z = -1.5; b.cyl(.85, .9, .8, 'brick', '#a5a79c', [0, .4, 0], [0, 0, 0], 18).cyl(.66, .66, .06, 'flat', '#37545c', [0, .79, 0], [0, 0, 0], 18).ring(.77, .12, 'concrete', '#b9bbb0', [0, .82, 0]); for (const s of [-1, 1]) b.box(.12, 1.9, .12, 'wood', '#6d5f4e', [s * .8, 1.5, 0]).box(1.25, .07, 1.5, 'shingle', '#75675a', [s * .48, 2.62, 0], [0, 0, -s * .72]); b.cyl(.09, .09, 1.6, 'bark', '#6d5f4e', [0, 1.85, 0], [0, 0, Math.PI / 2]).cyl(.012, .012, .6, 'flat', INK, [.1, 1.5, 0]).cyl(.16, .12, .26, 'wood', '#8a765c', [.1, 1.1, 0]); const g = b.done(); g.rotation.y = .3; pick('well', x, z, g, 'Kuyudan su çek', { r: 2 }); w.solids.push({ x, z, r: .95 }); }
  // utility poles and wires along the road
  { const b = new Builder(), P = [[-28, 7], [-19, 1.5], [-12.5, -6], [-5, -12.6], [4.5, -14.5], [8.2, -20]]; P.forEach(([x, z], i) => { const t = (i % 2 ? .05 : -.04); b.cyl(.1, .14, 7.6, 'bark', '#5b5248', [x, 3.8, z], [t, 0, t]).box(1.9, .12, .12, 'wood', '#5b5248', [x, 6.9, z], [0, .5, t]); if (i && Math.hypot(x, z) < 27) w.solids.push({ x, z, r: .25 }); }); for (let i = 0; i < P.length - 1; i++) for (const o of [-.8, 0, .8]) { const [a, c] = P[i], [d, e] = P[i + 1]; b.tube([[a + o * .8, 7, c - o * .4], [(a + d) / 2 + o * .8, 5.7, (c + e) / 2 - o * .4], [d + o * .8, 7, e - o * .4]], .016, 'flat', INK, 14); } const g = b.done(false); S.add(g); }
  // fence and field stones
  { const b = new Builder(); for (let i = 0; i < 9; i++) { const x = -13 + i * 1.5, z = -11.5 + Math.sin(i) * .15; if (i === 5) continue; b.box(.13, 1.15, .13, 'wood', '#7b6d5a', [x, .55, z], [(r() - .5) * .2, 0, (r() - .5) * .2]); if (i < 8 && i !== 4) b.box(1.55, .1, .05, 'wood', '#8b7d69', [x + .75, .85, z], [0, 0, (r() - .5) * .14]).box(1.55, .1, .05, 'wood', '#8b7d69', [x + .75, .45, z], [0, 0, (r() - .5) * .14]); } for (let i = 0; i < 34; i++) { const a = r() * TAU, d = 5 + r() * 24, x = Math.cos(a) * d, z = Math.sin(a) * d; if (free(x, z, 1.6)) rock(b, r, x, .08, z, .15 + r() * .4); } S.add(b.done()); }
  // Splintered boards lead to the gap in the back fence.
  {const b = new Builder();
    b.box(1.04,.095,.055,'wood','#957150',[-6.55,.55,-11.45],[0,.08,-.61])
     .box(.83,.10,.05,'wood','#725037',[-5.93,.09,-11.20],[0,.24,.08])
     .box(.46,.04,.075,'wood','#b19b6e',[-6.17,.03,-10.94],[0,-.24,0]);
    S.add(b.done());
  }
  w.porch = new THREE.PointLight(0xff993f,0,7.9,1.4);
  w.porch.position.set(-1.62,2.88,-2.34); S.add(w.porch);
  const wind = {value:0}, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // grass tufts
  { const g = new THREE.BufferGeometry(), v = [], n = []; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, x = Math.cos(a) * .06, z = Math.sin(a) * .06, px = -Math.sin(a) * .035, pz = Math.cos(a) * .035; v.push(x - px, 0, z - pz, x + px, 0, z + pz, x * 3.4, .3 + (i % 3) * .09, z * 3.4); for (let k = 0; k < 3; k++) n.push(0, 1, 0); } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(v), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3));
    const N = 1700, m = new THREE.InstancedMesh(g, new THREE.MeshToonMaterial({ gradientMap: toonRamp, side: THREE.DoubleSide }), N), o = new THREE.Object3D(), col = new THREE.Color(); let k = 0; for (let i = 0; i < 9000 && k < N; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 32, x = Math.cos(a) * d, z = Math.sin(a) * d; if (road.some(p => near(x, z, p, 1.9)) || near(x, z, [RURAL.house[0], RURAL.house[1] + 3], 5.2) || w.floor(x, z) > 0 || x > 26.6 || (x > 21.5 && Math.abs(z - 8.3) < 3.2) || w.house.inside(x, z)) continue; o.position.set(x, 0, z); o.rotation.y = r() * 6; o.scale.setScalar(.7 + r() * .9); o.updateMatrix(); m.setMatrixAt(k, o.matrix); m.setColorAt(k++, col.set(['#5b7d3f', '#6f8f4a', '#4a6b38', '#8a9a52'][r() * 4 | 0]).convertSRGBToLinear()); } m.count = k;
    m.material.onBeforeCompile = s => {
      s.uniforms.windTime = wind;
      s.vertexShader = 'uniform float windTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec2 field = instanceMatrix[3].xz;
        float gust = sin(windTime*1.85 + dot(field,vec2(.64,.36)))+.4*sin(windTime*4.1+field.y);
        vec3 bend = vec3(.34,.0,.11)*gust*position.y*position.y;
        transformed += vec3(dot(instanceMatrix[0].xyz,bend),0.,dot(instanceMatrix[2].xyz,bend));`);
    };
    noInk(m); m.receiveShadow = true; m.frustumCulled = false; S.add(m); }
  const [HX, HZ] = RURAL.house;
  w.things.push({ type: 'cupboard', x: HX - 2.3, z: HZ - 5, r: 1.4, label: 'Dolabı ara', hold: .9 }, { type: 'nightbed', x: HX + 1.5, z: HZ - 2.2, r: 1.2, label: 'Yatağın altına bak', hold: .9 }, { type: 'crate', x: RURAL.wreck[0] + 2.6, z: RURAL.wreck[1] - .6, r: 1.6, label: 'Enkazdaki sandığı aç', hold: .8 }, { type: 'enter', x: RURAL.bunker[0], z: RURAL.bunker[1] + .9, r: 1.7, label: 'Sığınağa gir', hold: 0 });
  flamesOf(w).still(RURAL.wreck[0] - .1, 1.75, RURAL.wreck[1] - .2, 1.5, { n: 6, smoke: 7, embers: 7 }); w.flames.still(RURAL.wreck[0] - 1.5, .1, RURAL.wreck[1] + 1.3, .8, { n: 4, smoke: 2 });
  w.puffs = new Puffs(S);
  w.spots = [[8, 13], [-10, -8], [HX + .5, HZ - 4], [13, 6], [-22, -2], [2, 20], [-4, -17], [24, 4]];
  let ft = 0;
  w.update = (dt, t, day) => {
    // day 0..1: morning, noon, dusk, night
    const n = clamp((day - .62) / .25, 0, 1), dusk = Math.max(0, 1 - Math.abs(day - .68) / .16);
    S.background.set('#e4e6d6').lerp(_c.set('#e6a765'), dusk * .8).lerp(_c.set('#24323b'), n); S.fog.color.copy(S.background); w.fogView = S.background;
    w.hemi.intensity = lerp(.62, .3, n); w.hemi.color.set('#ffffff').lerp(_c.set('#8fb0cc'), n); w.sun.intensity = lerp(.82, .24, n); w.sun.color.set('#fff1d6').lerp(_c.set('#ffb067'), dusk).lerp(_c.set('#9fc4e8'), n); w.night = n;
    if (!calm) wind.value = t;
    const gold = clamp((day-.18)*2.7,0,1)*(1-n);
    w.hemi.color.set('#fff3dd').lerp(_c.set('#a6b9da'),gold*.45).lerp(_c.set('#7ba3ff'),n);
    w.hemi.groundColor.set('#bb9762').lerp(_c.set('#49558b'),n);
    w.sun.color.set('#ffe6b3').lerp(_c.set('#ffac60'),Math.max(dusk,gold*.6)).lerp(_c.set('#89baff'),n);
    w.sun.intensity = lerp(.94,.41,n);
    w.porch.intensity = (.19 + 1.95 * n + .52*dusk)*(1+.025*Math.sin(t*5.6));
    w.fire.color.set(0xff8c39);
    w.fire.intensity = 1 + Math.sin(t * 17) * .2 + Math.sin(t * 7.3) * .25;
    void ft;
    w.puffs.update(dt, w.floor);
  };
  return w;
}

/* ================= SHELTER, FLOOR -1 ================= */
const DOORS = [225, 345, 105];
function makeShelter() {
  const r = rng(11), R = 8.8, w = { name: 'shelter', scene: new THREE.Scene(), solids: [], things: [], trees: [], radius: R - .15, floor: () => 0, camD: 21.5, segs: [], doors: [], spots: [] };
  const S = w.scene; S.background = new THREE.Color('#12191a'); w.fogView = new THREE.Color('#12191a');
  w.hemi = new THREE.HemisphereLight(0xffe6c8, 0x54463a, .5); S.add(w.hemi);
  const L = w.core = new THREE.PointLight('#ffb45c', 1.25, 26, .9); L.position.set(0, 3.1, 0); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); L.shadow.bias = -.004; L.shadow.radius = 1; L.shadow.camera.near = 1.3; S.add(L);
  w.lab = new THREE.PointLight('#a8f0dc', .7, 7, 1.2); w.lampL = new THREE.PointLight('#ffd89a', .7, 7, 1.2); w.red = new THREE.PointLight('#ff3a24', 0, 26, .6); w.red.position.set(0, 5, 0); S.add(w.lab, w.lampL, w.red);
  const pol = (deg, d) => [Math.sin(rad(deg)) * d, Math.cos(rad(deg)) * d];
  /* floor */
  { const b = new Builder(), disc = (a, c, y, m, col) => b.add(a ? new THREE.RingGeometry(a, c, 72) : new THREE.CircleGeometry(c, 72), m, col, [0, y, 0], [-Math.PI / 2, 0, 0]);
    disc(4.3, R + .1, 0, 'concrete', '#a08468'); disc(2.5, 4.3, .004, 'grate', '#77706a'); disc(0, 2.5, .008, 'brick', '#a85f3f'); disc(4.24, 4.42, .012, 'flat', '#d99a35'); disc(2.44, 2.56, .014, 'flat', '#33302c');
    b.add(new THREE.RingGeometry(R + 1.2, 60, 60), 'concrete', '#46524f', [0, .3, 0], [-Math.PI / 2, 0, 0]); for (let i = 0; i < 46; i++) { const a = r() * TAU, d = R + 2.2 + r() * 7; rock(b, r, Math.sin(a) * d, .35, Math.cos(a) * d, .2 + r() * .55); }
    // hazard lane in front of every door
    for (const d of DOORS) { b.at(...[pol(d, 1)[0] * 0, 0, 0], rad(d)); b.box(2.5, .012, 1.1, 'flat', '#d99a35', [0, .008, 7.75]); for (let i = 0; i < 6; i++) b.box(.2, .014, 1.35, 'flat', '#2a2622', [-1 + i * .4, .009, 7.75], [0, .6, 0]); b.box(2.9, .013, .3, 'concrete', '#a08468', [0, .01, 7.1]).box(2.9, .013, .35, 'concrete', '#a08468', [0, .01, 8.42]); }
    b.at(0, 0, 0); S.add(b.done()); }
  /* wall: 12 segments, the ones facing the camera drop to a low cut */
  const chord = 2 * R * Math.tan(rad(15)) + .02, H = 3.7, WC = '#b57c50', CO = '#66736f', RB = '#4b5654';
  for (let i = 0; i < 12; i++) {
    const deg = 15 + 30 * i, isD = DOORS.indexOf(deg), g = new THREE.Group(); g.rotation.y = rad(deg); S.add(g);
    const f = new Builder(), l = new Builder(), Z = R + .1, dw = 1.25;
    const panel = (b, x0, x1, y0, y1, c) => b.box(x1 - x0, y1 - y0, .2, 'concrete', c, [(x0 + x1) / 2, (y0 + y1) / 2, Z]);
    if (isD < 0) { panel(f, -chord / 2, chord / 2, .9, H, WC); panel(f, -chord / 2, chord / 2, 0, .9, '#7b5a42'); f.box(chord, .08, .3, 'flat', '#4a382c', [0, .92, Z - .05]); panel(l, -chord / 2, chord / 2, 0, .5, '#7b5a42'); }
    else { panel(f, -chord / 2, -dw, 0, H, WC); panel(f, dw, chord / 2, 0, H, WC); panel(f, -dw, dw, 2.95, H, WC); panel(l, -chord / 2, -dw, 0, .5, '#7b5a42'); panel(l, dw, chord / 2, 0, .5, '#7b5a42'); }
    f.box(chord + .35, .55, 1.35, 'concrete', CO, [0, H + .2, Z + .55]).box(chord * .93, 1.15, .22, 'metal', CO, [0, H + .72, Z - .42], [-.95, 0, 0]).box(chord + .5, H + .4, .3, isD < 0 ? 'concrete' : 'flat', isD < 0 ? '#3a4544' : '#0e1415', [0, H / 2, Z + 1.15]);
    l.box(chord + .4, .16, 1.3, 'concrete', CO, [0, .54, Z + .5]).box(chord + .5, .9, .2, 'concrete', '#3a4544', [0, .1, Z + 1.1]);
    for (const s of [-1, 1]) { f.box(.26, H + .1, .42, 'metal', RB, [s * chord / 2, H / 2, Z - .1]).box(.24, 1.2, .3, 'metal', RB, [s * chord / 2, H + .62, Z - .5], [-.95, 0, 0]); l.box(.3, .74, .5, 'metal', RB, [s * chord / 2, .37, Z - .05]); }
    if (isD < 0) { // amber strip lights and pipe runs
      f.box(2.6, .1, .12, 'flat', '#2c2a27', [0, 3.2, Z - .17]); const gl = new THREE.Mesh(new THREE.BoxGeometry(2.5, .15, .1), new THREE.MeshBasicMaterial({ color: '#ffb050' })); gl.position.set(0, 3.2, Z - .25); noInk(gl); { const h = halo('#ff9a3a', 1); h.scale.set(3.6, 1.1, 1); h.material.opacity = .35; h.position.z = -.15; gl.add(h); gl.halo = h; } g.add(gl); (w.strips = w.strips || []).push(gl);
      f.cyl(.075, .075, chord, 'flat', '#59645f', [0, 2.75, Z - .2], [0, 0, Math.PI / 2]).cyl(.045, .045, chord, 'flat', '#8c4a33', [0, 2.55, Z - .17], [0, 0, Math.PI / 2]).cyl(.1, .1, .12, 'flat', '#3d4745', [-.9, 2.75, Z - .2], [0, 0, Math.PI / 2]).cyl(.1, .1, .12, 'flat', '#3d4745', [1.2, 2.75, Z - .2], [0, 0, Math.PI / 2]);
    }
    const seg = { deg, g, fg: null, lg: null, gl: g.children[0], add: f, isD }; w.segs.push(seg); seg.f = f; seg.l = l;
  }
  const segAt = deg => w.segs.find(s => s.deg === deg);
  /* doors: ship-type, one is the way out, all three can be attacked */
  DOORS.forEach((deg, i) => {
    const s = segAt(deg), Z = R + .05, b = new Builder(), G = new THREE.Group(); s.g.add(G);
    b.box(.34, 3.15, .62, 'metal', '#5c6650', [-1.28, 1.57, Z]).box(.34, 3.15, .62, 'metal', '#5c6650', [1.28, 1.57, Z]).box(2.9, .36, .62, 'metal', '#5c6650', [0, 3.05, Z]).box(2.4, .12, .7, 'metal', '#3f4740', [0, .06, Z]).box(.5, .26, .2, 'flat', '#2a2e2a', [0, 3.42, Z - .15]);
    for (const x of [-1.28, 1.28]) for (let k = 0; k < 6; k++) b.ball(.045, 'flat', '#2f352d', [x, .35 + k * .5, Z - .33]);
    G.add(b.done());
    const D = new THREE.Group(); D.position.set(-1.1, 0, Z); G.add(D); const d = new Builder();
    d.rbox(2.16, 2.76, .24, .38, 'metal', '#7a865f', [1.1, 1.48, 0]).rbox(1.75, 2.3, .1, .3, 'metal', '#68744f', [1.1, 1.48, -.15]);
    d.ring(.42, .05, 'flat', '#b23a2c', [1.1, 1.45, -.34], [0, 0, 0]).cyl(.09, .09, .3, 'flat', '#3a3f38', [1.1, 1.45, -.22], [Math.PI / 2, 0, 0]); for (let k = 0; k < 3; k++) d.box(.82, .055, .05, 'flat', '#b23a2c', [1.1, 1.45, -.34], [0, 0, k * Math.PI / 3]);
    for (const y of [.6, 2.35]) d.box(.75, .1, .1, 'flat', '#3a3f38', [.3, y, -.2]).cyl(.09, .09, .3, 'flat', '#3a3f38', [-.02, y, -.16]).box(.3, .12, .14, 'flat', '#3a3f38', [2.08, y, -.2]);
    D.add(d.done()); const n = sign(.42, .42, signText('#e3a02c', INK, [String(i + 1)])); n.position.set(1.1, 2.32, -.22); n.rotation.y = Math.PI; D.add(n);
    const bar = new Builder(), bars = []; for (let k = 0; k < 3; k++) { bar.box(2.7, .22, .08, 'wood', '#9a7a52', [0, .75 + k * .75, Z - .46], [0, 0, [.12, -.1, .06][k]]); for (const x of [-1.15, 1.15]) bar.ball(.03, 'flat', '#2c2a27', [x, .75 + k * .75 + x * [.12, -.1, .06][k], Z - .51]); const m = bar.done(); m.visible = false; G.add(m); bars.push(m); }
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.12, 10, 8), new THREE.MeshBasicMaterial({ color: '#59d08a' })); lamp.position.set(0, 3.42, Z - .28); G.add(lamp);
    const [x, z] = pol(deg, R - .9); w.doors.push({ i, deg, x, z, D, bars, lamp, hp: 100, bar: 0, open: 0, broken: false });
    w.things.push({ type: 'door', x, z, r: 1.5, i, label: '', hold: i ? .6 : 0 });
  });
  /* generator: the amber core */
  { const b = new Builder(); b.cyl(1.75, 1.95, .28, 'metal', '#5a6460', [0, .14, 0], [0, 0, 0], 24).cyl(1.35, 1.6, .5, 'metal', '#454e4c', [0, .52, 0], [0, 0, 0], 24).cyl(1.0, 1.25, .35, 'metal', '#2f3634', [0, .92, 0], [0, 0, 0], 24).ring(1.62, .07, 'flat', '#d99a35', [0, .3, 0]);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.ball(.06, 'flat', '#23282a', [Math.sin(a) * 1.78, .29, Math.cos(a) * 1.78]); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; b.tube([[Math.sin(a) * 1.15, .7, Math.cos(a) * 1.15], [Math.sin(a) * 1.55, 1.6, Math.cos(a) * 1.55], [Math.sin(a) * 1.35, 2.9, Math.cos(a) * 1.35], [Math.sin(a) * .5, 3.5, Math.cos(a) * .5]], .085, 'flat', '#343b3c', 20); }
    b.cyl(.55, .7, .3, 'metal', '#454e4c', [0, 3.55, 0]).cyl(.36, .36, 1.6, 'metal', '#343b3c', [0, 4.4, 0]).ring(.38, .07, 'flat', '#23282a', [0, 4.1, 0]).ring(.38, .07, 'flat', '#23282a', [0, 4.7, 0]);
    // firebox on the camera side
    b.at(0, 0, 0, rad(45)); b.box(1.15, .95, .75, 'metal', '#3c4544', [0, .5, 1.75]).box(1.3, .1, .85, 'metal', '#5a6460', [0, 1.02, 1.75]).box(.8, .55, .06, 'flat', '#1b1614', [0, .52, 2.13]); { const e = new Builder(); e.at(0, 0, 0, rad(45)); e.box(.72, .1, .08, 'glow', '#ff9a35', [0, .36, 2.14]).box(.6, .07, .08, 'glow', '#ffc56a', [0, .46, 2.14]); w.ember = e.done(false); S.add(w.ember); } for (let i = 0; i < 4; i++) b.box(.05, .56, .06, 'flat', '#4b5654', [-.3 + i * .2, .52, 2.18]); b.box(.5, .6, .08, 'metal', '#59645f', [.75, .55, 2.28], [0, -1.0, 0]);
    b.at(0, 0, 0); S.add(b.done());
    const orb = w.orb = new THREE.Mesh(new THREE.SphereGeometry(.78, 28, 20), new THREE.MeshBasicMaterial({ map: canvasTex(512, 256, (g, W, h) => { g.fillStyle = '#ff9d2e'; g.fillRect(0, 0, W, h); for (let i = 0; i < 260; i++) { g.fillStyle = ['rgba(255,214,120,.8)', 'rgba(210,84,14,.75)', 'rgba(255,240,190,.75)', 'rgba(130,45,10,.6)'][r() * 4 | 0]; g.beginPath(); g.ellipse(r() * W, r() * h, 3 + r() * 16, 2 + r() * 9, r() * 3, 0, TAU); g.fill(); } }) })); orb.position.y = 2.15; S.add(orb);
    w.rings = [0, 1, 2].map(i => { const q = new Builder(), a = 1.02 + i * .13; q.ring(a, .085, 'metal', ['#39413f', '#4b5452', '#2c3233'][i], [0, 0, 0], [0, 0, 0]); for (let k = 0; k < 8; k++) q.box(.11, .15, .23, 'flat', '#23282a', [Math.cos(k / 8 * TAU) * a, Math.sin(k / 8 * TAU) * a, 0], [0, 0, k / 8 * TAU]); const m = q.done(false); m.position.y = 2.15; m.rotation.set(i * .9, i * 1.1, 0); S.add(m); return m; });
    w.halo = halo('#ff9a3a', 5.4); w.halo.position.y = 2.15; S.add(w.halo); w.solids.push({ x: 0, z: 0, r: 1.85 }, { x: pol(45, 1.8)[0], z: pol(45, 1.8)[1], r: .7 }); }
  const at = (deg, d, turn = 180) => { const [x, z] = pol(deg, d); return [x, 0, z, rad(deg + turn)]; }; // faces the core
  /* power cables from the core; they glow while there is electricity */
  w.cables = [270, 300, 150].map((deg, i) => { const [a, c] = pol(deg, 1.7), [d, e] = pol(deg + (i ? -5 : 6), 4), [f, g] = pol(deg, 6.9), cv = new THREE.CatmullRomCurve3([new V3(a, .06, c), new V3(d, .05, e), new V3(f, .05, g)]); const b = new Builder(); b.add(new THREE.TubeGeometry(cv, 24, .075, 6), 'flat', '#23282a'); S.add(b.done()); const m = new THREE.Mesh(new THREE.TubeGeometry(cv, 24, .05, 5), new THREE.MeshBasicMaterial({ color: '#ffb050' })); m.position.y = .05; noInk(m); S.add(m); return m; });
  /* injection station */
  { const G = new THREE.Group(), p = at(270, 7.3); G.position.set(p[0], 0, p[2]); G.rotation.y = p[3]; S.add(G); const b = new Builder(), M = '#a9b5ab', M2 = '#7f8c84';
    b.rbox(2.1, 2.25, .75, .12, 'metal', M, [0, 1.25, -.45]).box(2.2, .18, .9, 'metal', M2, [0, .09, -.42]).rbox(1.2, .85, .1, .06, 'flat', '#1b2a2c', [-.28, 1.72, -.05]).box(.45, .85, .08, 'flat', M2, [.72, 1.72, -.06]);
    for (let i = 0; i < 5; i++) b.cyl(.075, .075, .5, 'flat', '#cfe9dd', [-.72 + i * .22, 1.66, .03]).cyl(.08, .08, .12, 'flat', '#c23a2e', [-.72 + i * .22, 1.97, .03]).box(.1, .05, .02, 'flat', '#4c8f7a', [-.72 + i * .22, 1.62, .11]);
    for (let i = 0; i < 6; i++) b.ball(.035, 'flat', ['#c23a2e', '#d99a35', '#4fa06c'][i % 3], [.58 + (i % 3) * .14, 1.9 - (i / 3 | 0) * .16, .0]); b.box(.3, .16, .04, 'flat', '#d9e4c0', [.72, 1.48, 0]).rbox(1.7, .5, .1, .05, 'metal', M2, [0, .85, -.05]); for (let i = 0; i < 9; i++) b.box(.05, .3, .04, 'flat', '#59645f', [-.6 + i * .15, .85, .02]);
    // arm with needle, reclining chair
    b.cyl(.09, .11, .2, 'flat', M2, [.85, 2.45, -.3]).tube([[.85, 2.5, -.3], [.95, 2.85, .3], [.6, 2.6, .95], [.52, 2.0, 1.05]], .06, 'flat', '#59645f', 22).ball(.1, 'flat', '#d99a35', [.95, 2.82, .3]).ball(.1, 'flat', '#d99a35', [.6, 2.58, .95]).cyl(.07, .05, .34, 'flat', '#cfe9dd', [.5, 1.82, 1.06]).cyl(.01, .01, .26, 'flat', '#e8eee8', [.5, 1.55, 1.06], [0, 0, 0], 5);
    b.box(.55, .12, .5, 'metal', M2, [-.1, .08, 1.0]).cyl(.09, .12, .4, 'flat', '#454e4c', [-.1, .3, 1.0]).rbox(.72, .16, .75, .06, 'cloth', '#3f6b63', [-.1, .55, 1.15]).rbox(.7, .95, .16, .07, 'cloth', '#3f6b63', [-.1, 1.02, .66], [-.32, 0, 0]).rbox(.44, .24, .14, .06, 'cloth', '#4d7d73', [-.1, 1.58, .5], [-.32, 0, 0]).rbox(.6, .1, .55, .05, 'cloth', '#3f6b63', [-.1, .4, 1.72], [.45, 0, 0]);
    for (const s of [-1, 1]) b.box(.1, .07, .55, 'flat', '#454e4c', [-.1 + s * .43, .82, 1.1]).box(.06, .25, .06, 'flat', '#454e4c', [-.1 + s * .43, .68, 1.0]);
    // drip stand
    b.cyl(.02, .02, 1.9, 'flat', '#8c9690', [-.95, .95, .95]).cyl(.2, .22, .04, 'flat', '#59645f', [-.95, .03, .95]).box(.4, .03, .03, 'flat', '#8c9690', [-.95, 1.88, .95]).rbox(.18, .28, .06, .03, 'flat', '#d6b86a', [-.83, 1.68, .95]).tube([[-.83, 1.52, .95], [-.75, 1.1, 1.1], [-.55, .9, 1.15]], .01, 'flat', '#c9a75c', 10);
    G.add(b.done()); const sc = w.vials = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .06), new THREE.MeshBasicMaterial({ color: '#7dffd8' })); sc.position.set(-.28, 1.34, .02); G.add(sc);
    w.ledH = halo('#7dffd8', 2.4); w.ledH.position.set(-.28, 1.7, .2); G.add(w.ledH);
    const sg = sign(1.5, .36, signText('#e9e6d8', '#1f4a43', ['İNSAN KAL'])); sg.position.set(0, 2.62, -.2); G.add(sg);
    const [x, z] = pol(270, 5.6); w.lab.position.set(x, 2.4, z); w.things.push({ type: 'inject', x, z, r: 1.55, label: '', hold: 1.1 }); const c = pol(270, 7.4), k = pol(270, 6.2); w.solids.push({ x: c[0], z: c[1], r: 1.05 }, { x: k[0], z: k[1], r: .55 }); }
  /* console with green screen */
  { const b = new Builder(); b.at(...at(300, 7.5)); b.rbox(1.6, .95, .7, .06, 'metal', '#6b7772', [0, .5, 0]).box(1.7, .07, .8, 'metal', '#454e4c', [0, 1.0, 0]).rbox(.85, .65, .5, .06, 'flat', '#59645f', [-.25, 1.4, -.05]).box(.66, .46, .04, 'glow', '#d9a44c', [-.25, 1.42, .22]); for (let i = 0; i < 6; i++) b.box(.3 + r() * .25, .025, .045, 'flat', '#5e3c12', [-.32, 1.58 - i * .065, .23]); b.box(.6, .05, .24, 'flat', '#2f3634', [-.25, 1.06, .28], [.12, 0, 0]).cyl(.15, .15, .04, 'flat', '#d9e4c0', [.5, 1.2, .1], [Math.PI / 2 - .3, 0, 0]).cyl(.05, .05, .13, 'flat', '#e8dfc6', [.62, 1.1, .3]).box(.5, .6, .05, 'metal', '#59645f', [0, .5, .37]); S.add(b.done()); const [x, z] = pol(300, 7.5); w.solids.push({ x, z, r: .85 }); }
  /* workbench with pegboard */
  { const b = new Builder(); b.at(...at(150, 7.45)); b.box(2.9, .12, .95, 'floor', '#a9794c', [0, .95, .05]); for (const x of [-1.3, 1.3]) for (const z of [-.3, .4]) b.box(.12, .92, .12, 'metal', '#454e4c', [x, .46, z]); b.box(2.6, .06, .7, 'floor', '#8a623c', [0, .3, .05]).rbox(.7, .4, .5, .05, 'metal', '#b23a2c', [-.8, .53, .05]).box(.5, .35, .45, 'wood', '#8d7a4c', [.2, .5, .05]).cyl(.17, .17, .42, 'metal', '#59645f', [.85, .54, .05]);
    b.box(2.7, 1.25, .08, 'wood', '#7e6848', [0, 1.85, -.42]); const T = (x, y, h, c) => b.box(.06, h, .05, 'flat', '#5b3a28', [x, y, -.35]).box(.18, .12, .06, 'flat', c, [x, y + h / 2, -.35]); T(-1.05, 1.8, .5, '#9aa39e'); T(-.75, 1.85, .4, '#9aa39e'); b.ring(.13, .025, 'flat', '#9aa39e', [-.4, 1.95, -.35], [0, 0, 0]).box(.05, .55, .04, 'flat', '#b23a2c', [-.1, 1.85, -.35], [0, 0, .3]).box(.6, .13, .03, 'flat', '#b9c0bd', [.45, 2.1, -.35], [0, 0, .1]).box(.2, .12, .05, 'flat', '#5b3a28', [.1, 2.07, -.35]).tube([[.8, 2.2, -.34], [1.05, 2.0, -.33], [.85, 1.75, -.34], [1.1, 1.6, -.34]], .02, 'flat', '#d99a35', 16);
    b.box(.2, .22, .28, 'metal', '#59645f', [1.15, 1.12, .3]).box(.34, .1, .12, 'metal', '#454e4c', [1.15, 1.27, .3]).cyl(.05, .05, .2, 'flat', '#cfe9dd', [-1.1, 1.11, .15]).box(.3, .03, .4, 'flat', '#e8dfc6', [-.3, 1.03, .2], [0, .3, 0]).box(.05, .04, .4, 'flat', '#b9c0bd', [.35, 1.03, .25], [0, 1.0, 0]).box(.24, .16, .3, 'metal', '#7a865f', [.65, 1.09, -.05]);
    b.cyl(.07, .1, .05, 'flat', '#2c2a27', [-.72, 1.03, -.15]).tube([[-.72, 1.03, -.15], [-.85, 1.45, -.2], [-.6, 1.7, .05]], .02, 'flat', '#2c2a27', 12).add(new THREE.ConeGeometry(.15, .18, 12, 1, true), 'flat2', '#d99a35', [-.56, 1.68, .1], [-.35, 0, 0]).ball(.06, 'glow', '#fff0c0', [-.55, 1.63, .12]);
    S.add(b.done()); const [x, z] = pol(150, 6.1), q = pol(153, 6.9); w.lampL.position.set(q[0], 2.2, q[1]); w.things.push({ type: 'bench', x, z, r: 1.5, label: 'Tezgâhı kullan', hold: 0 }); for (const d of [142, 150, 158]) { const c = pol(d, 7.5); w.solids.push({ x: c[0], z: c[1], r: .72 }); } }
  /* storage shelf + fuel stack */
  { const b = new Builder(); b.at(...at(192, 7.75)); for (const y of [.12, .95, 1.78]) b.box(2.4, .07, .7, 'floor', '#8a623c', [0, y, 0]); for (const x of [-1.18, 1.18]) for (const z of [-.3, .3]) b.box(.07, 2.35, .07, 'metal', '#454e4c', [x, 1.17, z]);
    for (let i = 0; i < 3; i++) b.rbox(.36, .5, .24, .05, 'flat', ['#b23a2c', '#5c6650', '#5c6650'][i], [-.85 + i * .45, .42, .05]).box(.2, .05, .08, 'flat', '#23282a', [-.85 + i * .45, .7, .05]); b.box(.6, .55, .5, 'wood', '#9a7a52', [.75, .43, 0]).box(.55, .4, .5, 'wood', '#8d7a4c', [-.8, 1.2, 0]); for (let i = 0; i < 9; i++) b.cyl(.085, .085, .22, 'flat', ['#a54a34', '#d9b26a', '#4f6f78'][i % 3], [-.3 + (i % 5) * .2, 1.1 + (i / 5 | 0) * .22, .12 + (i % 2) * .05]); for (let i = 0; i < 4; i++) b.cyl(.13, .13, .34, 'flat', i % 2 ? '#7fa7ac' : '#c9b98e', [-.85 + i * .34, 1.99, 0]).cyl(.1, .1, .06, 'flat', '#59645f', [-.85 + i * .34, 2.19, 0]); b.rbox(.55, .34, .4, .06, 'flat', '#e9e6d8', [.78, 1.99, 0]).box(.2, .06, .02, 'flat', '#b23a2c', [.78, 2.0, .21]).box(.06, .2, .02, 'flat', '#b23a2c', [.78, 2.0, .21]);
    S.add(b.done()); for (const d of [185, 192, 199]) { const c = pol(d, 7.8); w.solids.push({ x: c[0], z: c[1], r: .55 }); }
    w.logs = []; const [px, pz] = pol(8, 3.35); for (let i = 0; i < 15; i++) { const row = i < 5 ? 0 : i < 9 ? 1 : i < 12 ? 2 : i < 14 ? 3 : 4, col = i - [0, 5, 9, 12, 14][row]; const q = new Builder(); q.cyl(.12, .13, 1.0, 'bark', '#80603f', [(col - (4 - row) / 2) * .26, .13 + row * .22, 0], [Math.PI / 2, 0, 0], 9).cyl(.1, .1, 1.02, 'flat', '#d3a970', [(col - (4 - row) / 2) * .26, .13 + row * .22, 0], [Math.PI / 2, 0, 0], 9); const m = q.done(); m.position.set(px, 0, pz); m.rotation.y = rad(-20); m.visible = false; S.add(m); w.logs.push(m); } }
  /* bunks; under one sheet lies the previous owner of this place */
  const bunk = (deg, d, sheet) => { const b = new Builder(); b.at(...at(deg, d, 90)); const M = '#3f4b4c'; for (const s of [-1, 1]) { b.tube([[-.5, 0, s * 1.05], [-.5, .95, s * 1.05], [0, 1.02, s * 1.05], [.5, .95, s * 1.05], [.5, 0, s * 1.05]], .035, 'flat', M, 22).box(.95, .04, .04, 'flat', M, [0, .68, s * 1.05]).box(.06, .06, 2.1, 'flat', M, [s * .48, .38, 0]); }
    b.rbox(.98, .2, 2.02, .07, 'cloth', '#c9c2a8', [0, .5, 0]); if (sheet) b.ball(.18, 'cloth', '#d9d6c6', [0, .72, -.7], [1, .8, 1.1]).ball(.3, 'cloth', '#d9d6c6', [0, .68, -.15], [1.05, .55, 1.7]).ball(.22, 'cloth', '#d9d6c6', [0, .66, .55], [1.05, .5, 1.9]).rbox(1.04, .1, 1.95, .04, 'cloth', '#d9d6c6', [0, .62, .02]).box(.12, .06, .3, 'flat', '#8d918a', [.55, .5, -.1], [0, 0, -.9]); else b.rbox(1.02, .13, 1.35, .05, 'cloth', '#4f6a63', [0, .6, .32]).rbox(.7, .15, .38, .07, 'cloth', '#e0dac4', [0, .67, -.75]).rbox(1.03, .08, .28, .03, 'cloth', '#d9d2ba', [0, .66, -.33]);
    S.add(b.done()); for (const k of [-.7, 0, .7]) { const c = pol(deg, d + k); w.solids.push({ x: c[0], z: c[1], r: .5 }); } return pol(deg, d); };
  { const p = bunk(72, 6.6, false); bunk(18, 6.6, true); const b = new Builder(), q = pol(86, 7.6), n = pol(31, 7.4); b.at(q[0], 0, q[1], rad(86)); b.box(.55, .6, .5, 'wood', '#8d6a44', [0, .3, 0]).box(.4, .03, .04, 'flat', '#2c2a27', [0, .4, -.27]).cyl(.05, .07, .22, 'flat', '#59645f', [.05, .71, 0]).ball(.07, 'glow', '#ffcf80', [.05, .84, 0]); b.at(n[0], 0, n[1], rad(31)); b.box(.55, .6, .5, 'wood', '#8d6a44', [0, .3, 0]).box(.32, .02, .42, 'flat', '#efe7cf', [0, .62, 0], [0, .3, 0]); for (let i = 0; i < 4; i++) b.box(.22, .005, .015, 'flat', INK, [0, .634, -.12 + i * .07], [0, .3, 0]); S.add(b.done()); w.solids.push({ x: q[0], z: q[1], r: .4 }, { x: n[0], z: n[1], r: .4 });
    const bp = pol(60, 6.0), np = pol(33, 6.4); w.things.push({ type: 'bed', x: bp[0], z: bp[1], r: 1.5, label: 'Uyu', hold: .9 }, { type: 'note', x: np[0], z: np[1], r: 1.15, label: 'Notu oku', hold: 0 }); }
  /* chained hatch to floor -2 */
  { const b = new Builder(), [x, z] = pol(320, 5.7); b.at(x, 0, z, rad(320)); b.cyl(.98, 1.05, .14, 'metal', '#454e4c', [0, .07, 0], [0, 0, 0], 26).cyl(.82, .82, .1, 'metal', '#7a865f', [0, .17, 0], [0, 0, 0], 26).ring(.28, .04, 'flat', '#b23a2c', [0, .27, 0]); S.add(b.done()); b.at(x, 0, z, rad(320)); for (let k = 0; k < 2; k++) for (let i = 0; i < 15; i++) { const t = (i / 14 - .5) * 2; b.add(new THREE.TorusGeometry(.075, .02, 6, 10), 'flat', '#b5bab4', [t * .92 * (k ? .72 : -.72), .3 - t * t * .06, t * .92 * .7], [i % 2 ? Math.PI / 2 : 0, k ? .8 : -.8, 0], [1.5, 1, 1]); } b.rbox(.24, .22, .12, .04, 'flat', '#d99a35', [0, .4, .0], [-1.2, 0, 0]); w.chains = b.done(); S.add(w.chains); w.hatchAt = [x, z]; const s = sign(.8, .34, signText('#e3a02c', INK, ['KAT -2'])); s.rotation.x = -Math.PI / 2; const [sx, sz] = pol(320, 4.45); s.position.set(sx, .03, sz); s.rotation.z = rad(45); S.add(s); w.solids.push({ x, z, r: .95 }); w.things.push({ type: 'hatch', x, z, r: 1.75, label: 'Kapağa bak', hold: 0 }); }
  /* lived-in corners */
  { const b = new Builder(), put = (deg, d, turn = 180) => { const [x, z] = pol(deg, d); b.at(x, 0, z, rad(deg + turn)); return [x, z]; }; let q;
    q = put(126, 5.3, 20); b.cyl(.72, .72, .07, 'floor', '#a9794c', [0, .8, 0], [0, 0, 0], 22).cyl(.07, .1, .78, 'metal', '#454e4c', [0, .4, 0]).cyl(.36, .4, .05, 'metal', '#454e4c', [0, .03, 0]).box(.85, .012, .6, 'flat', '#e8dfc6', [0, .845, 0], [0, .3, 0]).tube([[-.3, .86, .1], [-.05, .86, -.1], [.12, .86, .12], [.32, .86, -.05]], .012, 'flat', '#b23a2c', 12).cyl(.05, .05, .12, 'flat', '#a54a34', [.45, .9, .3]).cyl(.09, .1, .06, 'flat', '#59645f', [-.42, .87, -.3]).cyl(.06, .06, .15, 'glow', '#ffcf80', [-.42, .97, -.3]).cyl(.09, .07, .05, 'flat', '#59645f', [-.42, 1.07, -.3]); w.solids.push({ x: q[0], z: q[1], r: .72 });
    for (const [a, d] of [[113, 5.0], [135, 6.0]]) { q = put(a, d); b.cyl(.24, .24, .07, 'cloth', '#7a4a34', [0, .5, 0]).cyl(.04, .05, .46, 'flat', '#454e4c', [0, .25, 0]).cyl(.2, .22, .04, 'flat', '#454e4c', [0, .03, 0]); w.solids.push({ x: q[0], z: q[1], r: .25 }); }
    q = put(243, 8.0); for (let i = 0; i < 3; i++) b.box(.52, 1.95, .5, 'metal', ['#5f7a78', '#5f7a78', '#4f6866'][i], [-.54 + i * .54, .98, 0]).box(.04, .22, .05, 'flat', '#23282a', [-.38 + i * .54, 1.0, .27]).box(.3, .03, .02, 'flat', '#23282a', [-.54 + i * .54, 1.6, .26]).box(.3, .03, .02, 'flat', '#23282a', [-.54 + i * .54, 1.68, .26]); b.rbox(.5, .22, .4, .08, 'cloth', '#7a5f3a', [-.3, 2.07, 0]); for (const o of [-4, 0, 4]) { const c = pol(243 + o, 8.0); w.solids.push({ x: c[0], z: c[1], r: .45 }); }
    for (const [a, d, c] of [[358, 7.7, '#4d5a50'], [3, 8.0, '#b23a2c'], [359, 6.9, '#4d5a50']]) { q = put(a, d); b.cyl(.33, .33, .95, 'metal', c, [0, .48, 0], [0, 0, 0], 16).ring(.335, .025, 'flat', '#2a2e2a', [0, .32, 0]).ring(.335, .025, 'flat', '#2a2e2a', [0, .65, 0]).cyl(.05, .05, .04, 'flat', '#23282a', [.15, .97, 0]); w.solids.push({ x: q[0], z: q[1], r: .36 }); }
    q = put(120, 7.75, 90); for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) b.ball(.26, 'cloth', ['#a89871', '#978660'][(i + j) % 2], [0, .13 + j * .2, (i - (3 - j) / 2) * .46], [.75, .5, .98]); for (const o of [-5, 2]) { const c = pol(120 + o, 7.75); w.solids.push({ x: c[0], z: c[1], r: .45 }); }
    put(45, 6.6, 90); b.box(1.6, .02, 2.3, 'cloth', '#8d3e35', [0, .012, 0]).box(1.35, .022, 2.05, 'cloth', '#b9764c', [0, .013, 0]).box(1.0, .024, 1.7, 'cloth', '#8d3e35', [0, .014, 0]);
    put(222, 5.0); b.add(new THREE.CircleGeometry(.5, 9), 'flat', '#6d2a22', [0, .012, 0], [-Math.PI / 2, 0, 0], [1.3, .7, 1]).add(new THREE.CircleGeometry(.16, 7), 'flat', '#6d2a22', [.8, .012, .5], [-Math.PI / 2, 0, 0]).add(new THREE.CircleGeometry(.1, 7), 'flat', '#6d2a22', [1.1, .012, .9], [-Math.PI / 2, 0, 0]);
    S.add(b.done()); }
  /* wall dressing */
  { const deco = (deg, fn) => { const s = segAt(deg); fn(s.f, R + .0, s); }; deco(255, (f, Z) => { f.rbox(.7, .9, .25, .05, 'metal', '#7f8c84', [1.5, 1.75, Z - .15]).tube([[1.5, 2.2, Z - .15], [1.5, 2.5, Z - .15], [1.0, 2.75, Z - .2]], .035, 'flat', '#23282a', 10); });
    deco(195, (f, Z) => { f.cyl(.3, .3, .22, 'flat', '#454e4c', [-1.7, 2.1, Z - .15], [Math.PI / 2, 0, 0], 20).cyl(.25, .25, .25, 'flat', '#e8dfc6', [-1.7, 2.1, Z - .16], [Math.PI / 2, 0, 0], 20).box(.02, .2, .02, 'flat', INK, [-1.68, 2.16, Z - .3], [0, 0, .5]); });
    deco(315, (f, Z) => { for (let i = 0; i < 4; i++) f.cyl(.13, .13, .75, 'flat', i % 2 ? '#b23a2c' : '#c9c2a8', [-1.4 + i * .36, .55, Z - .35]).cyl(.05, .05, .16, 'flat', '#3a3f38', [-1.4 + i * .36, 1.0, Z - .35]); });
    const po = (deg, x, y, m, rz) => { const s = segAt(deg); m.position.set(x, y, R - .04); m.rotation.set(0, Math.PI, rz); (s.extra = s.extra || new THREE.Group()).add(m); };
    po(165, -1.3, 1.9, sign(.8, 1.05, signText('#e9e6d8', '#a62a20', ['İĞNE', 'YOKSA', 'UYKU', 'YOK'])), .04); po(285, -.2, 2.0, sign(1.0, .7, signText('#e3a02c', INK, ['ELEKTRİK', '= İNSAN'])), -.03); po(255, -1.6, 1.8, sign(.6, .8, signText('#cfd8cf', '#1f4a43', ['GÜN', '||||', '||||', '||'])), .03); po(315, 1.2, 1.9, sign(.9, .65, signText('#e9e6d8', '#1f4a43', ['TAHLİYE', 'PLANI'])), .02); }
  for (const s of w.segs) { s.fg = s.f.done(); s.lg = s.l.done(); s.g.add(s.fg, s.lg); if (s.extra) s.fg.add(s.extra); if (s.isD < 0) s.fg.add(s.gl); delete s.f; delete s.l; delete s.add; }
  w.puffs = new Puffs(S); let flick = 1;
  w.update = (dt, t, day, st) => {
    const on = st.fuel > 0, lvl = on ? .62 + .38 * Math.min(1, st.fuel / 45) : 0; flick = lerp(flick, on && st.fuel < 15 ? (Math.sin(t * 31) > .3 ? 1 : .35) : 1, .4);
    L.intensity = 1.15 * lvl * flick * (1 + Math.sin(t * 3) * .03); w.lab.intensity = on ? .6 * flick : 0; w.lampL.intensity = on ? .6 * flick : 0; w.hemi.intensity = on ? .5 * (.6 + .4 * lvl) : .24; w.hemi.color.set(on ? '#ffe6c8' : '#8fb0cc');
    const alarm = st.raid > 0; w.red.intensity = (!on || alarm) ? .3 + .3 * Math.sin(t * 6) : 0;
    w.orb.material.color.setRGB(.022, .013, .009).lerp(_c.setRGB(1, 1, 1), lvl * flick); w.ember.visible = on; w.orb.rotation.y += dt * .4 * lvl; w.halo.material.opacity = lvl * flick * .5; w.ledH.material.opacity = on ? .25 : 0;
    w.rings.forEach((m, i) => { m.rotation.x += dt * lvl * (.35 + i * .16); m.rotation.y += dt * lvl * (.25 - i * .2); });
    const pw = _c.set(on ? '#ffb050' : '#2c2420').convertSRGBToLinear(); w.cables.forEach((c, i) => c.material.color.copy(pw).multiplyScalar(on ? (.7 + .3 * Math.sin(t * 5 - i)) * flick : 1)); w.strips.forEach(s => { s.material.color.copy(pw).multiplyScalar(on ? flick : 1); s.halo.visible = on; }); w.vials.material.color.set(on ? '#7dffd8' : '#1b2a2c');
    w.logs.forEach((m, i) => m.visible = i < st.wood);
    for (const d of w.doors) { d.lamp.material.color.set(d.broken ? '#201a18' : d.hit > 0 ? '#ff3a24' : d.hp < 60 ? '#ffb050' : '#59d08a'); d.hit = Math.max(0, (d.hit || 0) - dt); d.D.rotation.x = d.broken ? -1.45 : Math.sin(t * 60) * .02 * (d.hit > 0 ? 1 : 0); d.D.position.y = d.broken ? .15 : 0; d.bars.forEach((m, i) => m.visible = !d.broken && i < d.bar); }
    w.puffs.update(dt, w.floor);
  };
  w.cutaway = yaw => { for (const s of w.segs) { const c = Math.cos(rad(s.deg) - yaw), v = c < .2; s.fg.visible = v; s.lg.visible = !v; } };
  return w;
}
