// PATIENT ZERO demo: high ground. Terraces, stairs, and the way enemies find to reach you on them.
'use strict';
/* A terrace is a solid with a top: it stops whoever stands lower and carries whoever stands higher.
   Stairs are only low terraces in a row, so walking, falling and enemies need no special case. */
const STEP = .25, CLIMB = .46;
function topOf(w, x0, x1, z0, z1, top) {
  if (!w.tops) { const f = w.floor; w.tops = []; w.floor = (x, z) => { let h = f(x, z); for (const o of w.tops) if (o.top > h && x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && !o.off) h = o.top; return h; }; }
  const q = { x0, x1, z0, z1, top }; w.tops.push(q); w.solids.push(q); return q;
}
const FACE = { rock: ['concrete', '#7c7a6c', '#8f8d7c'], concrete: ['concrete', '#9a9d90', '#aeb0a2'], wood: ['floor', '#7d5f42', '#957350'], metal: ['metal', '#5d6a6c', '#77868a'] };
/* o: h top, base what it stands on, look, stairs [{ side, at, w }], rail [sides], paint (a ground mesh maker) */
/* cliff stone: warm, darker than the loose rubble, cut flat on top so it never hides the edge */
function crag(b, r, x, y, z, s, top, c) { const g = new THREE.DodecahedronGeometry(s, 0), P = g.attributes.position, seen = {}; for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(2)).join(), m = seen[k] || (seen[k] = .82 + r() * .42); P.setXYZ(i, P.getX(i) * m, Math.min(P.getY(i) * m, top - y), P.getZ(i) * m); } g.computeVertexNormals(); b.add(g, 'concrete', c, [x, y, z], [0, 0, 0]); }
function terrace(w, b, r, x0, x1, z0, z1, o) {
  const h = o.h, base = o.base || 0, [tile, c, c2] = FACE[o.look || 'rock'], W = x1 - x0, D = z1 - z0, q = topOf(w, x0, x1, z0, z1, h);
  if (o.look === 'rock') {
    b.box(W - .3, h - base, D - .3, 'concrete', '#6b6a5c', [(x0 + x1) / 2, (h + base) / 2 - .03, (z0 + z1) / 2]);
    const edge = (n, f) => { for (let i = 0; i <= n; i++) for (let y = 0; y < Math.ceil((h - base) / .7); y++) { const [x, z] = f(i / n), s = .42 + r() * .3; crag(b, r, x + (r() - .5) * .16, base + .24 + y * .6, z + (r() - .5) * .16, s, h + .03, (o.tone || ['#7d7763', '#8b8470', '#6d6857'])[(i + y) % 3]); } };
    edge(Math.round(W / .72), u => [x0 + u * W, z1 - .12]); edge(Math.round(W / .8), u => [x0 + u * W, z0 + .12]); edge(Math.round(D / .72), u => [x0 + .12, z0 + u * D]); edge(Math.round(D / .72), u => [x1 - .12, z0 + u * D]);
  } else {
    b.box(W, h - base, D, tile, c, [(x0 + x1) / 2, (h + base) / 2 - .01, (z0 + z1) / 2]).box(W + .14, .14, D + .14, tile, c2, [(x0 + x1) / 2, h - .065, (z0 + z1) / 2]);
  }
  if (o.paint) { const m = o.paint(x0, z0, W, D); m.position.y = h + .012; w.scene.add(m); }
  for (const s of o.stairs || []) stairs(w, b, x0, x1, z0, z1, base, h, s, tile, c2);
  for (const s of o.rail || []) rail(w, b, x0, x1, z0, z1, h, s, o.stairs || []);
  return q;
}
function stairs(w, b, x0, x1, z0, z1, base, h, s, tile, col) {
  const n = Math.round((h - base) / STEP), d = s.d || .46, W = s.w || 2.4;
  for (let i = 1; i < n; i++) { const y = base + i * STEP, k = (n - i) * d, a = k - d, S = s.side; let R;
    if (S === 's') R = [s.at - W / 2, s.at + W / 2, z1 + a, z1 + k]; else if (S === 'n') R = [s.at - W / 2, s.at + W / 2, z0 - k, z0 - a]; else if (S === 'e') R = [x1 + a, x1 + k, s.at - W / 2, s.at + W / 2]; else R = [x0 - k, x0 - a, s.at - W / 2, s.at + W / 2];
    topOf(w, ...R, y); b.box(R[1] - R[0], y - base, R[3] - R[2], s.look || tile, i % 2 ? col : mixHex(col, '#2c2a27', .14), [(R[0] + R[1]) / 2, (y + base) / 2, (R[2] + R[3]) / 2]); }
}
/* a railing keeps you up; leave a side open and it is a way down */
function rail(w, b, x0, x1, z0, z1, h, side, st) {
  const X = side === 'n' || side === 's', at = side === 's' ? z1 - .1 : side === 'n' ? z0 + .1 : side === 'e' ? x1 - .1 : x0 + .1, gaps = st.filter(q => q.side === side).map(q => [q.at - (q.w || 2.4) / 2, q.at + (q.w || 2.4) / 2]).sort((a, c) => a[0] - c[0]); let p = X ? x0 : z0; const end = X ? x1 : z1;
  for (const [a, c] of [...gaps, [end, end]]) { const l = a - p; if (l > .3) { const m = (a + p) / 2; for (const y of [.5, .95]) b.box(X ? l : .06, .06, X ? .06 : l, 'metal', '#c98a35', X ? [m, h + y, at] : [at, h + y, m]); for (let i = 0; i <= Math.ceil(l / 1.4); i++) { const u = p + l * i / Math.ceil(l / 1.4); b.box(.07, 1, .07, 'metal', '#454e4c', X ? [u, h + .5, at] : [at, h + .5, u]); }
      w.solids.push(X ? { x0: p, x1: a, z0: at - .06, z1: at + .06, min: h - .5 } : { x0: at - .06, x1: at + .06, z0: p, z1: a, min: h - .5 }); } p = c; }
}
/* does this solid stop somebody at height y? */
const stops = (o, y) => !o.off && !(o.top !== undefined && y >= o.top - CLIMB) && !(o.min !== undefined && !(y > o.min));

