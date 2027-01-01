// PATIENT ZERO demo: what the hero fights with, and what stops caring about a plain swing.
'use strict';
/* Each weapon answers one question the others cannot: machete for speed, axe for plates and wood, harpoon for reach. */
const ARMS = {
  pala: { name: 'Pala', mul: [1, 1.2, 1.4] },
  balta: { name: 'Balta', mul: [1.15, 1.45, 1.75],
    light: { d: .5, at: .19, reach: 2.3, arc: -.05, dmg: 1.9, push: 9, cost: 13, stop: .1, shake: .3 },
    back: { d: .54, at: .2, reach: 2.4, arc: -.1, dmg: 2.2, push: 11, cost: 14, stop: .11, shake: .34 },
    heavy: { d: .8, at: .32, reach: 2.9, arc: -.1, dmg: 4.8, push: 14, cost: 24, stop: .17, shake: .7 },
    spin: { d: .8, at: .22, reach: 3, arc: -2, dmg: 2.8, push: 12, cost: 28, stop: .14, shake: .55 } },
  zipkin: { name: 'Zıpkın', mul: [1.1, 1.4, 1.7],
    light: { d: .32, at: .1, reach: 3.4, arc: .84, dmg: 1.15, push: 6, cost: 8, stop: .05, shake: .14 },
    back: { d: .36, at: .11, reach: 3.7, arc: .84, dmg: 1.45, push: 9, cost: 9, stop: .06, shake: .18 },
    heavy: { d: .56, at: .16, reach: 0, arc: 1, dmg: 2.4, push: 0, cost: 16, stop: .1, shake: .3 },
    spin: { d: .66, at: .17, reach: 3.3, arc: -2, dmg: 1.5, push: 12, cost: 22, stop: .1, shake: .35 } }
};
function armModel(k) {
  const b = new Body();
  if (k === 'balta') { b.add(taper([[0, 0, -.2], [0, .006, .2], [0, 0, .62]], [.02, .017, .019], 10, 8), 'hard', '#8a5a34').add(taper([[0, 0, .3], [0, 0, .46]], [.0215, .0215], 3, 8), 'cloth', '#a8322a');
    const s = new THREE.Shape(); s.moveTo(-.03, -.045); s.lineTo(-.1, -.03); s.lineTo(-.1, .03); s.lineTo(-.03, .045); s.lineTo(.07, .05); s.quadraticCurveTo(.15, .13, .2, .13); s.quadraticCurveTo(.235, 0, .2, -.13); s.quadraticCurveTo(.15, -.12, .07, -.05); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .028, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -.014); g.rotateX(Math.PI / 2); g.rotateZ(-Math.PI / 2); g.translate(0, 0, .57); b.add(g, 'hard', (x, y) => y < -.17 ? '#eef2ec' : '#b8362a'); }
  else { b.add(taper([[0, 0, -.62], [0, 0, .1], [0, 0, .82]], [.016, .017, .014], 8, 8), 'hard', '#6d5a44').add(taper([[0, 0, .78], [0, 0, 1.02], [0, 0, 1.2]], [.014, .02, .001], 6, 6), 'hard', '#dfe6e2'); for (const s of [-1, 1]) b.add(taper([[0, 0, 1.08], [s * .045, 0, .99], [s * .06, 0, .93]], [.014, .01, .001], 4, 5), 'hard', '#c9d2ce'); b.add(new THREE.TorusGeometry(.045, .011, 6, 14), 'cloth', '#c9a75c', [0, -.02, -.4], [0, 0, 0]).add(taper([[0, 0, -.34], [.02, -.03, -.1], [0, 0, .16]], [.011, .011, .011], 8, 5), 'cloth', '#c9a75c'); }
  return b.mesh();
}

