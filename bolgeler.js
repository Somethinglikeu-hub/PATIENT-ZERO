// PATIENT ZERO demo: the ground itself. Each region gets one place you see from afar, one way up, one short way back down.
'use strict';
/* a container you can stand on */
function roofOn(w, x0, x1, z0, z1, h) { w.solids = w.solids.filter(q => !(q.r && q.r > 1.1 && q.r < 1.3 && q.x > x0 - .2 && q.x < x1 + .2 && q.z > z0 - .2 && q.z < z1 + .2)); const q = topOf(w, x0, x1, z0, z1, h); for (const t of w.tall || []) if (t.x > x0 && t.x < x1 && t.z > z0 && t.z < z1) t.roof = h; return q; }

/* ================= COUNTRYSIDE: Sawmill Hill, north of the house =================
   lane, first shelf, second shelf. The tower on top can be seen from the road */
function addHill(w) {
  const r = rng(2101), S = w.scene, loot = lootFor(w), b = new Builder(), solid = solidFor(w); w.zone = [[-20, 14, -66, -26.6]];
  for (const t of w.trees) if (t.x > -23 && t.x < 17 && t.z < -24.5) { t.g.visible = false; t.off = true; if (t.solid) t.solid.off = true; } w.trees = w.trees.filter(t => !t.off);
  const pt = (X, Z, W, D, path, veins = 0) => { const m = wildGround(r, X, Z, W, D, { base: '#68803f', tint: 'rgba(150,128,74,.22)', veins, vein: '#7a5a34', path }); return m; };
  { const m = pt(-24, -37, 42, 14, [[-1, -23], [-2, -28], [-3, -33], [-3, -37]]); m.position.y = .012; S.add(m); }
  terrace(w, b, r, -20, 14, -66, -36, { h: 1.5, look: 'rock', stairs: [{ side: 's', at: -3, w: 3.2, look: 'floor' }, { side: 's', at: 10.4, w: 1.8, look: 'floor' }], paint: (X, Z, W, D) => pt(X, Z, W, D, [[-3, -36], [-1, -41], [3, -45], [4, -50]]) });
  terrace(w, b, r, -20, 14, -66, -50, { h: 3, base: 1.5, look: 'rock', stairs: [{ side: 's', at: 4, w: 3, look: 'floor' }], paint: (X, Z, W, D) => pt(X, Z, W, D, [[4, -50], [2, -54], [-4, -57], [-9, -57]]) });
  // a log bridge down from the second shelf: the quick way back
  topOf(w, -14.8, -12.6, -50, -46.2, 2.6); for (let i = 0; i < 4; i++) b.cyl(.26, .28, 4.2, 'bark', '#7a5a3c', [-14.5 + i * .54, 2.35, -48], [Math.PI / 2, 0, 0], 9); for (const z of [-49, -46.6]) b.box(2.4, .9, .3, 'wood', '#5e4632', [-13.7, 1.9, z]);
  /* the open saw shed */
  { const y = 3, X = -9, Z = -58; for (const x of [-15, -3]) for (const z of [-62, -54]) { const H = z > -60 ? 1.1 : 3.6; b.box(.3, H, .3, 'wood', '#5e4632', [x, y + H / 2, z]); w.solids.push({ x, z, r: .24 }); } b.box(12.6, .28, .28, 'wood', '#6d5338', [X, y + 3.6, -62]); for (const x of [-15, -11, -7, -3]) b.box(.2, .2, 3.4, 'wood', '#6d5338', [x, y + 3.1, -60.6], [.42, 0, 0]); for (let i = 0; i < 4; i++) b.box(3.2, .06, 1.1, 'metal', i % 2 ? '#8a4a34' : '#7a5a4a', [-13.4 + i * 3.1, y + 3.95, -61.4 + (i % 3) * .5], [.06, 0, 0]);
    b.box(6.4, .16, 1.4, 'floor', '#8d6b44', [X, y + .85, Z]); for (const s of [-2.8, 0, 2.8]) b.box(.2, .8, 1.2, 'wood', '#5e4632', [X + s, y + .4, Z]); b.add(new THREE.CylinderGeometry(.72, .72, .05, 26), 'metal', '#c9d0cc', [X + .4, y + 1.05, Z], [Math.PI / 2, 0, 0]); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; b.box(.1, .1, .05, 'flat', '#9aa39e', [X + .4 + Math.cos(a) * .73, y + 1.05 + Math.sin(a) * .73, Z], [0, 0, a]); } b.cyl(.34, .36, 2.6, 'bark', '#7a5a3c', [X - 1.8, y + 1.25, Z], [0, 0, Math.PI / 2], 11); solid(X - 3.3, X + 3.3, Z - .75, Z + .75);
    for (let i = 0; i < 80; i++) b.box(.05 + r() * .1, .02, .03 + r() * .05, 'flat', ['#d9b87c', '#c9a565', '#e6cc96'][i % 3], [X + .4 + (r() - .5) * 4.4, y + .03, Z + 1.7 + (r() - .5) * 2.2], [0, r() * 3, 0]); b.add(new THREE.ConeGeometry(1.1, .8, 14), 'wood', '#d2ad6c', [X + 4.6, y + .4, Z - 2.4]).add(new THREE.ConeGeometry(.6, .5, 12), 'wood', '#dcbb7e', [X + 5.5, y + .25, Z - 1.5]);
    w.baltaG = new THREE.Group(); { const q = new Builder(); q.cyl(.5, .62, .62, 'bark', '#5b4a3c', [0, .31, 0], [0, 0, 0], 13).cyl(.46, .48, .03, 'flat', '#d2b27c', [0, .63, 0], [0, 0, 0], 13).ring(.26, .012, 'flat', '#a07f4e', [0, .65, 0]); const g = q.done(); g.position.set(X, y, -56.9); S.add(g); const a = armModel('balta'); a.scale.setScalar(1.25); a.rotation.set(1.05, .5, 0); a.position.set(0, 1.18, .42); w.baltaG.add(a); w.baltaG.position.set(X, y, -56.9); S.add(w.baltaG); w.solids.push({ x: X, z: -56.9, r: .5 }); } w.solids.push({ x: X + 4.6, z: Z - 2.4, r: .9 }); }
  /* the watch tower: the landmark */
  { const x = 9.6, z = -59, y = 3, C = '#6d5338'; for (const s of [-1, 1]) for (const q of [-1, 1]) { b.box(.24, 9, .24, 'wood', C, [x + s * 1.25, y + 4.4, z + q * 1.25], [q * -.06, 0, s * .06]); w.solids.push({ x: x + s * 1.5, z: z + q * 1.5, r: .22 }); } for (let k = 0; k < 4; k++) for (const q of [-1, 1]) b.box(3, .12, .1, 'wood', '#7d6243', [x, y + 1.2 + k * 1.9, z + q * 1.35], [0, 0, k % 2 ? .5 : -.5]); b.box(3.4, .2, 3.4, 'floor', '#8d6b44', [x, y + 8.6, z]).box(3.6, .16, 3.6, 'shingle', '#8a3f2c', [x, y + 11.2, z], [.12, 0, 0]); for (const s of [-1, 1]) for (const q of [-1, 1]) b.box(.14, 2.6, .14, 'wood', C, [x + s * 1.5, y + 9.9, z + q * 1.5]); for (const q of [-1, 1]) b.box(3.3, .7, .08, 'wood', '#a8452e', [x, y + 9.1, z + q * 1.6]).box(.08, .7, 3.3, 'wood', '#a8452e', [x + q * 1.6, y + 9.1, z]); for (let i = 0; i < 17; i++) b.box(.6, .06, .08, 'wood', '#a58a62', [x, y + .5 + i * .5, z + 1.5]);
    const g = sign(1.7, .5, signText('#a8452e', '#f3e6c8', ['YANGIN KULESİ'])); g.position.set(x, y + 2.7, z + 1.62); S.add(g); }
  // timber: stacks on both shelves, stumps in the lane
  const stack = (x, z, y, n = 4) => { for (let q = 0; q < 3; q++) for (let i = 0; i < n - q; i++) b.cyl(.27, .29, 3.4, 'bark', ['#6b5340', '#7a5a3c'][i % 2], [x, y + .28 + q * .47, z + (i - (n - 1 - q) / 2) * .56], [0, 0, Math.PI / 2], 9).cyl(.23, .23, 3.44, 'flat', '#cfa56c', [x, y + .28 + q * .47, z + (i - (n - 1 - q) / 2) * .56], [0, 0, Math.PI / 2], 9); solid(x - 1.75, x + 1.75, z - n * .28, z + n * .28); };
  stack(-12, -41, 1.5); stack(9, -42.6, 1.5, 3); stack(-16.4, -46.6, 1.5, 3); stack(11, -52.6, 3, 3); stack(-9, -31.6, 0, 3); for (let i = 0; i < 12; i++) { const x = -18 + r() * 30, z = -35 + r() * 7; if (Math.abs(x + 2.4) < 3.4 || Math.abs(x + 9) < 3 || Math.hypot(x - 10, z + 34) < 2.6) continue; b.cyl(.3, .4, .4, 'bark', '#5b4a3c', [x, .2, z], [0, 0, 0], 10).cyl(.27, .28, .03, 'flat', '#d2b27c', [x, .41, z], [0, 0, 0], 10); w.solids.push({ x, z, r: .34 }); }
  // the logs that wait on a chain above the stairs
  w.kut = new THREE.Group(); { const q = new Builder(); for (let i = 0; i < 3; i++) q.cyl(.36, .38, 3.6, 'bark', '#7a5a3c', [0, .38, -i * .78], [0, 0, Math.PI / 2], 11).cyl(.31, .31, 3.64, 'flat', '#d2a970', [0, .38, -i * .78], [0, 0, Math.PI / 2], 11); for (let i = 0; i < 2; i++) q.cyl(.36, .38, 3.6, 'bark', '#6b5340', [0, 1.04, -.39 - i * .78], [0, 0, Math.PI / 2], 11).cyl(.31, .31, 3.64, 'flat', '#d2a970', [0, 1.04, -.39 - i * .78], [0, 0, Math.PI / 2], 11); w.kut.add(q.done()); w.kut.position.set(-3, 3, -51.6); S.add(w.kut); } w.kutS = solid(-4.9, -1.1, -53.6, -51.2);
  for (const s of [-1, 1]) b.box(.16, 1.5, .16, 'metal', '#a8452e', [-3 + s * 2.2, 3.75, -50.9]);
  { const s = sign(2, .56, signText('#8d6b44', INK, ['KERESTE'])); s.position.set(-6.4, 1.9, -25.4); s.rotation.y = .4; S.add(s); for (const q of [-.8, .8]) b.box(.12, 2, .12, 'wood', '#5e4632', [-6.4 + q * .92, 1, -25.45 - q * .4]); }
  S.add(b.done()); if (w.mkTree) { for (const [x, z] of [[-17, -30.4], [6.4, -30.6], [12, -31.6], [-18, -39.6], [13, -47], [-18.4, -52.6], [-17.8, -63.4], [2, -63.8], [12.4, -64.4], [-6, -44.6], [6, -38.6]]) w.mkTree(x, z); for (let i = 0; i < 46; i++) { const u = i / 46, s = i % 3; w.mkTree(s === 0 ? -23 - r() * 5 : s === 1 ? 17 + r() * 5 : -24 + u * 44, s === 2 ? -69 - r() * 5 : -27 - u * 42, true); } for (const t of w.trees) t.g.position.y = w.floor(t.x, t.z); }
  w.things.push({ type: 'balta', x: -9, z: -56.4, r: 1.7, label: 'Tomruktaki baltayı çek', hold: 1 }, { type: 'kutuk', x: -.2, z: -52.2, r: 1.6, label: 'Zinciri çöz, kütükleri sal', hold: .5 }, { type: 'kule', x: 9.6, z: -56.6, r: 1.5, label: 'Kuleye çık, etrafa bak', hold: .6 });
  loot('hl_box', 12.2, -62.6, 'Bekçi sandığını aç', { scrap: 4, ammo: 4, berry: 2 }, '+4 hurda, +4 mermi, +2 yemek'); loot('hl_low', -17.8, -43, 'Oduncu çantasını al', { band: 1, bottle: 1, scrap: 2 }, '+1 bandaj, +1 matara, +2 hurda');
  w.hill = [[-2, -31, 0], [6, -33, 0], [-14, -33.6, 1], [-6, -40, 0], [7.4, -45.8, 0], [-10, -46, 7], [2, -56, 0], [-13, -56, 2], [6.8, -62, 1]];
}