/* ---- the way to the player: distances flood out from where the player stands ---- */
const NC = .45, NN = 100, UP = .4, nav = { w: null, sig: 0, at: -9, d: new Float32Array(NN * NN), h: new Float32Array(NN * NN), x: 0, z: 0, q: new Int32Array(NN * NN) };
function navCell(w, i, k) {
  const key = (i + 512) * 1024 + k + 512, c = w.navC.get(key); if (c !== undefined) return c; const x = (i + .5) * NC, z = (k + .5) * NC, h = w.floor(x, z); let bad = Math.hypot(x, z) > w.radius && !(w.zone || []).some(q => x > q[0] && x < q[1] && z > q[2] && z < q[3]);
  for (const o of w.solids) { if (o.off || o.top !== undefined || (o.min !== undefined && h <= o.min)) continue; if (o.r ? (x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + .15) ** 2 : x > o.x0 - .15 && x < o.x1 + .15 && z > o.z0 - .15 && z < o.z1 + .15) { bad = true; break; } }
  const v = bad ? -99 : h; w.navC.set(key, v); return v;
}
function navField(w, p, now) {
  if (nav.w === w && now - nav.at < .35 && now >= nav.at) return; let s = w.solids.length; for (const o of w.solids) if (o.off) s += 4099; if (!w.navC || w.navS !== s) { w.navC = new Map(); w.navS = s; }
  nav.w = w; nav.at = now; const x0 = nav.x = Math.floor(p.x / NC) - NN / 2, z0 = nav.z = Math.floor(p.z / NC) - NN / 2, { d, h, q } = nav; for (let k = 0; k < NN; k++) for (let i = 0; i < NN; i++) h[k * NN + i] = navCell(w, x0 + i, z0 + k); d.fill(1e9);
  let a = 0, e = 0; const s0 = (NN / 2) * NN + NN / 2; d[s0] = 0; if (h[s0] < -50) h[s0] = p.y; q[e++] = s0;
  while (a < e) { const c = q[a++], i = c % NN, k = c / NN | 0; for (let n = 0; n < 4; n++) { const I = i + (n === 0 ? 1 : n === 1 ? -1 : 0), K = k + (n === 2 ? 1 : n === 3 ? -1 : 0); if (I < 0 || K < 0 || I >= NN || K >= NN) continue; const g = K * NN + I; if (d[g] < 1e9 || h[g] < -50 || h[c] - h[g] > UP) continue; d[g] = d[c] + 1; q[e++] = g; } }
}
/* the next step from (x, z), or null when there is no way */
function navStep(x, z) {
  const i = Math.floor(x / NC) - nav.x, k = Math.floor(z / NC) - nav.z, { d, h } = nav; if (i < 1 || k < 1 || i > NN - 2 || k > NN - 2) return null; const c = k * NN + i, own = h[c]; let best = d[c], g = -1;
  for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { if (!a && !b) continue; const n = c + b * NN + a; if (d[n] >= best || (own > -50 && h[n] - own > UP)) continue; if (a && b && (d[c + a] > 1e8 || d[c + b * NN] > 1e8 || h[c + a] - own > UP || h[c + b * NN] - own > UP)) continue; best = d[n]; g = n; }
  if (g < 0) return null; const tx = (nav.x + g % NN + .5) * NC - x, tz = (nav.z + (g / NN | 0) + .5) * NC - z, l = Math.hypot(tx, tz) || 1; return [tx / l, tz / l];
}
/* a straight walk that meets no wall and no ledge going up */
function navClear(w, x, z, X, Z) { const l = Math.hypot(X - x, Z - z), n = Math.ceil(l / .4); let p = w.floor(x, z); for (let i = 1; i < n; i++) { const u = i / n, a = x + (X - x) * u, c = z + (Z - z) * u, v = navCell(w, Math.floor(a / NC), Math.floor(c / NC)); if (v < -50) return false; const f = w.floor(a, c); if (f - p > UP) return false; p = f; } return Math.abs(w.floor(X, Z) - p) < .55; }