/* the later kinds are the people of kind 0 and 7 with something added */
KIND[11] = { name: 'Zırhlı', hp: 9, sp: [2, 2.4], r: .46, sk: ['#7d7f78'], dk: '#3b403f', claw: '#3a3e42', eye: '#ffcf5a', scale: 1.2, lean: .34 };
KIND[12] = { name: 'Çığırtkan', hp: 4, sp: [2.8, 3.2], r: .36, sk: ['#a99aa0', '#9c8f98'], dk: '#54404c', claw: '#6b4a5a', eye: '#ff9ad0', scale: 1.06, lean: .3 };
KIND[13] = { name: 'Şişkin', hp: 5, sp: [1.6, 1.9], r: .52, sk: ['#8f8f5c', '#99945e'], dk: '#4a4a26', claw: '#5a4a22', eye: '#ffd24a', scale: 1.12, lean: .22 };
const RIG = { 11: 7, 12: 0, 13: 0 };
function dressKind(R, kind) {
  const add = (j, b) => { const m = b.mesh(R.mat); j.add(m); return m; }; let b = new Body();
  if (kind === 11) { // road signs, chain and a stove door: somebody dressed him for this
    if (R.shield) { R.shield.visible = false; } const P = [], plate = (j, w, h, col, p, rx = 0, ry = 0, rz = 0) => { const q = new Body(); q.rbox(w, h, .035, .02, 'hard', col, p, [rx, ry, rz]); for (const sx of [-1, 1]) for (const sy of [-1, 1]) q.sph(.012, 'hard', '#d9d2bd', [p[0] + sx * (w / 2 - .035), p[1] + sy * (h / 2 - .035), p[2] + .022]); P.push(add(j, q)); };
    plate(R.torso, .4, .36, '#c9482e', [0, .3, .17], -.08); plate(R.torso, .42, .4, '#6d7a80', [0, .3, -.17], .08); plate(R.torso, .3, .2, '#d9a52c', [0, .06, .15], .1); for (const s of [-1, 1]) { plate(s > 0 ? R.aL : R.aR, .17, .24, '#7d8a8e', [s * .02, -.05, .08], 0, s * .5); plate(s > 0 ? R.lL : R.lR, .16, .28, '#59656a', [0, -.2, .1]); }
    b.add(loft([[.07, .15, .165, 0, 0], [.2, .155, .175, 0, 0], [.32, .13, .15, 0, 0], [.37, .05, .06, 0, 0]], { seg: 18, sub: 2 }), 'hard', '#5f6b70').box(.24, .03, .02, 'hard', '#0f1214', [0, .19, .18]); P.push(add(R.head, b)); R.plates = P;
  } else if (kind === 12) { // the neck has become a bellows
    b.add(sculpt(.13, .11, .12, [[0, 0, 1, .7, .2], [.7, .1, .5, .4, .14], [-.7, -.1, .5, .4, .14]], 16, 12), 'flesh', (x, y, z) => mixHex('#d98aa0', '#7a2a44', Math.abs(Math.sin(y * 60)) * .7), [0, -.02, .05]); R.sac = add(R.head, b); b = new Body(); for (let i = 0; i < 9; i++) { const a = (i - 4) * .33; b.add(taper([[Math.sin(a) * .1, .3, -.04 - Math.cos(a) * .05], [Math.sin(a) * .22, .44, -.1 - Math.cos(a) * .1], [Math.sin(a) * .3, .5 + (i % 2) * .08, -.2]], [.018, .012, .001], 6, 5), 'flesh', '#b0506e'); } add(R.head, b); R.head.scale.setScalar(1.12);
  } else { // full to bursting
    b.add(sculpt(.33, .34, .32, [[0, -.2, 1, .7, .16], [.8, .2, .4, .4, .14], [-.7, -.3, .5, .4, .16], [.2, .6, .7, .3, .1]], 26, 20), 'flesh', (x, y, z) => { const n = blotch(x * 1.4, y * 1.4, z, 1.6); return n > .85 ? mixHex('#e8c33a', '#ffef9a', n - .85) : mixHex('#8f8f5c', '#5a3a26', n); }, [0, .2, .1]); for (let i = 0; i < 9; i++) { const a = i * 1.7, y = .05 + (i % 4) * .1; b.sph(.05 + (i % 3) * .014, 'flesh', '#f0c84a', [Math.sin(a) * .28, y, .1 + Math.cos(a) * .27]); } R.belly = add(R.torso, b);
  }
  return R;
}
/* style: the same move again is worth less every time */
const RANKS = [[0, ''], [16, 'D'], [34, 'C'], [54, 'B'], [74, 'A'], [92, 'S']], RCOL = ['#c9c4b2', '#c9c4b2', '#8fc9b8', '#f2c23c', '#f08a2c', '#e0472c'], MGAIN = { vur: 3, heavy: 9, spin: 9, kick: 8, whirl: .7, shot: 6, dalis: 16, gecis: 11, cek: 11, kacis: 9, itme: 10, ates: 8 };
const rankOf = v => { let i = 0; while (i < RANKS.length - 1 && v >= RANKS[i + 1][0]) i++; return i; };