/* ================= CITY: a deck above the market, a post over the bridge road, a fallen front ================= */
function raiseCity(w) {
  const r = rng(2201), S = w.scene, b = new Builder(), loot = lootFor(w);
  terrace(w, b, r, -7.6, 3, -19.6, -17.1, { h: 1.75, look: 'concrete', stairs: [{ side: 'w', at: -18.3, w: 2.2 }], rail: ['n'] }); for (let i = 0; i < 4; i++) b.box(.12, 2.4, .12, 'metal', '#454e4c', [-7 + i * 3.2, 2.9, -17.3]); { const c = new Builder(); c.box(10.4, .08, 1.7, 'cloth', '#b3352a', [-2.3, 4.05, -17.9], [.12, 0, 0]); tall(w, -2.3, -17.9, 6, new THREE.Group(), c.done()); }
  terrace(w, b, r, -30.6, -26.6, -4.9, -2.2, { h: 2, look: 'metal', stairs: [{ side: 'e', at: -3.5, w: 2 }], rail: ['w', 'n'] }); sandbags(b.at(0, 2, 0), r, -28.6, -2.55, 0, 5); b.at(0, 0, 0); w.solids.push({ x0: -30.2, x1: -27, z0: -2.75, z1: -2.35, min: 1.5 });
  terrace(w, b, r, 10.4, 16.2, -27.6, -23.2, { h: 1.25, look: 'rock', stairs: [{ side: 'w', at: -25.2, w: 2 }] }); for (let i = 0; i < 9; i++) b.box(.8 + r() * 1.6, .16, .5 + r() * .7, 'concrete', i % 2 ? '#a89880' : '#9a8f76', [11 + r() * 4.8, 1.3 + r() * .25, -27 + r() * 3.4], [r() * .4, r() * 3, r() * .4]); for (let i = 0; i < 6; i++) b.cyl(.02, .02, .9 + r(), 'flat', '#7e3021', [11 + r() * 4.8, 1.8, -27 + r() * 3.4], [r() * .8, 0, r() * .8]);
  loot('ct_deck', 2.2, -18, 'Terastaki masayı ara', { berry: 2, ammo: 5 }, '+2 yemek, +5 mermi'); loot('ct_post', -30, -4.2, 'Nöbetçi sandığını aç', { ammo: 6, band: 1 }, '+6 mermi, +1 bandaj'); loot('ct_rub', 15.6, -26.8, 'Molozu kaldır', { scrap: 5, molo: 1 }, '+5 hurda, +1 molotof', { hold: 1 });
  { const m = sign(1.3, 1.3, (g, a, h) => { g.fillStyle = '#a62a20'; g.fillRect(0, 0, a, h); g.fillStyle = '#f3efdc'; g.font = `700 ${h * .95}px "Barlow Condensed",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('M', a / 2, h * .54); }); m.position.set(26.4, 3.1, -3.3); m.rotation.y = -.5; S.add(m); b.cyl(.06, .08, 2.6, 'metal', '#454e4c', [26.4, 1.3, -3.36]); }
  S.add(b.done()); for (const p of [[-3, -18.4, 1], [13, -25, 0]]) w.spawns.push(p);
}

/* ================= HOSPITAL SQUARE: steps, a gun deck and the triage stage ================= */
function raiseSquare(w) {
  const r = rng(2301), S = w.scene, b = new Builder(), loot = lootFor(w), solid = solidFor(w);
  terrace(w, b, r, 15.8, 27.4, -5.9, -3.4, { h: 1.5, look: 'concrete', stairs: [{ side: 'w', at: -4.65, w: 2.6 }, { side: 's', at: 26, w: 1.8 }] }); for (let i = 0; i < 4; i++) { b.box(1.6, .5, .5, 'concrete', '#8f9486', [17.4 + i * 2.8, 1.75, -5.5]).ball(.4, 'leaf', '#4c6e3c', [17.2 + i * 2.8, 2.2, -5.5], [1.5, .8, .7]); }
  terrace(w, b, r, -27.6, -20.6, -5.7, -2.4, { h: 2, look: 'metal', stairs: [{ side: 'e', at: -4, w: 2.2 }], rail: ['w', 'n'] }); sandbags(b.at(0, 2, 0), r, -24.2, -2.8, 0, 7); b.at(0, 0, 0); w.solids.push({ x0: -26.4, x1: -22, z0: -3, z1: -2.6, min: 1.5 }); b.cyl(.05, .05, 1, 'metal', '#454e4c', [-25.6, 2.5, -4]).box(.6, .7, .7, 'metal', '#59645f', [-25.6, 3.2, -4], [0, .6, 0]).add(new THREE.CircleGeometry(.3, 14), 'glow', '#fff0c0', [-25.4, 3.22, -3.66], [0, .6, 0]);
  terrace(w, b, r, -2.6, 4.4, 1.6, 5, { h: 1.25, look: 'wood', stairs: [{ side: 'w', at: 3.3, w: 2 }] }); b.box(2, .1, .8, 'metal', '#8c9690', [3.1, 1.85, 2.6]).rbox(1.9, .16, .76, .05, 'cloth', '#c9c2a8', [3.1, 1.97, 2.6]).box(.7, .02, .5, 'flat', '#7d1a2c', [3.3, 2.06, 2.6]); for (const s of [-.8, .8]) for (const q of [-.3, .3]) b.cyl(.03, .03, .6, 'flat', '#59645f', [3.1 + s, 1.55, 2.6 + q]); w.solids.push({ x0: 2, x1: 4.2, z0: 2.1, z1: 3.1 });
  // the loudspeaker: whoever hears it walks to it
  b.cyl(.07, .1, 3.4, 'metal', '#454e4c', [11.4, 1.7, 8.8]).cyl(.2, .5, .6, 'metal', '#c9c4b2', [11.1, 3.3, 8.8], [0, 0, Math.PI / 2], 14).cyl(.2, .5, .6, 'metal', '#c9c4b2', [11.7, 3.3, 8.8], [0, 0, -Math.PI / 2], 14); w.solids.push({ x: 11.4, z: 8.8, r: .3 }); b.box(.8, 1, .5, 'metal', '#5b6a4a', [-1.8, 1.75, 2.1]).box(.5, .3, .04, 'flat', '#23282a', [-1.8, 1.95, 2.37]).box(.08, .08, .05, 'glow', '#8dff6a', [-1.6, 1.6, 2.37]); w.solids.push({ x: -1.8, z: 2.1, r: .45 });
  w.things.push({ type: 'hop', x: -1.6, z: 3, r: 1.2, label: 'Hoparlörü aç', hold: .5 }); w.lureAt = [11.4, 8.8]; loot('ds_deck', -26.8, -5, 'Cephane kutusunu aç', { ammo: 9 }, '+9 mermi'); loot('ds_ter', 26.7, -5.2, 'Ambulans çantasını aç', { med: 1, igne: 1 }, '+1 ilk yardım kiti, +1 iğne');
  S.add(b.done()); for (const p of [[21, -4.2, 1], [-22.6, -4.2, 0], [24.6, -4, 12]]) w.spawns.push(p);
}

/* ================= HARBOUR: the container tops, and who waits on them ================= */
function raiseHarbour(w) {
  const r = rng(2401), S = w.scene, b = new Builder(), loot = lootFor(w), st = (x1, z, h, wd) => stairs(w, b, 0, x1, 0, 0, 0, h, { side: 'e', at: z, w: wd }, 'metal', '#77868a');
  roofOn(w, 9.62, 15.58, 7.4, 9.8, 2.5); st(15.58, 8.1, 2.5, 1.5); roofOn(w, 23.62, 29.58, 5, 7.4, 2.5); st(29.58, 6.2, 2.5, 1.6); roofOn(w, -4.4, 1.6, 7.2, 9.6, 2.5); // two with stairs, one you reach by the plank
  topOf(w, 1.6, 9.62, 8.1, 9, 2.5); for (let i = 0; i < 9; i++) b.box(.8, .08, .9, 'floor', i % 2 ? '#8d6b44' : '#a07c50', [2.05 + i * .89, 2.46, 8.55]); b.box(7.9, 2.35, .62, 'wood', '#6d5338', [5.6, 1.2, 8.55]); for (let i = 0; i < 5; i++) for (const y of [.5, 1.3, 2.05]) b.box(1.5, .62, .72, 'wood', (i + y * 10) % 2 > 1 ? '#8d7a4c' : '#9a7a52', [2.5 + i * 1.56, y - .1, 8.55]);
  loot('hb_roof', -3.6, 8.4, 'Çatıdaki sandığı aç', { ammo: 8, scrap: 4 }, '+8 mermi, +4 hurda'); b.box(.9, .6, .7, 'wood', '#8d7a4c', [-3.6, 2.8, 7.7]); loot('hb_roof2', 24.4, 6.2, 'Nişancının çantasını al', { ammo: 10, med: 1 }, '+10 mermi, +1 ilk yardım kiti');
  b.box(1.6, .1, .6, 'wood', '#7d5a3c', [40.4, .9, -6.4]); w.things.push({ type: 'zipkin', x: 40.4, z: -5.6, r: 1.6, label: 'Duvardaki zıpkını al', hold: .8 });
  w.zipG = new THREE.Group(); { const a = armModel('zipkin'); a.scale.setScalar(1.2); a.rotation.set(0, Math.PI / 2, 0); a.position.set(40.4, 1.25, -6.4); w.zipG.add(a); S.add(w.zipG); }
  S.add(b.done()); w.posts = [[13.4, 8.6], [27.6, 6.2]]; w.spawns.push([20.6, 3, 11], [-26, 13.6, 13], [48, 4, 12]);
}

/* ================= ISLAND: ridges across the root wood, a tower over the camp ================= */
function raiseIsland(w) {
  const r = rng(2501), S = w.scene, b = new Builder(), loot = lootFor(w), TN = ['#6d5f52', '#7b6c5c', '#5d5148'], G = o => (X, Z, W, D) => wildGround(r, X, Z, W, D, { base: '#5c6641', tint: 'rgba(112,48,52,.2)', veins: 10, path: o });
  terrace(w, b, r, -38, -33.8, -13.7, 14, { h: 1.75, look: 'rock', tone: TN, stairs: [{ side: 'e', at: 5.8, w: 2.8 }, { side: 'w', at: 6.4, w: 2.8 }, { side: 'w', at: -8.6, w: 2 }], paint: G([[-33.8, 5.8], [-38, 6.4]]) });
  terrace(w, b, r, -57, -52.6, 6, 14, { h: 1.5, look: 'rock', tone: TN, stairs: [{ side: 'e', at: 8.4, w: 2 }, { side: 'n', at: -55, w: 2 }], paint: G([[-52.6, 8.4], [-55, 6]]) });
  terrace(w, b, r, 14.8, 22.6, -4.9, -1.1, { h: 1.5, look: 'concrete', stairs: [{ side: 'w', at: -2.6, w: 2.2 }, { side: 's', at: 21.4, w: 1.8 }] }); sandbags(b.at(0, 1.5, 0), r, 18, -1.5, 0, 5); b.at(0, 0, 0); w.solids.push({ x0: 16.4, x1: 19.6, z0: -1.7, z1: -1.3, min: 1 });
  terrace(w, b, r, 57.4, 63.6, -13.8, -9.6, { h: 2.25, look: 'metal', stairs: [{ side: 's', at: 62.2, w: 2 }], rail: ['n', 'e'] }); for (const [x, z] of [[57.8, -13.4], [57.8, -10], [63.2, -13.4]]) b.box(.14, 2.4, .14, 'metal', '#454e58', [x, 3.4, z]); b.box(6, .08, 4, 'cloth', '#5a636e', [60.5, 4.6, -11.7], [.06, 0, .03]);
  terrace(w, b, r, 44, 48, -4.6, -.6, { h: 1.25, look: 'wood', stairs: [{ side: 'w', at: -2.6, w: 1.8 }] });
  loot('is_ridge', -36, -12.4, 'Kayalıktaki cesedi ara', { ammo: 6, herb: 2 }, '+6 mermi, +2 şifalı ot'); loot('is_tower', 58.6, -12.8, 'Komuta çadırını ara', { ammo: 12, med: 1 }, '+12 mermi, +1 ilk yardım kiti', { hold: 1 }); loot('is_rock', -56, 13, 'Sıkışmış sandığı aç', { scrap: 6, igne: 1 }, '+6 hurda, +1 iğne');
  S.add(b.done()); w.posts = [[59.4, -10.4], [46, -1.4]]; w.spawns.push([-36, -4, 12], [-54.6, 10, 11], [-29, 11, 13], [-46, -9, 13], [34.6, 9.6, 11]);
}

/* ================= THE METRO: from the market to the hospital, under the wall =================
   platforms stand a metre above the rails. Once the power is on, the last train runs again */
const TRACK = [-4.5, -1.2];
function makeMetro() {
  const r = rng(2601), w = { name: 'metro', scene: new THREE.Scene(), solids: [], things: [], trees: [], blds: [], radius: 99, floor: () => 0, camD: 18, inD: 0 }, S = w.scene, b = new Builder(), loot = lootFor(w), solid = solidFor(w); streetMood(w, r, { blink: [-30, 3.4, -4], lamp: [7, 3, -8.6], red: [40, 3.4, -8] }); w.rain.visible = false; S.background = new THREE.Color('#0c1214'); w.fogView = S.background;
  { const m = yardGround(r, -50, -15, 100, 26, { base: [74, 76, 72], paint: [] }); S.add(m); }
  // rails and sleepers on two tracks
  for (let i = 0; i < 125; i++) for (const z of [-2.85, 1.3]) b.box(.26, .07, 2.5, 'wood', i % 3 ? '#4b3e32' : '#5a4a3a', [-49.6 + i * .8, .035, z], [0, (r() - .5) * .04, 0]); for (const z of [-3.6, -2.1, .55, 2.05]) b.box(100, .13, .09, 'metal', '#8c8478', [0, .12, z]).box(100, .04, .18, 'flat', '#3a332c', [0, .07, z]);
  for (let i = 0; i < 90; i++) rock(b, r, -49 + r() * 98, .03, -4.8 + r() * 7.6, .07 + r() * .13);
  const T = '#cdd2c2', T2 = '#9fae9f', plat = (x0, x1, z0, z1, o) => { terrace(w, b, r, x0, x1, z0, z1, { h: 1, look: 'concrete', ...o }); const e = z0 < -5 ? z1 : z0; b.box(x1 - x0, .02, .34, 'flat', '#e0a83a', [(x0 + x1) / 2, 1.012, e + (z0 < -5 ? -.36 : .36)]); for (let x = x0 + 1.4; x < x1; x += 1.4) b.box(.03, .014, Math.abs(z1 - z0) - 1, 'flat', '#8a8d80', [x, 1.008, (z0 + z1) / 2]); };
  plat(-48, -17, -13, -5, { stairs: [{ side: 'e', at: -8, w: 2.6 }] }); plat(-48, -14.4, 3.1, 9, { stairs: [{ side: 'n', at: -31, w: 2.6 }, { side: 'n', at: -18.6, w: 2.2 }] }); plat(17, 48, -13, -5, { stairs: [{ side: 'w', at: -8, w: 2.6 }, { side: 's', at: 25, w: 2.4 }] }); plat(15, 48, 3.1, 9, { stairs: [{ side: 'n', at: 19, w: 2.2 }, { side: 'n', at: 38, w: 2.4 }] });
  // pillars, benches, signs, strip lights
  const pil = (x, z) => { const lo = new Builder(), hi = new Builder(); lo.cyl(.42, .46, .7, 'concrete', '#a8452e', [x, 1.35, z], [0, 0, 0], 14); hi.cyl(.4, .42, 3, 'concrete', T, [x, 3.2, z], [0, 0, 0], 14).cyl(.62, .42, .5, 'concrete', T2, [x, 4.7, z], [0, 0, 0], 14); tall(w, x, z, .6, lo.done(), hi.done()); w.solids.push({ x, z, r: .45 }); };
  for (const x of [-43, -36, -29, -22, 21, 28, 35, 42]) { pil(x, -7.2); if (x !== -43) pil(x, 5.2); } const bench = (x, z) => { b.box(2.2, .1, .55, 'wood', '#a5673a', [x, 1.5, z]).box(.1, .45, .5, 'metal', '#454e4c', [x - .9, 1.25, z]).box(.1, .45, .5, 'metal', '#454e4c', [x + .9, 1.25, z]); solid(x - 1.1, x + 1.1, z - .3, z + .3); }; bench(-45.4, 8.2); bench(-25, 8.2); bench(-33, -12.2); bench(31, 8.2); bench(24.6, -12.2); bench(38, -12.2);
  /* walls drop away on the side the camera is on */
  w.wl = []; const wall = (deg, f) => { const q = new Builder(), l = new Builder(); f(q, l); const g = q.done(), k = l.done(); S.add(g, k); w.wl.push({ deg, g, k }); }, tile = (q, l, x0, x1, z, y0, H, sg) => { q.box(x1 - x0, H, .3, 'concrete', T, [(x0 + x1) / 2, y0 + H / 2, z]).box(x1 - x0, .5, .34, 'flat', '#a8452e', [(x0 + x1) / 2, y0 + 1.5, z]).box(x1 - x0, .24, .4, 'concrete', T2, [(x0 + x1) / 2, y0 + H, z]); for (let x = x0 + 1; x < x1; x += 2) q.box(.04, H, .32, 'flat', '#aab3a4', [x, y0 + H / 2, z]); for (let i = 0; i < (x1 - x0) / 3; i++) { const x = x0 + r() * (x1 - x0); q.box(.5 + r() * .8, .4 + r() * .7, .33, 'flat', '#8c8f80', [x, y0 + r() * H * .8, z]); } l.box(x1 - x0, y0 + .5, .3, 'concrete', '#77705f', [(x0 + x1) / 2, (y0 + .5) / 2, z]); };
  wall(180, (q, l) => { tile(q, l, -48, -14.2, -13.1, 0, 5); tile(q, l, 14.2, 48, -13.1, 0, 5); q.box(28.4, 4.4, .4, 'concrete', '#5d5f58', [0, 2.2, -12.3]); l.box(28.4, .5, .4, 'concrete', '#4b4d47', [0, .25, -12.3]); for (const x of [-41, -26, 24, 39]) { q.box(2.6, 1.7, .08, 'flat', '#efe7cf', [x, 3.3, -12.92]).box(2.4, 1.5, .1, 'flat', x < 0 ? '#5b7a62' : '#b3694a', [x, 3.3, -12.9]); } });
  wall(0, (q, l) => { tile(q, l, -48, -14.2, 9.1, 0, 5); tile(q, l, 14.2, 48, 9.1, 0, 5); q.box(28.4, 4.4, .4, 'concrete', '#5d5f58', [0, 2.2, 3.3]); l.box(28.4, .5, .4, 'concrete', '#4b4d47', [0, .25, 3.3]); });
  wall(270, (q, l) => { q.box(.4, 5, 24, 'concrete', T2, [-48.2, 2.5, -2]); l.box(.4, 1.4, 24, 'concrete', '#77705f', [-48.2, .7, -2]); }); wall(90, (q, l) => { q.box(.4, 5, 24, 'concrete', T2, [48.2, 2.5, -2]); l.box(.4, 1.4, 24, 'concrete', '#77705f', [48.2, .7, -2]); });
  solid(-99, 99, -60, -12.95); solid(-99, 99, 8.95, 60); solid(-99, -47.9, -60, 60); solid(47.9, 99, -60, 60); solid(-14.4, 14.4, 3.1, 60);
  // the tunnel between the stations: solid rock on both sides, a door into the control room
  solid(-14.2, 1.6, -13, -4.85); solid(12.4, 14.2, -13, -4.85); solid(1.6, 5.8, -5.05, -4.85); solid(8.2, 12.4, -5.05, -4.85); solid(1.6, 1.8, -12.4, -5); solid(12.2, 12.4, -12.4, -5);
  wall(180, (q, l) => { q.box(15.8, 4.2, 7.6, 'concrete', '#4d4f49', [-6.3, 2.1, -8.7]); l.box(15.8, .6, 7.6, 'concrete', '#3b3d38', [-6.3, .3, -8.7]); }); b.box(4.2, 1.3, .2, 'concrete', T2, [3.7, .65, -4.95]).box(4.2, 1.3, .2, 'concrete', T2, [10.3, .65, -4.95]).box(.2, 1.3, 7.4, 'concrete', T2, [1.7, .65, -8.7]).box(.2, 1.3, 7.4, 'concrete', T2, [12.3, .65, -8.7]).box(10.6, .04, 7.4, 'floor', '#6d6a5c', [7, .04, -8.7]);
  for (const s of [-1, 1]) for (const x of [-14.3, 14.3]) { b.box(.9, 4.6, .9, 'concrete', T2, [x, 2.3, s > 0 ? 3.5 : -5.3]); } for (const x of [-14.3, 14.3]) b.box(.9, .8, 9.7, 'concrete', T2, [x, 4.8, -.9]);
  // Recessed fixtures along the exposed concrete wall and a wayfinding band.
  const wallHigh=w.wl[w.wl.length-1].g;
  const trim=new Builder();
  for (const x of [-12,-6,0]) {
    trim.box(2.36,.33,.18,'metal','#222822',[x,3.32,-4.82])
        .box(.09,3.4,.09,'metal','#313432',[x-1.28,1.7,-4.82]);
  }
  trim.box(15.72,.28,.035,'flat','#9b4f39',[-6.3,1.29,-4.88]);
  wallHigh.add(trim.done());
  const label=sign(3.6,.97,(g,W,H)=>{
    g.fillStyle='#112733';g.fillRect(0,0,W,H);
    g.fillStyle='#ebdcb5';g.font='bold '+Math.floor(H*.67)+'px sans-serif';
    g.textBaseline='middle';g.fillText('23:40',W*.06,H*.54);
    g.beginPath();for(const [x,y] of [[.64,.42],[.8,.42],[.8,.2],[.95,.5],[.8,.8],[.8,.58],[.64,.58]])g.lineTo(x*W,y*H);g.fill();
  });
  label.position.set(-4.14,2.21,-4.74);wallHigh.add(label);
  w.lineLamps=[-12,-6,0].map(x=>{
    const m=new THREE.Mesh(new THREE.BoxGeometry(2.08,.125,.08),new THREE.MeshBasicMaterial());
    m.position.set(x,3.31,-4.7);wallHigh.add(m);return m;
  });
  w.lineGlow=new THREE.PointLight(0xff502c,1,9,1.6);S.add(w.lineGlow);
  // the control desk with the big switch
  b.box(5, .95, 1, 'metal', '#5f7a78', [7.4, .5, -11.4]).box(5.2, .08, 1.15, 'metal', '#454e4c', [7.4, 1, -11.4], [.12, 0, 0]).box(4.4, 1.6, .16, 'metal', '#59645f', [7.4, 2.1, -12]); for (let i = 0; i < 26; i++) b.box(.1, .1, .05, 'glow', ['#c23a2e', '#3a2a22', '#3a2a22', '#d99a35'][i % 4], [5.5 + (i % 13) * .32, 1.8 + (i / 13 | 0) * .5, -11.9]); b.box(4, .03, .04, 'flat', '#8dbb9a', [7.4, 2.05, -11.9]); solid(4.8, 10, -12.2, -10.8); w.things.push({ type: 'salter', x: 7.4, z: -10.1, r: 1.7, label: 'Akımı ver', hold: 1.4 }); loot('mt_room', 3, -11, 'Memurun dolabını aç', { ammo: 8, scrap: 4, band: 1 }, '+8 mermi, +4 hurda, +1 bandaj', { hold: .8 }); b.box(1, 1.9, .5, 'metal', '#5f7a78', [2.6, .95, -11.8]);
  // the train that left the rails years ago, on the far track
  const car = (b, x, z, a, o = {}) => { b.at(x, 0, z, a); b.rbox(o.L || 13, .7, 2.5, .1, 'metal', '#3d4a4c', [0, .62, 0]).rbox(o.L || 13, 1.9, 2.56, .22, 'metal', o.c || '#c9c4a8', [0, 1.95, 0]).box((o.L || 13) + .02, .3, 2.6, 'flat', '#a8322a', [0, 1.3, 0]).box((o.L || 13) - .4, .2, 2.1, 'metal', '#8c9690', [0, 2.98, 0]); const n = Math.floor((o.L || 13) / 1.7); for (let i = 0; i < n; i++) for (const s of [-1, 1]) b.box(i % 3 === 1 ? 1 : 1.2, i % 3 === 1 ? 1.7 : .8, .06, i % 3 === 1 ? 'metal' : 'flat', i % 3 === 1 ? '#8f9a90' : o.lit ? '#ffe2a0' : '#1b2628', [-(o.L || 13) / 2 + 1 + i * 1.7, i % 3 === 1 ? 1.75 : 2.15, s * 1.29]); for (const s of [-1, 1]) for (const q of [-1, 1]) b.cyl(.34, .34, .2, 'metal', '#2a2e30', [s * ((o.L || 13) / 2 - 1.6), .34, q * .75], [Math.PI / 2, 0, 0], 14); b.at(0, 0, 0); };
  { const lo = new Builder(), hi = new Builder(); car(hi, -1, 1.35, .035); lo.box(13, .8, 2.5, 'metal', '#3d4a4c', [-1, .5, 1.35], [0, .035, 0]); tall(w, -1, 1.35, 5.5, lo.done(), hi.done()); solid(-7.7, 5.7, .02, 3); } { const lo = new Builder(), hi = new Builder(); car(hi, -36.6, 1.35, -.02, { L: 11 }); lo.box(11, .8, 2.5, 'metal', '#3d4a4c', [-36.6, .5, 1.35]); tall(w, -36.6, 1.35, 5, lo.done(), hi.done()); solid(-42.2, -33, .05, 2.75); }
  // and the one that still runs
  w.train = new THREE.Group(); { const q = new Builder(); for (let i = 0; i < 2; i++) car(q, -i * 13.6, 0, 0, { lit: 1, c: '#d9d3b2' }); q.box(.1, 1, 1.9, 'glow', '#fff2c0', [6.6, 2.1, 0]).ball(.2, 'glow', '#fff6d8', [6.6, .9, .8]).ball(.2, 'glow', '#fff6d8', [6.6, .9, -.8]); w.train.add(q.done()); } w.train.position.set(-90, 0, -2.85); w.train.visible = false; S.add(w.train); w.trL = new THREE.PointLight('#ffe9b0', 0, 24, 1); S.add(w.trL); w.trT = 0; w.trX = -90;
  w.wrn = []; for (const x of [-45, -16, 16, 46]) { const m = new THREE.Mesh(new THREE.SphereGeometry(.2, 10, 8), new THREE.MeshBasicMaterial({ color: '#2a1210' })); m.position.set(x, 2.6, -5.6); S.add(m); w.wrn.push(m); b.cyl(.05, .06, 1.6, 'metal', '#454e4c', [x, 1.8, -5.6]); }
  // ticket booth, turnstiles, the way in and the way out
  b.box(2.4, 2.4, 1.6, 'metal', '#5f7a78', [-40, 2.2, 7.6]).box(1.8, .8, .06, 'flat', '#cfe0dc', [-40, 2.5, 6.78]).box(2.6, .1, 1.8, 'flat', '#a8322a', [-40, 3.45, 7.6]); solid(-41.2, -38.8, 6.8, 8.4); for (let i = 0; i < 3; i++) { const z = 4 + i * 1.5; b.box(.9, 1, .24, 'metal', '#8c9690', [-41.6, 1.5, z]); }
  { const g = new Builder(); g.box(.2, 3.4, 5.6, 'metal', '#59645f', [0, 1.7, 0]); for (let i = 0; i < 11; i++) g.box(.26, .06, 5.6, 'flat', '#23282a', [0, .3 + i * .3, 0]); g.box(.28, .5, 2.6, 'flat', '#d99a35', [0, 1.9, 0]); w.kep = g.done(); w.kep.position.set(44.6, 1, -9.6); S.add(w.kep); w.kepS = solid(44.4, 44.8, -13, -5); b.box(.3, 3.6, 1.6, 'concrete', T2, [44.6, 2.8, -5.9]); }
  const ex = (x, z, t, c, a) => { const s = sign(3.4, .8, signText(c, '#f3efdc', [t])); s.position.set(x, 3.7, z); s.rotation.y = a; S.add(s); return s; }; ex(-46.6, 6, 'ÇARŞI ÇIKIŞI', '#2f6a58', Math.PI / 2); ex(44.4, -9.4, 'HASTANE ÇIKIŞI', '#a62a20', -Math.PI / 2); ex(-31, -12.85, 'ÇARŞI', '#2c3f5a', 0); ex(31, -12.85, 'HASTANE', '#2c3f5a', 0); for (const [x, L, c, f] of [[-41, ['RAYA', 'İNMEYİN'], '#a62a20', '#f3efdc'], [-26, ['SON', 'TREN', '23.40'], '#2c3f5a', '#f3efdc'], [24, ['AŞI', 'GÜNÜ', 'BUGÜN'], '#e9e6d8', '#1f4a43'], [39, ['NE KADAR', 'SONRA', 'UYANIRIZ?'], '#23282a', '#e3a02c']]) { const s = sign(2.3, 1.45, signText(c, f, L)); s.position.set(x, 3.3, -12.82); S.add(s); }
  for (let i = 0; i < 7; i++) { b.box(1.6, .24, .3, 'concrete', '#8f9486', [-47.2, 1.1 + i * .24, 6], [0, Math.PI / 2, 0]); b.box(1.6, .24, .3, 'concrete', '#8f9486', [46.4 + i * .2, 1.1 + i * .24, -9], [0, Math.PI / 2, 0]); }
  w.things.push({ type: 'metro0', x: -46.2, z: 6, r: 1.7, label: 'Şehre çık', hold: 0 }, { type: 'metro1', x: 46.2, z: -9, r: 1.7, label: 'Hastane meydanına çık', hold: 0 }, { type: 'defter', x: -37.6, z: 7.6, r: 1.2, label: 'Gişe defterini oku', hold: 0 });
  loot('mt_n', -45.6, -11.6, 'Bavulları aç', { berry: 3, bottle: 1, scrap: 3 }, '+3 yemek, +1 matara, +3 hurda'); loot('mt_s', 45.4, 7.4, 'Güvenlik dolabını kır', { ammo: 10, molo: 1 }, '+10 mermi, +1 molotof', { hold: 1 }); loot('mt_e', 22.6, 8, 'İlk yardım dolabını aç', { med: 1, herb: 1 }, '+1 ilk yardım kiti, +1 şifalı ot'); for (const [x, z, c] of [[-46.4, -12, '#7a4a34'], [-45, -12.1, '#4d5a70'], [-44.2, -11.6, '#8a6a3a']]) b.rbox(.8, .6, .36, .06, 'cloth', c, [x, 1.32, z], [0, r(), 0]);
  // what still glows
  for (const [x, z, on] of [[-40, -9, 1], [-26, -9, 0], [-36, 6.8, 0], [-22, 6.8, 1], [24, -9, 0], [38, -9, 1], [26, 6.8, 1], [40, 6.8, 0], [7, -8, 1]]) b.box(2.6, .07, .16, on ? 'glow' : 'flat', on ? '#ffe2a0' : '#3a3a34', [x, 4.9, z]).box(.03, .5, .03, 'flat', '#23282a', [x, 5.2, z]);
  S.add(b.done());
  w.spawns = [[-38, 5, 0], [-28, 7.4, 0, 1], [-24, 1.2, 1], [-20.6, 6.6, 0], [-34, -9, 0], [-41, -10, 1], [-24, -10.4, 11], [-10, -2.8, 0, 1], [-1.4, -2.9, 1], [2.4, -2.9, 7], [9.6, -7.4, 0, 1], [4.4, -7.6, 0], [18.6, -1.6, 0], [24, -9.4, 12], [28, -9, 0], [32, -10.6, 0], [35, 6.6, 0], [27, 6.8, 13], [40.6, -10, 11]];
  w.puffs = new Puffs(S); const up = w.update; w.update = (dt, t, day, st) => {
    const on = !!(st && st.ray); up(dt, t, .86, st); w.rain.visible = false; S.background.set('#0c1214'); S.fog.color.copy(S.background); w.night = .4; w.hemi.intensity = on ? .43 : .3; w.hemi.color.set(on ? '#ffeccc' : '#8fb0b8'); w.sun.intensity = on ? .3 : .12; w.lamp.intensity = on ? 1 : .5 + .3 * Math.sin(t * 21) * Math.sin(t * 5.3); w.kepO = lerp(w.kepO || 0, st && st.metro ? 1 : 0, 1 - Math.exp(-1.4 * dt)); w.kep.position.y = 1 + 3.2 * w.kepO; w.kep.visible = w.kepO < .97; w.kepS.off = !!(st && st.metro);
    const wr = on && w.trT < 2.6 && Math.sin(t * 14) > 0; for (const m of w.wrn) m.material.color.set(wr || (w.train.visible && Math.sin(t * 20) > 0) ? '#ff4a30' : '#2a1210');
  };
  w.cutaway = (yaw, P) => { fadeTall(w, yaw, P); for (const q of w.wl) { const v = Math.cos(rad(q.deg) - yaw) < .2; q.g.visible = v; q.k.visible = !v; } }; return w;
}
