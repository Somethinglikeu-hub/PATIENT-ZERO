// PATIENT ZERO demo: rules, controls, camera, interface.
'use strict';
{
const $ = s => document.querySelector(s), hyp = Math.hypot;
/* ---- numbers to tune while we iterate ---- */
const T = {
  dayLen: 420, mutPerSec: .15, hungerPerSec: .17, thirstPerSec: .21, fuelPerSec: .13, fuelPerWood: 12,
  injectCost: 20, injectHeal: 75, walk: 3.7, run: 6, raidLen: 42, barHp: 45
};
const fresh = () => ({ hp: 100, sta: 100, mut: 22, food: 70, water: 65, wood: 0, scrap: 1, herb: 0, berry: 0, bottle: 1, band: 1, med: 0, fuel: 0, dmg: 1, day: 1, time: .04, raid: 0, seen: {}, doors: [100, 100, 100], bars: [0, 0, 0], pistol: 0, mag: 0, ammo: 0, cutter: 0, bridge: 0, b2: 0, got: {}, mem: [], cleared: {}, spread: 0, deniz: null, bomb: 0, blast: 0, card: 0, door0: 0, blood: 0, boss: 0, b3: 0, ana: 0, bio: 0, useBio: 0, sol: null });
let st = fresh(), mode = 'title', W, rural, shelter, city, floor2, district, floor3, ink, hero, cam, t = 0, last = 0, yaw = rad(45), yawT = rad(45), zoom = 1, shake = 0, stop = 0, hurt = 0, near = null, holdT = 0, hidden = false, frozen = null;
const P = { x: 0, z: 0, y: 0, dir: 0, sp: 0, ph: 0, atk: null, charge: 0, roll: 0, rx: 0, rz: 0, inv: 0, combo: 0, busy: null, alive: true };
const muts = [], keys = {}, mouse = { x: 0, y: 0, down: false, t: 0 }, joy = { x: 0, y: 0 };

/* ---- sound: small synth, no files ---- */
let ac = null, hum = null, mute = false;
function audio() { if (ac) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(); hum = ac.createGain(); hum.gain.value = 0; o.type = 'sawtooth'; o.frequency.value = 48; o2.type = 'square'; o2.frequency.value = 96.7; f.type = 'lowpass'; f.frequency.value = 190; o.connect(f); o2.connect(f); f.connect(hum); hum.connect(ac.destination); o.start(); o2.start(); } catch (e) { ac = null; } }
function noise(d, f, v, q = 1, type = 'bandpass') { if (!ac || mute) return; const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2); const s = ac.createBufferSource(), F = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; F.type = type; F.frequency.value = f; F.Q.value = q; g.gain.value = v; s.connect(F); F.connect(g); g.connect(ac.destination); s.start(); }
function tone(f0, f1, d, v, type = 'sine') { if (!ac || mute) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + d); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + d); o.connect(g); g.connect(ac.destination); o.start(); o.stop(n + d); }
const snd = { shot: () => { noise(.35, 700, 1.3, .5, 'lowpass'); noise(.08, 3200, .7, .6); tone(170, 36, .22, .6); }, click: () => noise(.04, 2400, .3, 3), reload: () => { noise(.05, 1800, .3, 3); setTimeout(() => noise(.06, 1300, .35, 3), 420); setTimeout(() => noise(.06, 2200, .4, 3), 950); }, knock: () => { for (let i = 0; i < 3; i++) setTimeout(() => { noise(.08, 240, .5, 2); tone(140, 90, .07, .18); }, i * 210); }, heart: () => { tone(62, 40, .12, .4); setTimeout(() => tone(56, 36, .14, .3), 170); }, whisper: () => { noise(1.3, 2700, .11, 5); tone(520, 440, 1.2, .025); }, far: v => { tone(110 + Math.random() * 60, 52, 1.5, .05 * v, 'sawtooth'); noise(1.2, 420, .05 * v, 3); }, mem: () => { [523, 440, 392, 330].forEach((f, i) => setTimeout(() => tone(f, f * .995, .9, .06), i * 330)); }, swing: () => noise(.16, 1500, .25, .8), hit: k => { const h = k === 'heavy'; noise(h ? .2 : .12, h ? 210 : 340, h ? 1 : .75, .7); tone(h ? 120 : 165, 42, h ? .24 : .13, h ? .5 : .3); if (k !== 'kick') noise(.07, 2600, .22, 2); }, chop: () => { noise(.09, 700, .6, 1.5); tone(200, 90, .08, .2, 'triangle'); }, pick: () => tone(420, 760, .12, .12, 'triangle'), hurt: () => tone(170, 70, .25, .3, 'sawtooth'), growl: () => { tone(95, 48, .55, .16, 'sawtooth'); noise(.4, 260, .12, 2); }, bang: () => { noise(.3, 110, 1, .8, 'lowpass'); tone(85, 38, .3, .5); }, power: () => { tone(40, 130, 1.3, .3, 'sawtooth'); noise(.6, 900, .15); }, inject: () => { noise(.8, 3600, .1, 3); tone(620, 300, .7, .07); }, step: () => noise(.05, W === shelter ? 850 : 380, .07, 1.2) };

/* ---- helpers ---- */
let sayT = 0;
const say = (s, d = 3.4) => { const e = $('#say'); e.textContent = s; e.style.opacity = 1; sayT = d; };
const fade = (txt, mid, d = 700) => { mode = 'fade'; const f = $('#fade'); f.textContent = txt || ''; f.style.opacity = 1; setTimeout(() => { mid(); f.style.opacity = 0; }, d); };
const save = () => { try { localStorage.setItem('pz-demo', JSON.stringify(st)); } catch (e) { } };
const load = () => { try { return JSON.parse(localStorage.getItem('pz-demo')); } catch (e) { return null; } };
const inHouse = () => W === rural && rural.house.inside(P.x, P.z);

function go(w, x, z, dir) {
  if (W) W.scene.remove(hero.root); W = w; W.scene.add(hero.root); P.x = x; P.z = z; P.dir = dir; P.atk = null; P.roll = 0; P.y = w.floor(x, z); near = null;
  for (const m of muts) if (m.w !== w) m.R.root.visible = false; else m.R.root.visible = !m.gone;
}
function spawn(w, x, z, o = {}) { const kind = o.kind || 0, K = KIND[kind], R = makeMutant(muts.length + 1 + (Math.random() * 40 | 0), kind); w.scene.add(R.root); const m = Object.assign({ w, R, kind, x, z, y: 0, dir: Math.random() * 6, hp: K.hp, ph: Math.random() * 6, st: 'idle', cd: 0, stun: 0, wt: 0, hx: x, hz: z, vx: 0, vz: 0, sp: 0, speed: lerp(K.sp[0], K.sp[1], Math.random()) }, o); if (o.dir === undefined && o.st === 'chase') m.dir = Math.atan2(P.x - x, P.z - z); muts.push(m); poseMut(m, 9); return m; }
function clearMuts(w) { for (let i = muts.length - 1; i >= 0; i--) if (muts[i].w === w) { w.scene.remove(muts[i].R.root); if (muts[i].bar) muts[i].bar.forEach(s => w.scene.remove(s)); muts.splice(i, 1); } }
function populate() { clearMuts(rural); const S = rural.spots, n = Math.min(S.length, 3 + st.day); for (let i = 0; i < n; i++) spawn(rural, S[i][0], S[i][1], { kind: st.day > 2 && i === 3 ? 2 : st.day > 1 && i % 3 === 1 ? 1 : 0 }); }
function respawnThings() { for (const o of rural.things) { if (o.done && ['berry', 'herb', 'scrap'].includes(o.type) && Math.random() < .7) { o.done = false; if (o.type === 'berry') o.g.fruit.visible = true; else o.g.visible = true; } } }

/* ---- interactions ---- */
const take = (k, n, s) => { st[k] += n; snd.pick(); say(s, 1.8); };
function askLabel(o) {
  if (o.type === 'door' && o.i === 1 && evening()) return LABEL2.knock();
  if (LABEL2[o.type]) return LABEL2[o.type]();
  if (o.type === 'door') {
    const d = shelter.doors[o.i]; if (o.i === 0 && !st.raid && !d.broken) return 'Dışarı çık'; if (d.broken) return 'Kapıyı onar (2 odun)'; if (d.bar < 3) return `Kapı ${o.i + 1}: kalas çak (1 odun)`; return `Kapı ${o.i + 1} sağlam`;
  }
  if (o.type === 'core') return st.fuel > 96 ? 'Jeneratör dolu' : `Odun at (${st.wood})`;
  if (o.type === 'inject') return st.fuel < T.injectCost ? 'İğne makinesi: elektrik yetersiz' : 'İğneyi yap';
  return o.label;
}
function act(o) {
  if (o.type === 'door' && o.i === 1 && evening()) { keys.KeyE = false; return knock(); }
  if (ACT2[o.type]) return ACT2[o.type](o);
  switch (o.type) {
    case 'tree': o.hp--; snd.chop(); shake = .12; o.tree.sh = .3; if (o.hp <= 0) { o.done = true; o.tree.fall = .001; o.tree.solid.off = true; take('wood', 3, '+3 odun'); } break;
    case 'berry': o.done = true; o.g.fruit.visible = false; take('berry', 2, '+2 böğürtlen'); break;
    case 'herb': o.done = true; o.g.visible = false; take('herb', 1, '+1 şifalı ot'); break;
    case 'scrap': o.done = true; o.g.visible = false; take('scrap', 2, '+2 hurda'); break;
    case 'well': take('bottle', 1, 'Matara doldu'); st.water = Math.min(100, st.water + 35); break;
    case 'cupboard': o.done = true; st.band++; take('berry', 3, 'Dolapta konserve ve bir bandaj var'); break;
    case 'nightbed': o.done = true; take('scrap', 3, 'Yatağın altında bir alet çantası: +3 hurda'); break;
    case 'crate': o.done = true; st.band++; take('wood', 1, '+1 bandaj, +1 odun'); remember('kart'); break;
    case 'enter': fade('', () => { go(shelter, 0, 0, 0); const d = shelter.doors[0]; P.x = d.x * .84; P.z = d.z * .84; P.dir = rad(45); mode = 'play'; if (!st.seen.in) { st.seen.in = 1; say('Karanlık. Jeneratör sönmüş. Çekirdeğin ağzına odun at.', 6); } }); break;
    case 'door': { const d = shelter.doors[o.i];
      if (o.i === 0 && !st.raid && !d.broken) { fade('', () => { go(rural, RURAL.bunker[0], RURAL.bunker[1] + 2.2, 0); mode = 'play'; }); break; }
      if (d.broken) { if (st.wood < 2) return say('Onarmak için 2 odun gerek'); st.wood -= 2; d.broken = false; d.hp = 100; snd.chop(); say('Kapı yerine oturdu'); break; }
      if (d.bar >= 3) break; if (st.wood < 1) return say('Kalas için odun gerek'); st.wood--; d.bar++; d.hp += T.barHp; snd.chop(); shake = .08; break; }
    case 'core': if (st.fuel > 96) break; if (!st.wood) return say('Odunun yok. Dışarıda ağaç kes.'); { const was = st.fuel; st.wood--; st.fuel = Math.min(100, st.fuel + T.fuelPerWood); snd.chop(); if (was <= 0) { snd.power(); shake = .25; say('Çekirdek uyandı. Elektrik var, iğne makinesi çalışıyor.', 4.5); } const a = rad(45); for (let i = 0; i < 6; i++) shelter.puffs.emit(Math.sin(a) * 2.2, .7, Math.cos(a) * 2.2, { vx: Math.random() * 2 - .4, vz: Math.random() * 2 - .4, vy: 2 + Math.random() * 2, g: 7, r: .05, max: .7, col: '#ffb050', glow: '#ff8a20' }); } break;
    case 'inject': if (st.fuel < T.injectCost) return say(`Makine en az %${T.injectCost} yakıt istiyor`); if (st.mut < 12) return say('Şimdilik temizsin'); st.fuel -= T.injectCost; st.mut = Math.max(0, st.mut - T.injectHeal); snd.inject(); st.seen.inj = 1; say('Damarlarındaki sızı geri çekiliyor. Hâlâ insansın.', 3.5); break;
    case 'bed': if (st.raid) return say('Şimdi olmaz!'); if (st.time < .55) return say('Daha erken. Gün batınca uyu.'); if (st.mut > 55) return say('Bu halde uyursan uyanan sen olmazsın. Önce iğne.'); sleep(); break;
    case 'bench': bench(); break;
    case 'note': st.seen.note = 1; panel('Hayatta kalanların notu', '<p>Bunu okuyorsan biz başaramadık.</p><p>Hava herkese bulaştı. Fark yavaş gelir: önce öfke, sonra açlık, sonra adını unutursun. İğne bunu durdurur. Her gün, uyumadan önce.</p><p>İğne elektrik ister. Elektrik ateş ister. Ateş sönerse sen de sönersin.</p><p>Üç kapı var. Geceleri üçünü de yoklarlar.</p>'); break;
  }
}
function panel(h, html, btns = [['Kapat', () => 1]]) { const p = $('#panel'); p.innerHTML = `<h2>${h}</h2>${html}`; btns.forEach(([l, f, dis]) => { const b = document.createElement('button'); b.textContent = l; b.disabled = !!dis; b.onclick = () => { if (f() !== false) { p.style.display = 'none'; mode = 'play'; } }; p.appendChild(b); }); p.style.display = 'block'; mode = 'panel'; p.querySelector('button:not(:disabled)').focus(); }
function bench() {
  const re = f => () => { f(); snd.chop(); bench(); return false; };
  panel('Tezgâh', `<p>Hurda: ${st.scrap}, şifalı ot: ${st.herb}, bandaj: ${st.band}</p>`, [
    ['Bandaj: 2 hurda', re(() => { st.scrap -= 2; st.band++; }), st.scrap < 2],
    ['İlk yardım kiti: 1 bandaj + 1 şifalı ot', re(() => { st.band--; st.herb--; st.med++; }), st.band < 1 || st.herb < 1],
    [st.dmg > 1 ? 'Pala bilendi' : 'Palayı bile: 5 hurda', re(() => { st.scrap -= 5; st.dmg = 1.6; }), st.scrap < 5 || st.dmg > 1], ['Kapat', () => 1]]);
}
const USE = {
  berry: () => { if (st.food > 95) return say('Tokum'); st.berry--; st.food = Math.min(100, st.food + 16); snd.pick(); },
  bottle: () => { if (st.water > 95) return say('Susuz değilim'); st.bottle--; st.water = Math.min(100, st.water + 35); snd.pick(); },
  band: () => { if (st.hp > 95) return say('Yaram yok'); st.band--; st.hp = Math.min(100, st.hp + 30); snd.pick(); },
  med: () => { st.med--; st.hp = Math.min(100, st.hp + 70); st.mut = Math.max(0, st.mut - 12); snd.pick(); }
};
const use = k => { if (mode === 'play' && st[k] > 0) USE[k](); };

/* ---- night ---- */
function sleep() { fade(`Gece ${st.day}`, () => { st.time = .97; st.raid = T.raidLen; mode = 'play'; go(shelter, P.x, P.z, P.dir); const n = Math.min(9, 2 + st.day + (st.spread || 0)); for (let i = 0; i < n; i++) raider(i); if (st.deniz && st.deniz.in) { const dz = st.deniz; dz.mut += 42; if (dz.mut >= 100) { st.deniz = { turned: 1 }; syncDeniz(); spawn(shelter, 3.1, -4.4, { kind: 1, st: 'chase', cd: 1.5 }); say('Deniz artık Deniz değil.', 5); } else { shelter.doors.forEach(d => { if (!d.broken) d.hp += 40; }); say('Deniz: "Kapıları sağlamlaştırdım. Dayan!"', 4.5); } } else say('Bir şey kapıya vuruyor. Kalas çak, dayan!', 4.5); snd.bang(); shake = .4; }, 1500); }
function raider(i) { const d = shelter.doors[(i + st.day) % 3], a = rad(d.deg), off = (i / 3 | 0) * .9; spawn(shelter, Math.sin(a) * (10.35 + off), Math.cos(a) * (10.35 + off), { kind: st.day > 2 && i === 0 ? 2 : st.day > 1 && i === (st.day > 2 ? 1 : 0) ? 1 : 0, st: 'door', door: d, cd: 1 + Math.random() * 2, dir: a + Math.PI, y: .1 }); }
function morning() { fade(`${st.day + 1}. gün`, () => { st.raid = 0; st.day++; { const o = floor3.things.find(o => o.type === 'herbs'); o.done = false; } const dz = st.deniz; if (dz && dz.in) { st.scrap += 3; if (st.pistol) st.ammo += 4; setTimeout(() => say(st.pistol ? 'Deniz sen uyurken çalışmış: +3 hurda, +4 mermi' : 'Deniz sen uyurken çalışmış: +3 hurda', 4), 900); } else if (dz && dz.gave && !dz.paid) { dz.paid = 1; st.band += 2; st.berry += 3; setTimeout(() => say('Kapının önünde bir torba: +2 bandaj, +3 yemek. "Deniz" yazıyor.', 6), 900); } st.time = .03; st.hp = Math.min(100, st.hp + 35); clearMuts(shelter); populate(); respawnThings(); syncDoors(); save(); mode = 'play'; say('Sabah oldu. Kapıları kontrol et, odun topla.', 4); }, 1500); }
const syncDoors = () => { st.doors = shelter.doors.map(d => d.broken ? 0 : d.hp); st.bars = shelter.doors.map(d => d.bar); };
const applyDoors = () => shelter.doors.forEach((d, i) => { d.hp = st.doors[i]; d.bar = st.bars[i]; d.broken = d.hp <= 0; });
function die(why) { if (!P.alive) return; P.alive = false; P.dead = 0; P.grab = null; snd.growl(); setTimeout(() => { if (arena) { panel('Yere serildin', `<p>${arena.n}. dalgaya kadar dayandın, ${arena.kills} yaratık devirdin.</p>`, [['Tekrar dene', () => { startArena(); }], ['Ana menü', () => { location.reload(); return false; }]]); return; } panel(why === 'mut' ? 'Dönüştün' : 'Öldün', why === 'mut' ? '<p>İğneyi geciktirdin. Sığınağın yeni bir sakini var, ama artık adı yok.</p>' : '<p>Patient Zero hâlâ dışarıda.</p>', [['Son sabahtan devam et', () => { begin(load()); }], ['Baştan başla', () => { begin(null); }]]); }, 1500); }

/* ---- fight ---- */
const HIT = { // d: length, at: moment of impact, cost: stamina
  light: { d: .33, at: .115, reach: 2.05, arc: .15, dmg: 1, push: 4.5, cost: 7, stop: .055, shake: .16 },
  back: { d: .37, at: .125, reach: 2.15, arc: .05, dmg: 1.25, push: 6.5, cost: 8, stop: .07, shake: .2 },
  heavy: { d: .6, at: .2, reach: 2.55, arc: .3, dmg: 2.7, push: 10, cost: 20, stop: .13, shake: .38 },
  kick: { d: .42, at: .15, reach: 1.75, arc: .35, dmg: .35, push: 11, cost: 14, stop: .07, shake: .2 }
}, CHARGE = .42, ROLL = .42;
const ACT = { // wind: warning time, go: the dangerous part, rec: opening for the player
  swipe: { wind: .5, go: .16, rec: .55, dmg: 12 }, claw: { wind: .38, go: .13, rec: .36, dmg: 9 }, leap: { wind: .46, go: .4, rec: .7, dmg: 14 },
  grab: { wind: .6, go: .2, rec: .75, dmg: 0 }, spit: { wind: .72, go: .12, rec: .8, dmg: 0 }, throw: { wind: .95, go: .14, rec: .9, dmg: 0 }, slam: { wind: .85, go: .12, rec: 1.0, dmg: 26, R: 2.7 }, rush: { wind: .62, go: .85, rec: .8, dmg: 20 }
};
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new V3(0, 1, 0), 0), tmp = new V3(), tmq = new V3();
const live = m => m.w === W && !(m.dead >= 0) && m.st !== 'door', turn = (a, b, k) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * clamp(k, 0, 1); }, gap = (a, b) => Math.abs(turn(a, b, 1) - a);
let slowmo = 0, focus = 0, kickX = 0, kickZ = 0, trail, wordPool = [], gibs = [], rings = [], arena = null;

/* comic words and warning marks. OVER clears the alpha they cover, so no ink lines are drawn across them */
const OVER = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
const wordTex = {};
function wordTexture(s, bg, fg) { return wordTex[s] || (wordTex[s] = canvasTex(384, 192, (g, w, h) => { g.clearRect(0, 0, w, h); const n = 22, one = s.length < 2; g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU, k = i % 2 ? .66 : 1 - ((i * 7) % 5) * .05; const x = w / 2 + Math.cos(a) * (one ? 88 : w * .48) * k, y = h / 2 + Math.sin(a) * h * .47 * k; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.fillStyle = bg; g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${one ? 118 : Math.min(84, 400 / s.length)}px "Barlow Condensed","Arial Narrow",sans-serif`; g.lineWidth = 7; if (fg !== INK) g.strokeText(s, w / 2, h / 2 + 5); g.fillText(s, w / 2, h / 2 + 5); }, false)); }
function word(s, x, y, z, k = 1, bg = '#f2c23c', fg = '#fff6e0') { let q = wordPool.find(q => q.life <= 0); if (!q) { if (wordPool.length > 9) return; q = { s: new THREE.Sprite(new THREE.SpriteMaterial(Object.assign({ transparent: true, depthTest: false, depthWrite: false, fog: false }, OVER))), life: 0 }; q.s.renderOrder = 9; wordPool.push(q); } q.s.material.map = wordTexture(s, bg, fg); q.s.material.needsUpdate = true; q.s.material.rotation = (Math.random() - .5) * .35; q.life = q.max = s === '!' ? .42 : .5; q.k = k; q.s.position.set(x + (s === '!' ? 0 : (Math.random() - .5) * .5), y, z); q.s.visible = true; W.scene.add(q.s); }
function fx(dt) {
  for (const q of wordPool) if (q.life > 0) { q.life -= dt; const u = 1 - q.life / q.max, p = u < .18 ? u / .18 * 1.15 : 1.15 - Math.min(.15, (u - .18) * .6); q.s.scale.set(1.7 * q.k * p, .85 * q.k * p, 1); q.s.position.y += dt * .5; q.s.material.opacity = clamp(q.life * 7, 0, 1); if (q.life <= 0) q.s.visible = false; }
  for (const g of gibs) { g.life -= dt; if (g.life <= 0) { g.o.parent && g.o.parent.remove(g.o); continue; } if (!g.rest) { g.vy -= 14 * dt; g.o.position.x += g.vx * dt; g.o.position.y += g.vy * dt; g.o.position.z += g.vz * dt; g.o.rotation.x += g.s * dt; g.o.rotation.z += g.s * .6 * dt; const f = W.floor(g.o.position.x, g.o.position.z) + .1; if (g.o.position.y < f) { g.o.position.y = f; if (g.vy < -2) { g.vy *= -.32; g.vx *= .55; g.vz *= .55; g.s *= .5; W.puffs.burst(g.o.position.x, f + .1, g.o.position.z, 3, '#7d1a2c', 1.5); } else g.rest = true; } } }
  gibs = gibs.filter(g => g.life > 0);
  for (const q of rings) { q.t += dt; const u = q.t / q.max; if (u >= 1 || q.m.act !== q.a) { q.o.parent && q.o.parent.remove(q.o); q.dead = true; } else { q.in.scale.setScalar(Math.max(.02, u)); q.o.position.set(q.m.x, W.floor(q.m.x, q.m.z) + .05, q.m.z); } } rings = rings.filter(q => !q.dead);
}
const ringG = new THREE.RingGeometry(.94, 1, 44), discG = new THREE.CircleGeometry(1, 40); ringG.rotateX(-Math.PI / 2); discG.rotateX(-Math.PI / 2);
function warnRing(m, R, max) { const o = new THREE.Group(), a = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: '#c22a1c', transparent: true, opacity: .95, depthWrite: false })), i = new THREE.Mesh(discG, new THREE.MeshBasicMaterial({ color: '#d2402c', transparent: true, opacity: .38, depthWrite: false })); o.add(a, i); o.scale.setScalar(R); W.scene.add(o); rings.push({ o, in: i, m, a: m.act, t: 0, max }); }
function gib(part, vx, vz) { if (!part.visible) return; const o = part.clone(); part.updateWorldMatrix(true, false); part.matrixWorld.decompose(o.position, o.quaternion, o.scale); W.scene.add(o); part.visible = false; gibs.push({ o, vx, vz, vy: 3.5 + Math.random() * 2.5, s: 6 + Math.random() * 8, life: 7 }); }

/* blade trail: the last few positions of the machete */
const TN = 30, SUBS = 4, pv = new V3(), pw = new V3(), t0 = new V3(), m0 = new V3();
const along = (a, b, u, o) => { const la = pw.copy(a).sub(pv).length(), lb = o.copy(b).sub(pv).length(); return o.normalize().multiplyScalar(u).addScaledVector(pw.normalize(), 1 - u).normalize().multiplyScalar(lerp(la, lb, u)).add(pv); };
function makeTrail() { const g = new THREE.BufferGeometry(), a = new Float32Array(TN * 2), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TN * 6), 3)); for (let i = 0; i < TN; i++) { a[i * 2] = 1 - i / (TN - 1); a[i * 2 + 1] = (1 - i / (TN - 1)) * .25; if (i < TN - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } g.setAttribute('a', new THREE.BufferAttribute(a, 1)); g.setIndex(ix); trail = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...OVER, uniforms: { k: { value: 0 }, c: { value: new THREE.Color('#fff4d8') } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute float a; varying float A; void main(){ A=a; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float k; uniform vec3 c; varying float A; void main(){ gl_FragColor=vec4(c,smoothstep(.05,.6,A)*k); }' })); trail.frustumCulled = false; trail.k = 0; }
function stepTrail(dt) { const on = P.atk && P.atk.k !== 'kick' && P.atk.t > P.atk.c.at - .09 && P.atk.t < P.atk.c.at + .12, p = trail.geometry.attributes.position, A = p.array; hero.root.updateMatrixWorld(true); hero.tip.getWorldPosition(tmp); hero.mid.getWorldPosition(tmq); if (on && trail.k <= .02) for (let i = 0; i < TN; i++) A.set([tmp.x, tmp.y, tmp.z, tmq.x, tmq.y, tmq.z], i * 6); if (dt > 0) { pv.set(P.x, P.y + 1.15, P.z); const a = t0.fromArray(A, 0).clone(), b = m0.fromArray(A, 3).clone(); for (let i = 1; i <= SUBS; i++) { A.copyWithin(6, 0, (TN - 1) * 6); const u = along(a, tmp, i / SUBS, t0), v = along(b, tmq, i / SUBS, m0); A.set([u.x, u.y, u.z, v.x, v.y, v.z], 0); } } p.needsUpdate = true; trail.k = on ? .9 : Math.max(0, trail.k - dt * 6); trail.material.uniforms.k.value = trail.k; trail.material.uniforms.c.value.set(P.crit > 0 ? '#ffd257' : P.atk && P.atk.k === 'heavy' ? '#ffe3b0' : '#fff8e8'); trail.visible = trail.k > .01; if (trail.parent !== W.scene) W.scene.add(trail); }

function strike(kind) {
  if (!P.alive || P.roll > 0) return; let k = kind; if (k === 'light' && P.combo % 2) k = 'back'; let c = HIT[k]; if (k === 'heavy' && st.sta < 12) { k = 'light'; c = HIT.light; } if (k === 'kick' && st.sta < 8) return;
  st.sta = Math.max(0, st.sta - c.cost); P.combo = k === 'light' ? 1 : 0; P.comboT = .75; P.atk = { k, c, t: 0, hit: false }; const e = aim(); snd.swing();
  const d = e ? Math.max(0, Math.min(1.3, hyp(e.x - P.x, e.z - P.z) - 1.15)) : .35, f = k === 'heavy' ? 1.15 : 1; P.vx = Math.sin(P.dir) * d * 9 * f; P.vz = Math.cos(P.dir) * d * 9 * f;
}
// face the enemy nearest to where the player points, otherwise the pointer itself
function aim() {
  let want = P.dir; const touch = document.body.classList.contains('t'); if (!touch) { ray.setFromCamera(mouse, cam); plane.constant = -P.y - .8; if (ray.ray.intersectPlane(plane, tmp)) want = Math.atan2(tmp.x - P.x, tmp.z - P.z); }
  let best = null, bs = 1e9; for (const m of muts) if (live(m)) { const d = hyp(m.x - P.x, m.z - P.z) - KIND[m.kind].r, a = gap(want, Math.atan2(m.x - P.x, m.z - P.z)); if (d > 2.9 || (!touch && a > 1.25 && d > .9)) continue; const s = d + a * 1.3 + (m.downT > 0 ? .4 : 0); if (s < bs) { bs = s; best = m; } }
  P.dir = best ? Math.atan2(best.x - P.x, best.z - P.z) : want; return best;
}
function hitMut(m, k, c) {
  const K = KIND[m.kind], core = BIG(m) && ((m.act && m.act.t > m.act.wind + m.act.go) || m.stun > 0), counter = k === 'kick' && m.act && m.act.k !== 'bite' && m.act.t < m.act.wind + m.act.go * .7 && m.act.t > m.act.wind * .35, crit = P.crit > 0, down = m.downT > 0, a = Math.atan2(m.x - P.x, m.z - P.z), red = BIG(m); let dmg = c.dmg * (k === 'kick' || k === 'shot' ? 1 : st.dmg * (1 + .25 * power())) * (crit ? 2 : 1), push = c.push * (red ? .3 : 1), blood = 8;
  if (red && (k === 'light' || k === 'back') && !(m.act && m.act.t > m.act.wind)) dmg *= .6; if (core && k !== 'kick') { dmg *= m.kind === 4 ? 1.7 : 2.2; blood = 18; } if (m.kind === 4) dmg = Math.min(dmg, 5); if (down && !red && k !== 'kick') { dmg = 99; blood = 22; }
  m.hp -= dmg; m.flash = 1; if (m.st === 'lie') { m.hp = Math.min(m.hp, 0); } m.st = 'chase'; m.vx = Math.sin(a) * push; m.vz = Math.cos(a) * push; m.hits = (m.hits || 0) + 1; m.calm = .9; m.barT = 3;
  if (k === 'heavy') { m.act = null; if (red) m.stun = .55; else m.downT = 1.7; } else if (counter) { m.act = null; m.air = 0; slowmo = .28; P.crit = 1.6; st.sta = Math.min(100, st.sta + 20); if (red) { m.stun = 1.6; m.cd = 1; } else m.downT = 1.7; } else if (k === 'kick') { if (!red) { m.act = null; m.stun = .85; m.cd = Math.max(m.cd, .5); } } else if (!red && m.hits < 4 && !(m.act && m.act.t > m.act.wind * .62)) { m.act = null; m.stun = .32; } if (m.hits >= 4) m.hits = -1;
  const y = m.y + 1.15 * K.scale; W.puffs.burst(m.x, y, m.z, blood, red ? '#5a1210' : '#7d1a2c', k === 'heavy' ? 5 : 3); snd.hit(k); stop = c.stop * (crit ? 1.5 : 1); shake = Math.max(shake, c.shake); kickX = Math.sin(a) * c.shake; kickZ = Math.cos(a) * c.shake;
  word(counter ? 'KARŞI!' : core && k !== 'kick' ? 'ÇEKİRDEK!' : crit || c.head ? 'KRİTİK!' : k === 'shot' ? 'BAM!' : down ? 'BİTTİ!' : k === 'heavy' ? 'GÜM!' : k === 'kick' ? 'TAK!' : k === 'back' ? 'KRAK!' : 'ŞRAK!', m.x, y + .75, m.z, crit || k === 'heavy' ? 1.15 : .8, crit ? '#e0472c' : k === 'heavy' || down ? '#f08a2c' : '#f2c23c');
  if (crit) P.crit = 0;
  if (m.kind === 4 && !m.rage && m.hp > 0 && m.hp < K.hp * .5) { m.rage = 1; m.act = null; m.stun = 0; m.speed *= 1.55; m.cd = .9; snd.growl(); setTimeout(snd.growl, 350); shake = .8; slowmo = .35; word('KÜKREDİ!', m.x, 4, m.z, 1.5, '#e0472c'); for (const s of [-1, 1]) { const p = { x: m.x + s * 7, z: m.z + 5 }; pushOut(W, p, .7); spawn(W, p.x, p.z, { kind: 0, st: 'chase', cd: 1.5 }); } }
  if (m.hp <= 0) { m.dead = 0; m.act = null; m.downT = 0; snd.growl(); const f = k === 'heavy' ? 5 : 2.5; if (k === 'heavy' || crit || down || c.head) gib(m.R.head, Math.sin(a) * f + Math.random() - .5, Math.cos(a) * f + Math.random() - .5); else if (Math.random() < .45) gib(m.R.fL, Math.sin(a) * 2.5, Math.cos(a) * 2.5); if (red) { stop = .2; shake = .6; } if (m.kind === 3 && !arena) launch(m, 'acid'); if (m.kind === 4) { slowmo = 1.2; shake = 1; word('DEVRİLDİ!', m.x, 4, m.z, 2, '#f08a2c'); if (!arena) { st.boss = 1; st.scrap += 8; st.ammo += 8; setTimeout(() => say('Bekçi devrildi. Kan örneğini sığınağa götür, Kat -3\'e.', 6), 1600); save(); } } if (m.slot !== undefined) st.cleared[m.slot] = st.day; if (arena) arena.kills++; else if (Math.random() < .35 || red) { st.scrap += red ? 3 : 1; say(red ? '+3 hurda' : '+1 hurda', 1.4); } }
  else if (m.hp < K.hp * .45 && m.R.fL.visible && !red && k !== 'kick') { gib(m.R.fL, Math.sin(a + 1) * 2.5, Math.cos(a + 1) * 2.5); }
}
function hitMe(d, m, push = 6) {
  if (!P.alive) return false; if (P.roll > 0) { if (ROLL - P.roll < .3 && !P.close) { P.close = true; slowmo = .5; P.crit = 2; st.sta = Math.min(100, st.sta + 25); word('KIL PAYI!', P.x, P.y + 2.3, P.z, 1.05, '#7fd6d0', '#fff6e0'); tone(300, 900, .25, .12, 'triangle'); } return false; }
  if (P.inv > 0) return false; st.hp -= d; if (!arena) st.mut += 3; hurt = 1; shake = .42; stop = .07; P.inv = .55; P.hurt = .3; if (!(P.atk && P.atk.k === 'heavy' && P.atk.t > .1)) P.atk = null; P.charge = 0; mouse.down = false; const a = m ? Math.atan2(P.x - m.x, P.z - m.z) : 0; P.vx = Math.sin(a) * push; P.vz = Math.cos(a) * push; snd.hurt(); W.puffs.burst(P.x, P.y + 1.2, P.z, 7, '#a8202c'); if (st.hp <= 0) die('hp'); return true;
}

/* ---- animation: set targets, then every joint eases to them ---- */
function poseHero(dt) {
  const R = hero, m = clamp(P.sp / T.run, 0, 1), s = Math.sin(P.ph), c = Math.cos(P.ph), k = Math.min(1, m * 1.35), id = Math.sin(t * 1.9), set = (j, x, y = 0, z = 0) => j.rotation.set(x, y, z); let rate = 17, crouch = 0;
  const guard = P.alive && mode === 'play' && muts.some(q => live(q) && q.st !== 'lie' && hyp(q.x - P.x, q.z - P.z) < 6.5) ? 1 : 0; P.gd = lerp(P.gd || 0, guard, 1 - Math.exp(-6 * dt)); const g = P.gd * (1 - m * .7);
  R.root.position.set(P.x, P.y, P.z); R.root.rotation.set(0, P.dir, 0); R.spin.rotation.set(0, 0, 0);
  set(R.hips, 0, s * .14 * k - g * .35); set(R.torso, .03 + m * .26 + g * .12 + id * .012, -s * .24 * k - g * .15 + g * .12, s * .03 * k); set(R.head, -m * .16 - g * .08 - id * .01, s * .1 * k + g * .38, 0);
  set(R.lL, -s * .82 * k - g * .32, 0, .05 + g * .1); set(R.lR, s * .82 * k + g * .22, 0, -.05 - g * .1); set(R.sL, Math.max(0, c) * k * 1.35 + .06 + g * .42); set(R.sR, Math.max(0, -c) * k * 1.35 + .06 + g * .4);
  set(R.aL, s * k * .85 - g * .75, 0, .14 + g * .1); set(R.aR, -s * k * .6 - .08 - g * .55, 0, -.16 - g * .22); set(R.fL, -.22 - m * .95 - g * .95, 0, 0); set(R.fR, -.32 - m * .7 - g * .8, 0, 0); set(R.weapon, .55 - g * .45); crouch = g * .055 + Math.abs(s) * .03 * k;
  if (P.busy) { const q = Math.sin(t * 13); set(R.torso, .45); set(R.aR, -1.35 + q * .6, 0, .1); set(R.aL, -1.05 - q * .2, 0, -.1); set(R.lL, -.5); set(R.sL, .7); set(R.lR, .25); set(R.sR, .3); crouch = .08; }
  if (P.charge > .1 && !P.atk) { const q = Math.min(1, P.charge / CHARGE), j = q >= 1 ? Math.sin(t * 60) * .02 : 0; set(R.hips, 0, -.35); set(R.torso, -.16, -.5 + j, 0); set(R.head, .1, .75); set(R.aR, -2.75 * q - .3, 0, -.35 + j); set(R.fR, -.95); set(R.aL, -2.3 * q - .3, 0, -.35); set(R.fL, -1.1); set(R.weapon, .7); set(R.lL, -.5 + s * .3 * k); set(R.sL, .55); set(R.lR, .35 - s * .3 * k); set(R.sR, .5); crouch = .1; }
  if (P.atk) {
    const a = P.atk, go = a.t > a.c.at - .075, late = a.t > a.d * .72; rate = go ? 34 : 26; crouch = .09;
    set(R.lL, go ? -.75 : -.3); set(R.sL, go ? .75 : .5); set(R.lR, go ? .6 : .1); set(R.sR, go ? .22 : .4); set(R.weapon, .95); set(R.aL, go ? .5 : -.7, 0, .45); set(R.fL, -.9);
    if (a.k === 'light') { set(R.hips, 0, go ? .35 : -.4); set(R.torso, .2, go ? .95 : -.95); set(R.head, 0, go ? -.9 : .9); go ? set(R.aR, -1.5, 0, .55) : set(R.aR, -.9, 0, -1.55); set(R.fR, go ? -.2 : -.5); }
    if (a.k === 'back') { set(R.hips, 0, go ? -.4 : .3); set(R.torso, .16, go ? -.85 : 1.0); set(R.head, 0, go ? .9 : -.8); go ? set(R.aR, -1.35, 0, -1.35) : set(R.aR, -1.75, 0, .75); set(R.fR, go ? -.1 : -1.1); }
    if (a.k === 'heavy') { set(R.hips, go ? .1 : 0, go ? .1 : -.3); set(R.torso, go ? .85 : -.3, go ? .15 : -.35); set(R.head, go ? -.5 : .2); set(R.aR, go ? -.75 : -3, 0, go ? .15 : -.2); set(R.aL, go ? -.8 : -2.8, 0, go ? -.25 : .1); set(R.fR, go ? -.1 : -.8); set(R.fL, go ? -.25 : -.9); set(R.weapon, 1.15); crouch = go ? .22 : -.03; set(R.sL, go ? 1.1 : .3); set(R.lL, go ? -1.0 : -.3); }
    if (a.k === 'kick') { set(R.hips, go ? -.3 : 0, 0); set(R.torso, go ? -.35 : .1); set(R.head, .25); set(R.lR, go ? -1.6 : -1.5); set(R.sR, go ? .08 : 1.9); set(R.lL, .12); set(R.sL, .3); set(R.aR, .3, 0, -.9); set(R.aL, .2, 0, .9); crouch = .02; }
    if (late) rate = 13;
  }
  R.gun.visible = !!P.aim; R.blade.visible = !P.aim; if (P.aim && P.roll <= 0) { const rc = (P.shotT || 0) > .2 ? .35 : 0, rl = P.rel > 0 ? Math.sin(P.rel * 9) * .25 + .5 : 0; set(R.hips, 0, -.25); set(R.torso, .06, .2 * (1 - rl)); set(R.head, 0, .05); set(R.aR, -1.5 - rc + rl * .5, 0, .22); set(R.fR, -.06 - rc * .4 - rl); set(R.aL, -1.4 - rc + rl * .5, 0, -.5); set(R.fL, -.35 - rl); rate = 24; }
  if (P.grab) { const q = Math.sin(t * 15) * .12; set(R.hips, -.1, 0); set(R.torso, -.3 + q * .5, q); set(R.head, -.25, q * 2); set(R.aL, -1.7 + q, 0, .15); set(R.aR, -1.65 - q, 0, -.15); set(R.fL, -.8); set(R.fR, -.8); set(R.lL, -.35, 0, .15); set(R.sL, .5); set(R.lR, .4, 0, -.15); set(R.sR, .3); rate = 22; }
  if (P.hurt > 0) { P.hurt -= dt; set(R.torso, -.42, .3); set(R.head, -.3, -.2); set(R.aL, -.3, 0, .8); set(R.aR, .2, 0, -.8); rate = 30; }
  if (P.roll > 0) { const q = 1 - P.roll / ROLL; R.spin.rotation.x = q * TAU; rate = 30; crouch = .16; set(R.torso, 1.0); set(R.head, .5); set(R.lL, -1.8); set(R.lR, -1.65); set(R.sL, 2); set(R.sR, 2); set(R.aL, -1.2, 0, -.3); set(R.aR, -1.1, 0, .3); set(R.fL, -1.4); set(R.fR, -1.2); R.root.position.y -= Math.sin(q * Math.PI) * .2; }
  if (!P.alive) { P.dead = Math.min(1, P.dead + dt * 1.8); const q = P.dead * P.dead; R.spin.rotation.x = -1.5 * q; R.root.position.y = P.y - .44 * q; set(R.aL, -.4, 0, 1.2); set(R.aR, -.3, 0, -1.3); set(R.head, -.2, .5); set(R.lL, -.2, 0, .2); set(R.sL, .4); }
  P.cr = lerp(P.cr || 0, crouch, 1 - Math.exp(-rate * dt)); R.hips.position.y = .36 - P.cr; settle(R, dt, rate);
}
function poseMut(m, dt) {
  const R = m.R, K = KIND[m.kind], L = K.lean, s = Math.sin(m.ph), c = Math.cos(m.ph), k = clamp(m.sp / (m.kind === 1 ? 3.6 : 2.4), 0, 1), blue = m.kind === 1, red = BIG(m), set = (j, x, y = 0, z = 0) => j.rotation.set(x, y, z), w = Math.sin(t * 1.5 + m.hx); let rate = 12, hip = -.05, lean = L + w * .05, jaw = .42 + Math.sin(t * 2.6 + m.hx) * .14;
  R.root.position.set(m.x, m.y + (m.air || 0), m.z); R.root.rotation.set(0, m.dir, Math.sin(t * 2 + m.ph) * .02);
  set(R.hips, 0, s * .12 * k, 0); set(R.head, -L + (blue ? -.16 : .02) + w * .04, Math.sin(t * .9 + m.hz) * .3 * (1 - k), Math.sin(t * 1.3 + m.hx) * .16);
  if (blue) { hip = -.2 - Math.abs(s) * .05 * k; set(R.lL, -.95 - s * .75 * k, 0, .16); set(R.lR, -.95 + s * .75 * k, 0, -.16); set(R.sL, 1.35 + Math.max(0, c) * .5 * k); set(R.sR, 1.35 + Math.max(0, -c) * .5 * k); lean = L + .12 + s * .06 * k; set(R.aL, -1.4 + s * .75 * k, 0, .42); set(R.aR, -1.4 - s * .75 * k, 0, -.42); set(R.fL, -.35); set(R.fR, -.35); }
  else { const a = red ? .55 : .7; set(R.lL, -s * a * k - .28, 0, red ? .12 : .04); set(R.lR, s * a * k - .28, 0, red ? -.12 : -.04); set(R.sL, Math.max(0, c) * k * .95 + .42); set(R.sR, Math.max(0, -c) * k * .95 + .42); hip = -.045 + Math.abs(c) * .03 * k; set(R.aL, -L - .05 + s * .42 * k + w * .06, 0, red ? .32 : .14); set(R.aR, -L - .05 - s * .42 * k - w * .05, 0, red ? -.3 : -.14); set(R.fL, -.25 - w * .08); set(R.fR, -.25 + w * .08); }
  let ty = s * .16 * k, tz = s * .07 * k; const A = m.act, wind = A && A.t < A.wind, go = A && !wind && A.t < A.wind + A.go, sd = m.side || 1;
  if (A) {
    rate = go ? 32 : wind ? 11 : 9; jaw = wind ? 1.0 : go ? .85 : .5; const H = sd > 0 ? R.aR : R.aL, O = sd > 0 ? R.aL : R.aR, hf = sd > 0 ? R.fR : R.fL;
    if (A.k === 'swipe' || A.k === 'claw') { if (wind) { ty = -.75 * sd; lean = L - .35; H.rotation.set(-1.9, 0, -1.15 * sd); hf.rotation.set(-1.0, 0, 0); O.rotation.set(-L - .5, 0, .3 * sd); } else if (go) { ty = .85 * sd; lean = L + .3; H.rotation.set(-1.75, 0, .75 * sd); hf.rotation.set(-.15, 0, 0); } }
    if (A.k === 'grab') { if (wind) { lean = L - .2; set(R.aL, -1.2, 0, .9); set(R.aR, -1.2, 0, -.9); set(R.fL, -.5); set(R.fR, -.5); } else { lean = L + .25; set(R.aL, -1.9, 0, -.15); set(R.aR, -1.9, 0, .15); set(R.fL, -.2); set(R.fR, -.2); } }
    if (A.k === 'bite') { rate = 20; lean = .3 + Math.sin(t * 16) * .1; jaw = .5 + Math.sin(t * 18) * .4; set(R.aL, -1.5, 0, -.25); set(R.aR, -1.5, 0, .25); set(R.fL, -.5); set(R.fR, -.5); }
    if (A.k === 'leap') { if (wind) { hip = -.38; lean = L + .35; set(R.lL, -1.7, 0, .3); set(R.lR, -1.7, 0, -.3); set(R.sL, 2.25); set(R.sR, 2.25); set(R.aL, .1, 0, .5); set(R.aR, .1, 0, -.5); } else if (go) { hip = 0; lean = .75; set(R.lL, .7, 0, .1); set(R.lR, .45, 0, -.1); set(R.sL, .5); set(R.sR, .7); set(R.aL, -2.5, 0, -.1); set(R.aR, -2.5, 0, .1); set(R.fL, -.1); set(R.fR, -.1); } else hip = -.3; }
    if (A.k === 'spit') { if (wind) { lean = L - .55; jaw = 1.25; set(R.aL, -.2, 0, .7); set(R.aR, -.2, 0, -.7); } else if (go) { lean = L + .5; jaw = 1.3; } }
    if (A.k === 'throw') { if (wind) { lean = L - .7; ty = -.5; set(R.aR, -3, 0, -.1); set(R.aL, -2.6, 0, .1); set(R.fR, -.6); } else if (go) { lean = L + .5; ty = .5; set(R.aR, -1.2, 0, .3); set(R.aL, -1.1, 0, -.2); } }
    if (A.k === 'slam') { if (wind) { lean = L - .8; set(R.aL, -2.9, 0, .1); set(R.aR, -3, 0, -.1); set(R.fL, -.4); set(R.fR, -.4); hip = .03; } else { lean = L + .75; set(R.aL, -1.75, 0, 0); set(R.aR, -1.75, 0, 0); set(R.fL, -.05); set(R.fR, -.05); hip = -.24; set(R.lL, -.95); set(R.sL, 1.3); } if (go) rate = 40; }
    if (A.k === 'rush') { if (wind) { lean = L + .45; hip = -.12; R.root.position.x += Math.sin(t * 55) * .02; set(R.aR, .6, 0, -.4); } else if (go) { lean = L + .5; set(R.aL, -1.2, 0, .5); set(R.aR, -2.1, 0, .35); set(R.fR, -.9); } }
    R.head.rotation.x = -lean + (blue ? -.1 : .05);
  }
  if (m.stun > 0) { lean = L - .55; R.head.rotation.x = -.9; R.head.rotation.z = .35 * sd; set(R.aL, -.2, 0, .85); set(R.aR, .1, 0, -.75); jaw = .9; rate = 26; }
  if (m.downT > 0) { const q = m.downT < .4 ? m.downT / .4 : Math.min(1, (1.7 - m.downT) * 6); R.root.rotation.x = -1.42 * q; R.root.position.y = m.y + .2 * q * R.scale; lean = .1; const tw = m.st === 'lie' ? .02 : .2; R.head.rotation.x = .1; set(R.aL, -.6 + Math.sin(t * 9) * tw, 0, 1.0); set(R.aR, -.4 - Math.sin(t * 8) * tw, 0, -1.1); }
  if (m.dead >= 0) { m.dead += dt; const q = 1 - Math.pow(1 - clamp(m.dead * 2.2, 0, 1), 2); R.root.rotation.x = -1.45 * q; R.root.position.y = m.y + .17 * q * R.scale - clamp((m.dead - 6) * .3, 0, 1); lean = .15; set(R.aL, -.3, 0, 1.25); set(R.aR, .1, 0, -.9); set(R.lL, -.5, 0, .2); set(R.sL, .8); set(R.lR, .1, 0, -.15); set(R.sR, .2); R.head.rotation.set(0, .5, 0); if (m.dead > 9.5) { m.gone = true; R.root.visible = false; } }
  set(R.torso, lean, ty, tz); R.jaw.rotation.set(jaw, 0, 0); m.hp0 = lerp(m.hp0 === undefined ? hip : m.hp0, hip, 1 - Math.exp(-rate * dt)); R.hips.position.y = R.hipY + m.hp0; settle(R, dt, rate);
  for (const q of R.rags) { const tp = q.g.parent === R.torso; q.g.rotation.order = 'YXZ'; q.g.rotation.set((tp ? -R.torso.rotation.x : 0) - k * .3 + Math.sin(t * 3 + q.ph) * .07, q.ry, Math.sin(t * 2.3 + q.ph) * .06); }
  const e = wind ? 1.35 + Math.sin(t * 40) * .25 : 1; for (const q of R.eyes) { q.scale.setScalar(m.dead > .3 ? .01 : e); q.material.color.set(wind ? '#ff5a30' : K.eye); }
  if (R.core) { const o = m.dead >= 0 ? 0 : (A && !wind && !go) || m.stun > 0 ? 1 : .35, b = o * (1 + Math.sin(t * (o > .9 ? 16 : 4)) * .18); R.core.scale.setScalar(.45 + b * .85); const cc = K.core || ['#ffe08a', '#c2571f']; if (m.kind === 3) R.core.scale.setScalar(m.dead >= 0 ? .4 : .85 + (wind ? .3 : 0) + Math.sin(t * 3) * .06); R.core.material.color.set(o > .9 || (m.kind === 3 && wind) ? cc[0] : m.dead >= 0 ? '#2a1210' : cc[1]); R.coreH.material.opacity = b * .8; }
  hpBar(m, dt);
  m.flash = Math.max(0, (m.flash || 0) - dt * 8); R.mat.emissive.setScalar(m.flash * .75);
}

/* small health bar, only while a fight is on */
function hpBar(m, dt) { m.barT = Math.max(0, (m.barT || 0) - dt); const on = m.barT > 0 && !(m.dead >= 0); if (!on) { if (m.bar) m.bar.forEach(s => s.visible = false); return; } if (!m.bar) { m.bar = [['#17140f', 1.0, .15], ['#e0472c', .94, .085]].map(([c, w, h], i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial(Object.assign({ color: new THREE.Color(c).convertSRGBToLinear(), transparent: true, depthTest: false, depthWrite: false, fog: false }, OVER))); s.scale.set(w, h, 1); s.renderOrder = 7 + i; m.w.scene.add(s); return s; }); } const K = KIND[m.kind], y = m.y + 2.15 * K.scale + (m.air || 0), f = clamp(m.hp / K.hp, 0, 1), c = Math.cos(yaw), s = Math.sin(yaw), L = BIG(m) ? 1.5 : 1; m.bar[0].visible = m.bar[1].visible = true; m.bar[0].scale.x = L; m.bar[1].scale.x = Math.max(.01, (L - .06) * f); const off = -(L - .06) * (1 - f) / 2; m.bar[0].position.set(m.x, y, m.z); m.bar[1].position.set(m.x + c * off, y, m.z - s * off); }

/* ---- mutant brain ---- */
function begAct(m, k) { const a = ACT[k]; m.act = { k, t: 0, wind: a.wind * (.92 + Math.random() * .2) * (m.rage ? .8 : 1) * (BIG(m) && k === 'swipe' ? 1.15 : 1), go: a.go, rec: a.rec }; m.side = Math.random() < .5 ? 1 : -1; if (!m.R.fL.visible) m.side = 1; word('!', m.x, m.y + 2.35 * KIND[m.kind].scale, m.z, .62, k === 'slam' || k === 'rush' || k === 'grab' ? '#e0472c' : '#f2c23c'); if (k === 'slam') warnRing(m, ACT.slam.R * (m.kind === 4 ? 1.5 : 1), m.act.wind); if (m.kind) snd.growl(); }
function runAct(m, dt, d, dx, dz) {
  if (m.act.k === 'bite') { m.act.t += dt; if (!P.grab || P.grab.m !== m) m.act = null; return; }
  const A = m.act, a = ACT[A.k], K = KIND[m.kind], p = A.t; A.t += dt; const w = A.wind, end = w + A.go, fx0 = Math.sin(m.dir), fz = Math.cos(m.dir), face = (fx0 * dx + fz * dz) / (d || 1);
  if (A.t < w * .8) m.dir = turn(m.dir, Math.atan2(dx, dz), dt * (BIG(m) ? 4 : 9));
  if (p < w && A.t >= w) { // the dangerous part starts
    if (A.k === 'swipe' || A.k === 'claw' || A.k === 'grab') { m.vx = fx0 * (A.k === 'grab' ? 8 : 6); m.vz = fz * (A.k === 'grab' ? 8 : 6); snd.swing(); }
    if (A.k === 'leap') { const l = Math.min(6.5, d); A.x0 = m.x; A.z0 = m.z; A.x1 = m.x + dx / (d || 1) * l; A.z1 = m.z + dz / (d || 1) * l; snd.swing(); }
    if (A.k === 'slam') { shake = Math.max(shake, .5); snd.bang(); word('GÜÜM!', m.x, m.y + 1.6, m.z, 1.3, '#e0472c'); for (let i = 0; i < 12; i++) { const q = i / 12 * TAU; W.puffs.emit(m.x + Math.sin(q) * 1.6, m.y + .15, m.z + Math.cos(q) * 1.6, { vx: Math.sin(q) * 3, vz: Math.cos(q) * 3, vy: 1.2, g: 3, r: .16, grow: .25, max: .6, col: '#8d8069' }); } if (d < a.R * (m.kind === 4 ? 1.5 : 1)) hitMe(a.dmg, m, 11); }
    if (A.k === 'spit') { snd.whisper(); launch(m, 'acid'); } if (A.k === 'throw') { snd.swing(); launch(m, 'rock'); }
  }
  if (A.t >= w && A.t < end) {
    if ((A.k === 'swipe' || A.k === 'claw') && !A.hit && A.t > w + A.go * .35 && d < 1.45 + K.r && face > .2) { A.hit = true; hitMe(a.dmg * (m.kind === 4 ? 1.6 : m.kind === 2 ? 1.25 : 1), m, BIG(m) ? 10 : 6); }
    if (A.k === 'grab' && !A.hit && d < 1.3 + K.r && face > .3) { A.hit = true; if (P.roll > 0) hitMe(0, m); else if (P.inv <= 0 && !P.grab && P.alive) { P.grab = { m, t: 0, n: 0, need: 9 }; m.act = { k: 'bite', t: 0, wind: 0, go: 9, rec: 0 }; m.x = P.x + Math.sin(m.dir + Math.PI) * .62; m.z = P.z + Math.cos(m.dir + Math.PI) * .62; snd.growl(); shake = .3; hurt = .7; return; } }
    if (A.k === 'leap') { const u = (A.t - w) / A.go; m.x = lerp(A.x0, A.x1, u); m.z = lerp(A.z0, A.z1, u); m.air = Math.sin(u * Math.PI) * 1.05; if (!A.hit && u > .72 && d < 1.3) { A.hit = true; hitMe(a.dmg, m, 9); } }
    if (A.k === 'rush') { const ox = m.x, oz = m.z; m.x += fx0 * 8.5 * dt; m.z += fz * 8.5 * dt; m.ph += dt * 16; pushOut(m.w, m, K.r); if (!A.hit && d < 1.25) { A.hit = true; hitMe(a.dmg, m, 13); } if (dt > 0 && hyp(m.x - ox, m.z - oz) < 8.5 * dt * .4) { m.act = null; m.stun = 1.7; m.cd = 1; shake = .55; snd.bang(); word('GÜM!', m.x, m.y + 2.6, m.z, 1.2, '#e0472c'); return; } }
  } else if (A.t >= end) m.air = 0;
  if (A.t >= end + A.rec) { m.act = null; m.cd = m.kind === 4 ? (m.rage ? .25 : .7) + Math.random() * .5 : m.kind === 1 ? .9 + Math.random() * .8 : 1 + Math.random() * .9; }
}
function stepMut(m, dt) {
  if (m.gone) return; m.sp = 0; const K = KIND[m.kind];
  if (m.dead >= 0) { m.air = Math.max(0, (m.air || 0) - dt * 4); m.x += m.vx * dt; m.z += m.vz * dt; m.vx *= Math.exp(-6 * dt); m.vz *= Math.exp(-6 * dt); return poseMut(m, dt); }
  m.stun = Math.max(0, m.stun - dt); m.cd -= dt; m.calm = Math.max(0, (m.calm || 0) - dt); if (!m.calm) m.hits = 0; const dx = P.x - m.x, dz = P.z - m.z, d = hyp(dx, dz); let tx = 0, tz = 0, sp = 0, look = null;
  if (m.st === 'lie') { m.downT = 1; if (d < 2.5 || m.wake) { m.st = 'chase'; m.downT = .5; m.cd = .35; m.hits = 0; snd.growl(); word('!', m.x, 1.6, m.z, .7, '#e0472c'); shake = Math.max(shake, .15); } return poseMut(m, dt); }
  if (m.st === 'door') {
    if (m.act) { m.act.t += dt; if (!m.act.hit && m.act.t > m.act.wind) { m.act.hit = true; const D = m.door; if (!D.broken) { D.hp -= BIG(m) ? 15 : 7; D.hit = .35; snd.bang(); shake = Math.max(shake, .14); if (D.hp <= 0) { D.broken = true; D.bar = 0; shake = .6; say(`Kapı ${D.i + 1} kırıldı!`, 2.5); word('ÇATIRT!', D.x * .9, 2.2, D.z * .9, 1.5, '#e0472c'); for (let i = 0; i < 9; i++) W.puffs.emit(D.x, 1, D.z, { vx: Math.random() * 4 - 2, vz: Math.random() * 4 - 2, vy: 2 + Math.random() * 3, g: 11, r: .08, max: 2.5, col: '#9a7a52', stick: true }); } } } if (m.act.t > m.act.wind + .5) { m.act = null; m.cd = .7 + Math.random() * .9; } } else if (m.cd <= 0) { m.act = { k: 'swipe', t: 0, wind: .5, go: .16, rec: .3 }; m.side = Math.random() < .5 ? 1 : -1; }
    if (m.door.broken) { m.act = null; const a = rad(m.door.deg), rr = hyp(m.x, m.z) - dt * 2.4; m.x = Math.sin(a) * rr; m.z = Math.cos(a) * rr; m.sp = 2.4; m.ph += dt * 6; if (rr < 7.8) { m.st = 'chase'; m.y = 0; m.cd = .6; } } return poseMut(m, dt);
  }
  if (m.downT > 0) { m.downT -= dt; if (m.downT <= 0) m.cd = .5; }
  else if (m.act) runAct(m, dt, d, dx, dz);
  else if (m.stun <= 0 && P.alive) {
    const see = W === shelter || arena ? 99 : (W.night > .5 ? 13 : 8.5) * (inHouse() ? .5 : 1); if (m.st !== 'chase' && d < see) { m.st = 'chase'; snd.growl(); m.cd = Math.max(m.cd, .4); } if (m.st === 'chase' && d > see * 1.9) m.st = 'idle';
    if (m.st === 'chase') {
      let n = 0; for (const o of muts) if (o !== m && live(o) && o.act) n++; look = Math.atan2(dx, dz); const free = m.cd <= 0 && n < 2, ux = dx / (d || 1), uz = dz / (d || 1), sg = m.hx > 0 ? 1 : -1;
      if (P.grab) { tx = 0; } else if (free && m.kind === 0 && d < 1.95) begAct(m, m.R.fL.visible && Math.random() < .4 ? 'grab' : 'swipe'); else if (free && m.kind === 1 && d < 1.7) begAct(m, 'claw'); else if (free && m.kind === 1 && d > 2.8 && d < 6.2) begAct(m, 'leap'); else if (free && BIG(m) && d < K.r + 1.9) begAct(m, Math.random() < (m.kind === 4 ? .5 : .28) ? 'swipe' : 'slam'); else if (free && m.kind === 4 && d > 4.5 && d < 14 && Math.random() < .55) begAct(m, 'throw'); else if (free && BIG(m) && d > 4 && d < 10) begAct(m, 'rush'); else if (free && m.kind === 3 && d < 1.9) begAct(m, 'swipe'); else if (free && m.kind === 3 && d < 10) begAct(m, 'spit');
      else { const ring = m.kind === 3 ? 6 : m.kind === 1 ? 4.2 : m.cd > 0 || n >= 2 ? 2.35 : 1.25; const pull = clamp((d - ring) * 1.2, -1, 1), side = m.kind === 1 || (n >= 2 && d < 3.5) ? sg * (1 - Math.abs(pull)) * .85 : 0; tx = ux * pull + uz * side; tz = uz * pull - ux * side; const l = hyp(tx, tz); if (l > .12) { sp = m.speed * Math.min(1, l) * (1 + (W.night || 0) * .15); tx /= l; tz /= l; } }
    } else { m.wt -= dt; if (m.wt < 0) { m.wt = 2 + Math.random() * 4; m.wa = Math.random() < .4 ? null : Math.atan2(m.hx - m.x + (Math.random() - .5) * 9, m.hz - m.z + (Math.random() - .5) * 9); } if (m.wa != null) { tx = Math.sin(m.wa); tz = Math.cos(m.wa); sp = .8; look = m.wa; } }
  }
  for (const o of muts) if (o !== m && live(o)) { const ax = m.x - o.x, az = m.z - o.z, l = hyp(ax, az), q = K.r + KIND[o.kind].r + .22; if (l < q && l > .01) { m.x += ax / l * (q - l) * .5; m.z += az / l * (q - l) * .5; } }
  if (d < K.r + .34 && d > .01 && !(m.act && m.act.k === 'bite') && !(m.air > .2) && !(m.downT > 0)) { m.x -= dx / d * (K.r + .34 - d); m.z -= dz / d * (K.r + .34 - d); }
  const ox = m.x, oz = m.z; m.x += (tx * sp + m.vx) * dt; m.z += (tz * sp + m.vz) * dt; m.vx *= Math.exp(-7 * dt); m.vz *= Math.exp(-7 * dt); pushOut(m.w, m, K.r);
  if (sp > 0 && dt > 0) { const mv = hyp(m.x - ox, m.z - oz) / dt; if (mv < sp * .35) { const q = m.hx > 0 ? 1 : -1; m.x += tz * sp * dt * q; m.z -= tx * sp * dt * q; pushOut(m.w, m, K.r); } m.sp = sp; m.ph += dt * sp * (m.kind === 1 ? 2.6 : 2.5) / K.scale; }
  if (look != null) m.dir = turn(m.dir, look, dt * (BIG(m) ? 4 : 8)); m.y = lerp(m.y, m.w.floor(m.x, m.z), 1 - Math.exp(-12 * dt)); poseMut(m, dt);
}

/* ---- player step ---- */
function stepPlayer(dt) {
  let ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x, iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + joy.y; const l = hyp(ix, iz); if (l > 1) { ix /= l; iz /= l; }
  const c = Math.cos(yaw), s = Math.sin(yaw), mx = ix * c + iz * s, mz = -ix * s + iz * c, mv = Math.min(1, l), run = (keys.ShiftLeft || keys.ShiftRight || (l > .97 && joy.on)) && st.sta > 2 && mv > .1; P.mx = mv > .1 ? mx : 0; P.mz = mv > .1 ? mz : 0;
  P.inv = Math.max(0, P.inv - dt); P.crit = Math.max(0, (P.crit || 0) - dt); if (P.comboT > 0 && (P.comboT -= dt) <= 0) P.combo = 0; let sp = 0;
  if (P.grab) { const g = P.grab, m = g.m; g.t += dt; P.atk = null; P.charge = 0; P.aim = false; P.sp = 0; near = null; P.dir = turn(P.dir, Math.atan2(m.x - P.x, m.z - P.z), dt * 14); st.hp -= 8.5 * dt; if (!arena) st.mut += 1.6 * dt; shake = Math.max(shake, .07); if (g.n >= g.need || g.t > 3.4 || m.dead >= 0) freeGrab(g.n >= g.need); return; }
  if (P.roll > 0) { P.roll -= dt; const v = 9.5 * (.45 + .75 * Math.max(0, P.roll) / ROLL); P.x += P.rx * v * dt; P.z += P.rz * v * dt; if (P.roll <= 0 && P.queue) { P.queue = false; strike('light'); } }
  else {
    if (mouse.down && !P.atk) { P.charge += dt; if (P.charge > .12) aim(); }
    if (P.atk) { const a = P.atk; a.t += dt; if (!a.hit && a.t > a.c.at) { a.hit = true; let any = false; for (const m of muts) if (live(m)) { const dx = m.x - P.x, dz = m.z - P.z, d = hyp(dx, dz), K = KIND[m.kind]; if (d < a.c.reach + K.r - .3 && !(m.air > .9) && (Math.sin(P.dir) * dx + Math.cos(P.dir) * dz) / (d || 1) > a.c.arc - (d < 1 ? .5 : 0)) { if (a.k === 'kick' && any) continue; hitMut(m, a.k, a.c); any = true; } } if (a.k === 'heavy') { shake = Math.max(shake, .2); for (let i = 0; i < 5; i++) W.puffs.emit(P.x + Math.sin(P.dir) * 1.5, P.y + .1, P.z + Math.cos(P.dir) * 1.5, { vx: Math.random() * 3 - 1.5, vz: Math.random() * 3 - 1.5, vy: 1, g: 4, r: .1, grow: .15, max: .45, col: '#9b8d70' }); } }
      if (a.t >= a.c.d || (P.queue && a.t > a.c.d * .7)) { const q = P.queue; P.atk = null; P.queue = false; if (q) strike(q === true ? 'light' : q); } }
    if (mv > .1 && !P.busy) { sp = (run && !P.aim ? T.run : T.walk) * mv * (1 + .13 * power()) * (P.aim ? .4 : P.atk ? .22 : P.charge > .12 ? .42 : 1) * (P.hurt > 0 ? .3 : 1) * (st.food <= 0 || st.water <= 0 ? .75 : 1); if (!P.atk && !P.aim && P.charge <= .12) P.dir = turn(P.dir, Math.atan2(mx, mz), dt * 13); P.x += mx * sp * dt; P.z += mz * sp * dt; }
    st.sta = clamp(st.sta + (run ? -14 : P.atk || P.charge > .12 ? 3 : 24) * dt, 0, 100);
  }
  P.x += (P.vx || 0) * dt; P.z += (P.vz || 0) * dt; P.vx = (P.vx || 0) * Math.exp(-9 * dt); P.vz = (P.vz || 0) * Math.exp(-9 * dt);
  pushOut(W, P, .3); P.y = lerp(P.y, W.floor(P.x, P.z), 1 - Math.exp(-16 * dt)); P.sp = lerp(P.sp, sp, 1 - Math.exp(-12 * dt)); const p0 = P.ph; P.ph += dt * (2.2 + P.sp * 1.75) * (P.sp > .2 ? 1 : 0); if (P.sp < .2) P.ph = lerp(P.ph, Math.round(P.ph / Math.PI) * Math.PI, dt * 8); if (Math.floor(p0 / Math.PI) !== Math.floor(P.ph / Math.PI) && P.sp > .5) snd.step();
  near = null; P.busy = null; if (arena || P.aim) return;
  let bd = 9; for (const o of W.things) { if (o.done) continue; const d = hyp(o.x - P.x, o.z - P.z); if (d < o.r && d < bd) { bd = d; near = o; } }
  if (keys.KeyE && near && !P.atk && P.roll <= 0) { holdT += dt; if (near.type === 'tree' || near.hold > .1) { P.busy = near; P.dir = turn(P.dir, Math.atan2(near.x - P.x, near.z - P.z), dt * 12); } if (holdT >= (near.type === 'door' && near.i === 0 && !st.raid && !shelter.doors[0].broken ? 0 : near.hold)) { holdT = 0; const rep = ['tree', 'core'].includes(near.type) || (near.type === 'bridge' && st.bridge < NEED - 1) || (near.type === 'door' && (st.raid || near.i)); if (!rep) keys.KeyE = false; act(near); } } else holdT = 0;
}
function freeGrab(won) { const m = P.grab.m, a = Math.atan2(m.x - P.x, m.z - P.z); P.grab = null; P.inv = .8; m.act = null; m.cd = 1.6; if (!won) { hitMe(8, m); st.hp -= 0; } m.vx = Math.sin(a) * 10; m.vz = Math.cos(a) * 10; if (won) { m.downT = 1.7; word('KURTUL!', P.x, P.y + 2.3, P.z, 1.1, '#f08a2c'); snd.hit('kick'); shake = .3; } else m.stun = .8; }
function struggle() { if (!P.grab) return false; P.grab.n++; shake = Math.max(shake, .13); noise(.05, 500, .2, 1.5); return true; }
function dodge() { if (struggle()) return; if (mode !== 'play' || P.roll > 0 || st.sta < 14 || !P.alive) return; if (P.atk && P.atk.t < P.atk.c.at && P.atk.k === 'heavy') return; st.sta -= 18; P.roll = ROLL; P.close = false; P.atk = null; P.queue = false; P.charge = 0; mouse.down = false; P.hurt = 0; const m = P.mx || P.mz; if (m) P.dir = Math.atan2(P.mx, P.mz); P.rx = Math.sin(P.dir); P.rz = Math.cos(P.dir); P.vx = P.vz = 0; snd.swing(); for (let i = 0; i < 3; i++) W.puffs.emit(P.x, P.y + .1, P.z, { vx: Math.random() * 2 - 1, vz: Math.random() * 2 - 1, vy: .8, r: .1, grow: .2, max: .4, col: '#9b8d70' }); }
function kick() { if (struggle()) return; if (mode !== 'play' || !P.alive || P.roll > 0) return; if (P.atk) { P.queue = 'kick'; return; } P.charge = 0; mouse.down = false; strike('kick'); }

/* ---- fight rehearsal: waves, no hunger, no clock ---- */
const WAVES = [[0, 0], [0, 0, 0], [1], [1, 0, 0], [2], [1, 1, 0], [3, 0], [2, 1, 0, 0], [3, 1, 0], [4]];
function startArena() { audio(); ac && ac.resume && ac.resume(); st = fresh(); st.band = 2; st.scrap = 0; st.bottle = 0; st.mut = 0; st.sta = 100; P.alive = true; P.grab = null; P.aim = false; P.atk = null; P.roll = 0; P.charge = 0; P.queue = false; P.vx = P.vz = 0; mouse.down = false; yaw = yawT = rad(45); clearMuts(rural); clearMuts(shelter); arena = { n: 0, wait: 1.2, kills: 0 }; document.body.classList.remove('menu'); $('#title').style.display = 'none'; $('#hud').classList.remove('off'); go(rural, 5, 7, rad(45)); mode = 'play'; camera(0, true); say('Dövüş provası. Sol tık vur, basılı tut güçlü vuruş, sağ tık tekme, Space kaç.', 5); setTimeout(() => { mode = 'play'; }, 0); }
function stepArena(dt) {
  st.time = clamp(.28 + arena.n * .055, 0, .74); if (st.hp <= 0) die('hp'); if (muts.some(m => m.w === rural && !(m.dead >= 0))) return; if ((arena.wait -= dt) > 0) return;
  const w = WAVES[Math.min(arena.n, WAVES.length - 1)]; arena.n++; arena.wait = 2.4; if (arena.n > 1) { st.hp = Math.min(100, st.hp + 30); }
  w.forEach((k, i) => { const a = i / w.length * TAU + Math.random(); const p = { x: clamp(P.x + Math.sin(a) * 7.5, -3, 13), z: clamp(P.z + Math.cos(a) * 7.5, 2.5, 14) }; pushOut(rural, p, .7); spawn(rural, p.x, p.z, { kind: k, st: 'chase', cd: .8 + i * .4 }); });
  say(w.includes(4) ? 'BEKÇİ. Çekirdeği yorulunca açılır.' : w.includes(3) ? 'Yeşil: uzaktan asit tükürür. Halkadan çık, üstüne koş.' : w.includes(2) ? 'Kırmızı: halkadan çık. Yorulunca göğsündeki çekirdek açılır, oraya vur.' : w.includes(1) ? 'Mavi: sıçrarken yuvarlan ya da tam o anda tekmele.' : `Dalga ${arena.n}`, 3);
}

/* ================= chapter two: bridge, city, floor -2, pistol, visitors ================= */
const NEED = 12; // bridge: eight planks, then four plates of scrap
const power = () => arena ? 0 : clamp((st.mut - 35) / 50, 0, 1) * Math.min(1, .4 + .15 * (st.day - 1)); // the infection gives a little before it takes everything
const travel = (w, x, z, dir, then) => fade('', () => { go(w, x, z, dir); camera(0, true); mode = 'play'; then && then(); });
const give = o => { for (const k in o) { if (k === 'mem') remember(o.mem); else if (k === 'ammo') st.ammo += o.ammo; else st[k] += o[k]; } snd.pick(); };
function remember(id) { if (st.mem.includes(id)) return; st.mem.push(id); snd.mem(); setTimeout(() => { panel(MEM[id][0], `<img src="${memArt(id)}" alt="${MEM[id][0]}" style="width:100%;border:2.5px solid var(--ink);display:block;margin-bottom:10px"><p>${MEM[id][1]}</p><p style="opacity:.7">Hatıra ${st.mem.length} / 5</p>`, [['Yanına al', () => { if (id === 'cizim') showChild(1.8); }]]); }, 30); }
function journal() { panel('Hatıralar', st.mem.length ? st.mem.map(m => `<p><b>${MEM[m][0]}.</b> ${MEM[m][1]}</p>`).join('') : '<p>Henüz hiçbir şey hatırlamıyorsun.</p>'); }
function lootDone() { for (const o of city.things) if (o.type === 'loot') o.done = !!st.got[o.id]; rural.planks.forEach((m, i) => m.visible = i < st.bridge); }
function popCity() { clearMuts(city); const extra = Math.min(3, (st.spread || 0) + (st.day > 4 ? 1 : 0)); city.spawns.forEach(([x, z, k, lie], i) => { if (st.cleared[i] === st.day) return; const m = spawn(city, x, z, { kind: k, st: lie ? 'lie' : 'idle' }); m.slot = i; }); for (let i = 0; i < extra; i++) spawn(city, -8 + i * 11, 6.4, { kind: i % 2 }); }
const ACT2 = {
  bridge: () => { if (st.bridge >= NEED) { save(); return travel(city, -28.4, .6, rad(90), () => { popCity(); if (!st.seen.city) { st.seen.city = 1; say('Şehir. Bu sokakları tanıyorsun, ama nereden?', 5); } save(); }); } const plate = st.bridge >= 8; if (plate ? st.scrap < 1 : st.wood < 1) return say(plate ? 'Şimdi hurda gerek: kalan ' + (NEED - st.bridge) : 'Köprü için odun gerek: kalan ' + (8 - st.bridge)); plate ? st.scrap-- : st.wood--; st.bridge++; lootDone(); snd.chop(); shake = .12; if (st.bridge === NEED) { snd.power(); say('Köprü ayakta. Karşısı şehir.', 4); save(); } },
  back: () => travel(rural, BRIDGE.x - .6, BRIDGE.z, rad(-90), () => save()),
  loot: o => { o.done = true; st.got[o.id] = 1; give(o.give); if (o.text) say(o.text, 2.4); if (o.id === 'pistol') { st.mag = 7; st.ammo -= 7; say(document.body.classList.contains('t') ? 'Tabanca. "Nişan" ile doğrult, "Vur" ile ateş et.' : 'Tabanca. Sağ tık basılı tut: nişan. Sol tık: ateş. Durursan nişan daralır.', 7); wake(8); } if (o.id === 'blood') { say('Kan örneği. Etiketinde: "Hasta 0". Dışarıda bir şey kükredi.', 6); snd.growl(); setTimeout(() => { snd.growl(); shake = .5; }, 900); if (!st.boss) bossIn(); wake(30); save(); } if (o.id === 'cutter') { say('Demir makası. Sığınaktaki Kat -2 zincirleri bununla açılır.', 5); wake(14); } },
  hatch: () => { if (st.b2) return travel(floor2, -3.6, 2.2, rad(120)); if (!st.cutter) return say('Zincirler kalın. Demir makası lazım. İtfaiyede olabilir, şehirde.', 5); st.b2 = 1; snd.bang(); shake = .4; for (let i = 0; i < 10; i++) shelter.puffs.burst(near.x, .5, near.z, 2, '#b5bab4', 3); shelter.chains.visible = false; say('Zincirler düştü. Aşağıdan soğuk bir hava geliyor.', 4); save(); },
  up: () => travel(shelter, shelter.hatchAt[0] * .7, shelter.hatchAt[1] * .7, 0), gunbench: () => gunBench(), ai: () => machine(),
  knock: () => knock(), deniz: () => talkDeniz()
};
const LABEL2 = { bridge: () => st.bridge >= NEED ? 'Şehre geç' : st.bridge < 8 ? `Köprüye kalas koy (${st.bridge}/8 odun)` : `Kalasları sabitle (${st.bridge - 8}/4 hurda)`, hatch: () => st.b2 ? 'Kat -2\'ye in' : st.cutter ? 'Zincirleri kes' : 'Kapağa bak', knock: () => 'Kapıdaki sesi dinle', deniz: () => `Deniz ile konuş (bulaşma %${Math.round(st.deniz.mut)})` };

/* ---- pistol: slow, scarce, loud ---- */
const magMax = () => st.bigmag ? 12 : 7;
function reload() { if (!st.pistol || P.rel > 0 || st.mag >= magMax() || !st.ammo) return; P.rel = 1.15; snd.reload(); }
function setAim(v) { if (v && (!st.pistol || arena || P.roll > 0)) return; if (v && !P.aim) P.foc = 0; P.aim = v; if (v) { P.charge = 0; mouse.down = false; } }
function aimDir() { if (document.body.classList.contains('t')) { let b = null, bd = 14; for (const m of muts) if (live(m)) { const d = hyp(m.x - P.x, m.z - P.z); if (d < bd) { bd = d; b = m; } } return b ? Math.atan2(b.x - P.x, b.z - P.z) : P.dir; } ray.setFromCamera(mouse, cam); plane.constant = -P.y - 1.1; if (ray.ray.intersectPlane(plane, tmp)) { const a = Math.atan2(tmp.x - P.x, tmp.z - P.z); let best = a, bg = .16; for (const m of muts) if (live(m)) { const q = Math.atan2(m.x - P.x, m.z - P.z), g = gap(a, q); if (g < bg && hyp(m.x - P.x, m.z - P.z) < 15) { bg = g; best = q; } } return best; } return P.dir; }
const blocked = (x, z) => W.solids.some(o => !o.off && (o.r ? hyp(x - o.x, z - o.z) < o.r * .8 : x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1));
function wake(r) { for (const m of muts) if (m.w === W && !(m.dead >= 0) && m.st !== 'door' && hyp(m.x - P.x, m.z - P.z) < r) { if (m.st === 'lie') m.wake = 1; else { m.st = 'chase'; m.cd = Math.max(m.cd, .5 + Math.random()); } } }
let tracer = null;
function shoot() {
  if (P.rel > 0 || P.shotT > 0 || !P.alive || P.roll > 0) return; if (st.mag < 1 && !(st.useBio && st.bio > 0)) { snd.click(); if (st.ammo) reload(); else say('Mermi bitti', 1.5); return; }
  const bio = st.useBio && st.bio > 0; if (bio) st.bio--; else st.mag--; P.shotT = .3; const f = P.foc || 0, a = P.dir + (Math.random() - .5) * lerp(.24, .015, f), sx = Math.sin(a), sz = Math.cos(a); snd.shot(); shake = Math.max(shake, .22); kickX = -sx * .18; kickZ = -sz * .18; if (W.spot) W.flash = .06; P.foc = f * .25; wake(17);
  let hit = null, L = 17; for (let d = .5; d < 17; d += .25) if (blocked(P.x + sx * d, P.z + sz * d)) { L = d; break; }
  for (const m of muts) if (m.w === W && !(m.dead >= 0) && m.st !== 'door') { const dx = m.x - P.x, dz = m.z - P.z, al = dx * sx + dz * sz, off = Math.abs(dx * sz - dz * sx); if (al > .2 && al < L && off < KIND[m.kind].r + .12) { L = al; hit = m; } }
  const y = P.y + 1.38, mx = P.x + sx * .75, mz = P.z + sz * .75; for (let i = 0; i < 3; i++) W.puffs.emit(mx, y, mz, { vx: sx * 3 + Math.random() - .5, vz: sz * 3 + Math.random() - .5, vy: .5, r: .1, max: .09, col: '#ffd257', glow: '#ff9a20' }); W.puffs.emit(P.x, y, P.z, { vx: sz * 2, vz: -sx * 2, vy: 2.4, g: 12, r: .025, max: 2.5, stick: true, col: '#d9a52c' });
  if (!tracer) { tracer = new THREE.Mesh(new THREE.BoxGeometry(.025, .025, 1), new THREE.MeshBasicMaterial({ color: '#fff0c0' })); noInk(tracer); } W.scene.add(tracer); tracer.material.color.set(bio ? '#a8ff6a' : '#fff0c0'); tracer.visible = true; tracer.t = .05; tracer.scale.set(1, 1, Math.max(.1, L - .7)); tracer.position.set(P.x + sx * (L + .7) / 2, y, P.z + sz * (L + .7) / 2); tracer.rotation.y = a;
  if (hit) hitMut(hit, 'shot', { dmg: 1.15 * (st.barrel ? 1.35 : 1) * (bio && hit.kind ? 2.4 : hit.kind ? .7 : 1) * (f > .92 ? 2.3 : 1), push: 3, stop: f > .92 ? .09 : .035, shake: .2, head: f > .92 }); else W.puffs.emit(P.x + sx * L, y - .2, P.z + sz * L, { vy: 1, r: .08, grow: .3, max: .3, col: '#b9b39d' });
}
function stepGun(dt) {
  P.shotT = Math.max(0, (P.shotT || 0) - dt); if (tracer && tracer.visible && (tracer.t -= dt) <= 0) tracer.visible = false;
  if (P.rel > 0 && (P.rel -= dt) <= 0) { const n = Math.min(magMax() - st.mag, st.ammo); st.mag += n; st.ammo -= n; snd.click(); }
  if (P.aim) { if (P.roll > 0 || P.hurt > 0 || !st.pistol) P.aim = P.roll > 0 ? false : P.aim; P.dir = turn(P.dir, aimDir(), dt * 16); P.foc = clamp((P.foc || 0) + (P.sp > .6 ? -1.6 : P.rel > 0 ? -3 : .95) * dt, 0, 1); }
  const r = $('#ret'); if (P.aim && mode === 'play' && !document.body.classList.contains('t')) { const s = lerp(74, 20, P.foc || 0); r.style.display = 'block'; r.style.width = r.style.height = s + 'px'; r.style.left = (mouse.x + 1) / 2 * innerWidth - s / 2 + 'px'; r.style.top = (1 - mouse.y) / 2 * innerHeight - s / 2 + 'px'; r.style.borderColor = P.foc > .92 ? '#e0472c' : '#efe7cf'; } else r.style.display = 'none';
}
function lampAt() { if (W.spot) { const s = Math.sin(P.dir), c = Math.cos(P.dir); W.spot.position.set(P.x + s * .45 + c * .2, P.y + 1.5, P.z + c * .45 - s * .2); W.spot.target.position.set(P.x + s * 7, P.y + .5, P.z + c * 7); W.rain.material.uniforms.o.value.set(P.x, 0, P.z); }
}
function swapAmmo() { if (!st.pistol || !st.bio) return st.ana ? say('Biyo mermin yok', 1.5) : 0; st.useBio = st.useBio ? 0 : 1; snd.click(); say(st.useBio ? 'Biyo mermi takılı' : 'Normal mermi takılı', 1.5); }
function gunBench() {
  const re = f => () => { f(); snd.chop(); gunBench(); return false; };
  panel('Silah tezgâhı', `<p>Hurda: ${st.scrap}. Tabanca: ${st.pistol ? `${st.mag} / ${st.ammo} mermi` : 'yok, karakolda olmalı'}.</p>`, [['Mermi bas: 2 hurda, 5 mermi', re(() => { st.scrap -= 2; st.ammo += 5; }), st.scrap < 2 || !st.pistol], [st.bigmag ? 'Uzun şarjör takılı' : 'Uzun şarjör, 12 mermi: 6 hurda', re(() => { st.scrap -= 6; st.bigmag = 1; }), st.scrap < 6 || st.bigmag || !st.pistol], [st.barrel ? 'Yeni namlu takılı' : 'Yeni namlu, daha çok hasar: 8 hurda', re(() => { st.scrap -= 8; st.barrel = 1; }), st.scrap < 8 || st.barrel || !st.pistol], [st.dmg > 1 ? 'Pala bilendi' : 'Palayı bile: 5 hurda', re(() => { st.scrap -= 5; st.dmg = 1.6; }), st.scrap < 5 || st.dmg > 1], ...(st.blast || !(st.seen.code || st.seen.bar) ? [] : [[st.bomb ? 'Patlayıcı hazır, barikata götür' : 'Patlayıcı: 5 hurda, 6 mermi', re(() => { st.scrap -= 5; st.ammo -= 6; st.bomb = 1; }), st.bomb || st.scrap < 5 || st.ammo < 6]]), ['Kapat', () => 1]]);
}
function machine() {
  if (st.fuel <= 0) return say('Ekran karanlık. Elektrik yok.'); floor2.talk = 4; const say2 = (h, extra = []) => { floor2.talk = 3; panel('Makine', h, [...extra, ['Geri dön', () => { machine(); return false; }]]); };
  const Q = [['Burası neresi?', () => { say2('<p>Sığınak 07. Dört kat. Sakin sayısı: bir. Önceki sayı: on dört.</p>'); return false; }], ['Bulaşma nasıl durur?', () => { say2('<p>İğne durdurmaz, geciktirir. Kalıcı çözüm Kat -4\'te tasarlandı, tamamlanmadı.</p><p>Eksik parça: ilk hastanın kanı.</p>'); return false; }], ['Kat -3 kodu?', () => { st.seen.code = 1; say2('<p>Kod valilikte saklandı. Yol hastanenin yanından geçiyor. Barikat için tezgâhta patlayıcı yapabilirsin.</p><p>Uyarı: hastanede yoğunluk ölçüm aralığının dışında.</p>'); return false; }]];
  if (st.seen.code) Q.push([st.mem.includes('kaset') ? 'Beni tanıyor musun?' : 'Sesim… beni tanıyor musun?', () => { if (st.mem.includes('kaset')) { say2('<p>Ses eşleşmesi: yüzde doksan dokuz. Tekrar hoş geldiniz, doktor.</p>'); return false; } setTimeout(() => remember('kaset'), 60); st.seen.end2 = 1; return true; }]);
  panel('Makine', `<p>${st.seen.ai ? 'Dinliyorum.' : 'Ses algılandı. Kayıt var. İsim: silinmiş.'}</p>`, [...Q, ['Uzaklaş', () => { if (st.seen.end2 && !st.seen.endP) { st.seen.endP = 1; save(); setTimeout(() => panel('İkinci bölüm burada bitiyor', `<p>Sıradaki durak barikatın arkası: valilik ve hastane. Tezgâhta patlayıcı yap.</p><p>Hatıralar: ${st.mem.length} / 5. ${st.deniz && st.deniz.in ? 'Deniz hâlâ insan.' : ''}</p><p>Oynamaya devam edebilirsin.</p>`, [['Devam et', () => 1]]), 60); } return 1; }]]); st.seen.ai = 1;
}

/* ---- someone at the door ---- */
const evening = () => W === shelter && !st.raid && st.day >= 2 && st.time > .4 && !st.deniz && st.fuel > 0;
let knockT = 0, denizR = null, denizO = null, childO = null, childT = 0, childCd = 30, eerie = 20;
function knock() {
  const inject = st.fuel >= T.injectCost + 5; panel('Kapı 2', '<p>"Lütfen… Adım Deniz. Isırılmadım, yemin ederim. İki gündür iğne olmadım, o kadar."</p><p>Sesi titriyor. Belki soğuktan.</p>', [
    ['İçeri al', () => { st.deniz = { in: 1, mut: 48, day: st.day }; syncDeniz(); say('Deniz içeride. Her gün bir iğneye ihtiyacı var, senin yakıtından.', 5); save(); }],
    [`İğneyi kapıdan ver (${T.injectCost} yakıt)`, () => { st.fuel -= T.injectCost; st.deniz = { gave: 1 }; st.kind = (st.kind || 0) + 1; say('"Bunu unutmayacağım." Ayak sesleri uzaklaşıyor.', 4); save(); }, !inject], ['Cevap verme', () => { st.deniz = { no: 1 }; st.spread = (st.spread || 0) + 1; say('Bir süre sonra ses kesiliyor. Sonra başka bir ses başlıyor.', 5); snd.growl(); save(); }]]);
}
function talkDeniz() {
  const d = st.deniz, ok = st.fuel >= T.injectCost, L = d.mut > 75 ? '"Ellerime bak. Benim değiller gibi."' : d.mut > 45 ? '"İyiyim. Sadece biraz… açım."' : st.day - d.day > 1 ? '"Şehirde çocuk hastanesinde hemşireydim. Oda sıfıra bizi hiç sokmadılar."' : '"Kapıları ben tutarım. Boş durmayı sevmem."'; if (st.day - d.day > 1 && d.mut <= 45) st.seen.room0 = 1;
  panel('Deniz', `<p>${L}</p><p>Bulaşma: %${Math.round(d.mut)}. Yakıt: %${Math.round(st.fuel)}.</p>`, [[`Deniz\'e iğne yap (${T.injectCost} yakıt)`, () => { st.fuel -= T.injectCost; d.mut = Math.max(0, d.mut - 70); st.kind = (st.kind || 0) + 1; snd.inject(); say('"Sağ ol. Yarını da görürüm belki."', 3); }, !ok || d.mut < 10], ['Kapat', () => 1]]);
}
function syncDeniz() { const on = !!(st.deniz && st.deniz.in); if (on && !denizR) { denizR = makeHero({ npc: 1, sk: '#d9ab86', skD: '#a87a5a', sh: '#6d8a94', shD: '#4c6670', hair: '#1f1a1a', beard: '#1f1a1a', pant: '#4a4f58', pantD: '#343840', boot: '#5a4632' }); denizR.root.scale.setScalar(.94); shelter.scene.add(denizR.root); denizO = { type: 'deniz', x: 3.1, z: -4.4, r: 1.5, hold: 0 }; shelter.things.push(denizO); denizR.solid = { x: 3.1, z: -4.4, r: .4 }; shelter.solids.push(denizR.solid); } if (denizR) { denizR.root.visible = on; denizO.done = !on; denizR.solid.off = !on; } }
function poseDeniz(dt) { if (!denizR || !denizR.root.visible) return; const R = denizR, d = hyp(P.x - 3.1, P.z + 4.4), set = (j, x, y = 0, z = 0) => j.rotation.set(x, y, z), sick = clamp((st.deniz.mut - 50) / 50, 0, 1); R.root.position.set(3.1, 0, -4.4); R.root.rotation.y = -.6; R.hips.position.y = .35 - sick * .05; set(R.hips, 0); set(R.torso, .05 + sick * .3 + Math.sin(t * 1.7) * .02); set(R.head, sick * .2, d < 4 ? clamp(turn(-.6, Math.atan2(P.x - 3.1, P.z + 4.4), 1) + .6, -1, 1) : Math.sin(t * .4) * .3, sick * Math.sin(t * 9) * .05); set(R.aL, -.55, 0, -.25); set(R.aR, -.55, 0, .25); set(R.fL, -1.35, 0, -.5); set(R.fR, -1.35, 0, .5); set(R.lL, -.04, 0, .06); set(R.lR, .04, 0, -.06); set(R.sL, .05); set(R.sR, .05); settle(R, dt, 9); }

/* ---- unease ---- */
function showChild(sec = 1.5) { if (!childO) { childO = makeChild(); } const s = P.dir + (Math.random() - .5) * 1.2; let x, z; for (let d = 8; d > 3; d -= .5) { x = P.x + Math.sin(s) * d; z = P.z + Math.cos(s) * d; if (!blocked(x, z)) break; } childO.position.set(x, W.floor(x, z), z); childO.rotation.y = Math.atan2(P.x - x, P.z - z); W.scene.add(childO); childO.visible = true; childT = sec; snd.whisper(); say('…baba?', 1.8); }
function stepEerie(dt) {
  if (childT > 0) { childT -= dt; if (childT <= 0 || hyp(childO.position.x - P.x, childO.position.z - P.z) < 2.6) { childT = 0; childO.visible = false; for (let i = 0; i < 6; i++) W.puffs.emit(childO.position.x, .5 + Math.random() * .7, childO.position.z, { vy: .6, r: .12, grow: .2, max: .7, col: '#3b4245' }); } }
  const calm = !muts.some(m => live(m) && m.st === 'chase'); childCd -= dt * (st.mut > 60 ? 1 : 0); if (childCd < 0 && calm && !st.raid) { childCd = 38 + Math.random() * 40; showChild(1.3); }
  if ((eerie -= dt) < 0) { eerie = urban() ? 9 + Math.random() * 13 : 26 + Math.random() * 25; if (calm && !st.raid) snd.far(urban() ? 1 : .5); }
  if (st.hp < 35) { P.hb = (P.hb || 0) - dt; if (P.hb <= 0) { P.hb = lerp(.55, 1, st.hp / 35); snd.heart(); } }
  const k = power(); if (k > .25 && st.seen.pw !== st.day) { st.seen.pw = st.day; say(st.day < 3 ? 'Kolların hafifledi. İğneyi geciktirdikçe güçleniyorsun. İyi bir şey mi bu?' : 'Yine o güç. Her seferinde bırakması zorlaşıyor.', 5); }
  if (evening()) { if ((knockT -= dt) < 0) { knockT = 6; snd.knock(); shelter.doors[1].hit = .12; if (!st.seen.kn) { st.seen.kn = 1; say('Kapı 2 tıklatılıyor. Yaratıklar tıklatmaz.', 4); } } }
}
function cutCity(dt) { const city = W; let ins = 0; for (const b of city.blds) { const i = P.x > b.x0 && P.x < b.x1 && P.z > b.z0 && P.z < b.z1 + .1; b.cut(i || !!(frozen && frozen.cut)); if (i) ins = 1; } city.inD = lerp(city.inD, ins, frozen ? 1 : 1 - Math.exp(-5 * dt)); }

/* ================= chapter three: town hall, hospital, floor -3 ================= */
const DOORCODE = '1403', BIG = m => m.kind === 2 || m.kind === 4, urban = () => W === city || W === district;
function popDistrict() { clearMuts(district); district.spawns.forEach(([x, z, k, lie], i) => { if (st.cleared['d' + i] === st.day) return; const m = spawn(district, x, z, { kind: k, st: lie ? 'lie' : 'idle' }); m.slot = 'd' + i; }); if (st.blood && !st.boss) bossIn(); }
function bossIn() { const [x, z] = district.boss; spawn(district, x, z, { kind: 4, st: 'idle', cd: 2.5 }); }
function syncDistrict() { for (const o of district.things) if (o.type === 'loot') o.done = !!st.got[o.id]; const open = !!st.door0; district.door0.visible = !open; district.door0S.off = open; city.barrier.visible = !st.blast; const s = district.things.find(o => o.type === 'soldier'); s.done = !!(st.sol && st.sol !== 'saved'); if (soldierR) soldierR.root.visible = true; }
let soldierR = null;
function makeSoldier() { soldierR = makeHero({ npc: 1, sk: '#d8b08c', skD: '#a87c5c', sh: '#5b6a4a', shD: '#414d35', hair: '#2a211b', beard: '#2a211b', pant: '#4a5540', pantD: '#343c2d', boot: '#2a2622' }); const R = soldierR, set = (j, x, y = 0, z = 0) => j.rotation.set(x, y, z); R.root.position.set(25.6, -.5, -8.2); R.root.rotation.y = -Math.PI / 2; R.gun.visible = false; set(R.torso, -.18); set(R.head, .3, .2); set(R.lL, -1.5, 0, .15); set(R.sL, .25); set(R.lR, -1.7, 0, -.15); set(R.sR, 1.2); set(R.aL, -.35, 0, .1); set(R.aR, -.75, 0, .35); set(R.fR, -1.5); set(R.fL, -.4); district.scene.add(R.root); district.solids.push({ x: 25.6, z: -8.2, r: .5 }); }
Object.assign(LABEL2, {
  barrier: () => st.blast ? 'Hastane meydanına geç' : st.bomb ? 'Patlayıcıyı yerleştir' : 'Barikata bak', door0: () => st.door0 ? 'Oda 0' : st.card ? 'Kartı okut' : 'Kilitli kapıya bak', soldier: () => 'Yaralı askerle konuş', hatch3: () => st.b3 ? 'Kat -3\'e in' : 'Şifreyi gir'
});
Object.assign(ACT2, {
  barrier: () => { if (st.blast) { save(); return travel(district, -26, .8, rad(90), () => { popDistrict(); syncDistrict(); if (!st.seen.dis) { st.seen.dis = 1; say('Hastane. Bacakların buraya gelmek istemiyor.', 5); } save(); }); } if (!st.bomb) { st.seen.bar = 1; return say('Beton bloklar. Hastane arkasında. Kat -2 tezgâhında bir patlayıcı yapılabilir.', 5); } st.bomb = 0; st.blast = 1; say('Geri çekil!', 1.5); let n = 3; const tick2 = () => { if (n-- > 0) { snd.click(); return setTimeout(tick2, 450); } snd.shot(); snd.bang(); shake = 1; city.barrier.visible = false; for (let i = 0; i < 26; i++) city.puffs.emit(27.5, .8 + Math.random(), -5 + Math.random() * 12, { vx: -Math.random() * 7, vz: Math.random() * 6 - 3, vy: 3 + Math.random() * 5, g: 11, r: .12 + Math.random() * .2, max: 2.2, stick: true, col: ['#a9ab9d', '#77705f', '#f0902f'][i % 3] }); word('BOOOM!', 26.5, 2.6, .6, 2, '#e0472c'); if (hyp(P.x - 27, P.z - .6) < 3.2) hitMe(18, null); wake(40); for (let i = 0; i < 3; i++) spawn(city, 18 - i * 5, 5.5 - i, { kind: i === 1 ? 1 : 0, st: 'chase', cd: 1.5 }); save(); }; tick2(); },
  back2: () => { if (muts.some(m => m.kind === 4 && m.w === district && !(m.dead >= 0))) return say('Bekçi yolu kesiyor. Önce onu devir.', 3); travel(city, 25, .8, rad(-90), () => { popCity(); save(); }); },
  gate: () => say('Liman kapısı zincirli. Ada laboratuvarına giden tekneler orada.', 4.5),
  hint: () => { st.seen.hint = 1; panel('Valinin defteri', '<p>"Kat -3\'ün kodunu doktor seçti. İtiraz ettim, tahmin edilir dedim. Dinlemedi."</p><p>"Dört hane: kızının doğum günü. Önce gün, sonra ay."</p><p>Son sayfa: "Oda 0\'ı kapattık. Kart arşivdeki dolapta. Kimse açmasın."</p>'); },
  door0: () => { if (st.door0) return; if (!st.card) return say('Kartlı kilit. Valilik personel kartlarını saklıyordu.', 4); st.door0 = 1; syncDistrict(); snd.power(); say('Kapı açıldı. İçeride hâlâ bir gece lambası yanıyor.', 4.5); setTimeout(() => mode === 'play' && snd.whisper(), 900); },
  soldier: () => { if (st.sol === 'saved') return say('"Çekirdeğine vur. Yorulunca açılıyor. Bizim timi o şey dağıttı."', 5); const has = st.med > 0 || st.band > 1; panel('Yaralı asker', '<p>"Yaklaşma… Tamam, sen insansın. Bacağım bitti. Dışarıdaki şey, Bekçi, bütün timi aldı."</p><p>Yanında dolu bir şarjör duruyor.</p>', [[st.med > 0 ? 'İlk yardım kiti ver' : 'İki bandaj ver', () => { st.med > 0 ? st.med-- : st.band -= 2; st.sol = 'saved'; st.kind = (st.kind || 0) + 1; st.ammo += 10; say('"Al, bana lazım değil. Çekirdeğine vur, yorulunca açılıyor." +10 mermi', 6); save(); }, !has], ['Şarjörü al ve git', () => { st.sol = 'robbed'; st.ammo += 14; st.spread = (st.spread || 0) + 1; syncDistrict(); say('+14 mermi. Arkandan bir şey söylemiyor.', 4); save(); }], ['Uzaklaş', () => 1]]); },
  hatch3: () => { if (st.b3) return travel(floor3, -3.4, 2.4, rad(120)); keypad(); }, up3: () => travel(floor2, 1.4, 1.4, 0), hatch4: () => say('Kat -4: tedavi. Üç anahtar istiyor. Üçü de ada laboratuvarında.', 5),
  herbs: o => { o.done = true; st.herb += 2; snd.pick(); say('+2 şifalı ot. Yarın yine büyürler.', 2.5); st.seen.pot = st.day; }, bio: () => bioBench(), analyse: () => analyse(), takvim: () => { st.seen.cal = 1; say('Mart ayı. 14\'ü pembe kalemle daire içine alınmış: "BENİM GÜNÜM!"', 5.5); }
});
function keypad() {
  let v = ''; panel('Kat -3', `<div id="kp"><output>____</output>${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'Sil', 0].map(k => `<button type="button" data-k="${k}">${k}</button>`).join('')}</div><p>${st.seen.hint ? 'Defterde yazan: kızın doğum günü, önce gün sonra ay.' : 'Dört hane. Kodu valilikte saklamışlar.'}</p>`, [['Vazgeç', () => 1]]);
  const o = $('#kp output'), press2 = k => { if (k === 'Sil') v = v.slice(0, -1); else if (v.length < 4) v += k; snd.click(); o.textContent = v.padEnd(4, '_'); if (v.length === 4) { if (v === DOORCODE) { st.b3 = 1; snd.power(); $('#panel').style.display = 'none'; mode = 'play'; say('Kilit çözüldü. Ellerin kodu senden önce hatırladı.', 5); save(); } else { snd.hurt(); o.textContent = 'YANLIŞ'; v = ''; } } };
  $('#kp').onclick = e => { const k = e.target.dataset.k; if (k !== undefined) press2(k); }; $('#kp').tabIndex = -1; $('#panel').onkeydown = e => { if (!$('#kp')) return; if (/^\d$/.test(e.key)) { press2(e.key); e.preventDefault(); } if (e.key === 'Backspace') press2('Sil'); };
}
function bioBench() { if (!st.ana) return panel('Biyoloji tezgâhı', `<p>${st.blood ? 'Önce kan örneğini çözümleyiciye koy.' : 'Çalışması için ilk hastanın kanı gerek. Hastanede, oda 0\'da olmalı.'}</p>`); const re = f => () => { f(); snd.inject(); bioBench(); return false; }; panel('Biyoloji tezgâhı', `<p>Hurda: ${st.scrap}, şifalı ot: ${st.herb}, biyo mermi: ${st.bio}.</p><p>Biyo mermi Evre 2 ve üstünü eritir. G ile seç.</p>`, [['Biyo mermi: 2 hurda, 1 ot, 5 mermi', re(() => { st.scrap -= 2; st.herb--; st.bio += 5; st.useBio = 1; }), st.scrap < 2 || st.herb < 1 || !st.pistol], ['Bastırıcı serum: 3 ot, bulaşma -40', re(() => { st.herb -= 3; st.mut = Math.max(0, st.mut - 40); }), st.herb < 3 || st.mut < 5], ['Kapat', () => 1]]); }
function analyse() { if (!st.blood) return say('Yuva boş. Bir kan örneği bekliyor.', 3); if (st.ana) return panel('Kan çözümleyici', '<p>Örnek: Hasta 0. Durum: canlı. Son sinyal: ada laboratuvarı.</p>'); st.ana = 1; snd.power(); save(); panel('Kan çözümleyici', `<p>Örnek: Hasta 0. Tümör ve serum birbirini besliyor. Biri durursa diğeri de durur.</p><p><b>Durum: canlı.</b> Son sinyal: ada laboratuvarı.</p><p>Kızın yaşıyor.</p>`, [['…', () => { showChild(2); setTimeout(() => panel('Üçüncü bölüm burada bitiyor', `<p>Artık nereye gideceğini biliyorsun: liman, sonra ada.</p><p>Biyo mermi tezgâhı açıldı. Hatıralar: ${st.mem.length} / 5.${st.sol === 'saved' ? ' Asker yaşıyor.' : ''}${st.deniz && st.deniz.in ? ' Deniz hâlâ insan.' : ''}</p>`, [['Devam et', () => 1]]), 2600); }]]); }

/* ---- things that fly: acid and rubble ---- */
let drops = [], pools = [];
function launch(m, kind) { const T0 = kind === 'acid' ? .8 : 1.05, big = kind !== 'acid', x1 = P.x + (P.mx || 0) * P.sp * .45 + (Math.random() - .5) * .8, z1 = P.z + (P.mz || 0) * P.sp * .45 + (Math.random() - .5) * .8, o = new THREE.Mesh(big ? new THREE.DodecahedronGeometry(.42, 0) : new THREE.SphereGeometry(.2, 9, 7), new THREE.MeshToonMaterial({ gradientMap: toonRamp, color: new THREE.Color(big ? '#8d9088' : '#9fd84a').convertSRGBToLinear(), emissive: new THREE.Color(big ? 0 : '#3f6a10') })), R0 = big ? 1.7 : 1.25, g = new THREE.Group(), a = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: big ? '#c22a1c' : '#5f9a1e', transparent: true, opacity: .95, depthWrite: false })), i = new THREE.Mesh(discG, new THREE.MeshBasicMaterial({ color: big ? '#d2402c' : '#8ac43a', transparent: true, opacity: .35, depthWrite: false })); g.add(a, i); g.scale.setScalar(R0); g.position.set(x1, W.floor(x1, z1) + .05, z1); W.scene.add(o, g); drops.push({ w: W, o, g, i, m, big, R0, t: 0, T: T0, x0: m.x + Math.sin(m.dir) * .7, z0: m.z + Math.cos(m.dir) * .7, y0: (big ? 2.9 : 1.6) * KIND[m.kind].scale * (big ? .62 : 1), x1, z1 }); }
function stepDrops(dt) {
  for (const d of drops) { d.t += dt; const u = Math.min(1, d.t / d.T); d.o.position.set(lerp(d.x0, d.x1, u), lerp(d.y0, .1, u) + Math.sin(u * Math.PI) * (d.big ? 2.6 : 1.7), lerp(d.z0, d.z1, u)); d.o.rotation.x += dt * 7; d.i.scale.setScalar(Math.max(.03, u)); if (u >= 1 || d.w !== W) { d.w.scene.remove(d.o); d.w.scene.remove(d.g); d.gone = true; if (d.w !== W) continue; const near2 = hyp(P.x - d.x1, P.z - d.z1); if (d.big) { snd.bang(); shake = Math.max(shake, .4); word('GÜM!', d.x1, 1.6, d.z1, 1.1, '#e0472c'); for (let k = 0; k < 9; k++) W.puffs.emit(d.x1, .3, d.z1, { vx: Math.random() * 6 - 3, vz: Math.random() * 6 - 3, vy: 2 + Math.random() * 3, g: 11, r: .09, max: 2, stick: true, col: '#8d9088' }); if (near2 < d.R0) hitMe(20, d.m, 9); } else { noise(.5, 1900, .3, 2); if (near2 < d.R0 * .8) hitMe(8, d.m, 2); const p = new THREE.Mesh(discG, new THREE.MeshBasicMaterial({ color: '#8ac43a', transparent: true, opacity: .75, depthWrite: false })); p.position.set(d.x1, W.floor(d.x1, d.z1) + .04, d.z1); W.scene.add(p); pools.push({ w: W, p, x: d.x1, z: d.z1, t: 4.5 }); } } }
  drops = drops.filter(d => !d.gone);
  for (const q of pools) { q.t -= dt; const k = Math.min(1, q.t / 1.2, (4.5 - q.t) * 6 + .3); q.p.scale.setScalar(Math.max(.02, 1.2 * k)); if (dt > 0 && Math.random() < .12) q.w.puffs.emit(q.x + Math.random() * 1.4 - .7, .1, q.z + Math.random() * 1.4 - .7, { vy: .8, r: .05, grow: .05, max: .5, col: '#b8e06a' }); if (q.w === W && q.t > .4 && P.alive && P.roll <= 0 && hyp(P.x - q.x, P.z - q.z) < 1.1) { st.hp -= 7 * dt; if (!arena) st.mut += 1.5 * dt; hurt = Math.max(hurt, .3); if (st.hp <= 0) die('hp'); } if (q.t <= 0 || q.w !== W) { q.w.scene.remove(q.p); q.gone = true; } } pools = pools.filter(q => !q.gone);
}

/* ---- player notes: press B, write, copy everything in one go ---- */
const VERSION = 5, errors = []; addEventListener('error', e => { if (errors.length < 8) errors.push(`${e.message} (${(e.filename || '').split('/').pop()}:${e.lineno})`); });
const notes = () => { try { return JSON.parse(localStorage.getItem('pz-notes')) || []; } catch (e) { return []; } }, keepNotes = n => { try { localStorage.setItem('pz-notes', JSON.stringify(n)); } catch (e) { } };
let fpsNow = 0;
const where = () => `v${VERSION} ${W.name} x${P.x.toFixed(0)} z${P.z.toFixed(0)}, ${arena ? 'prova dalga ' + arena.n : `gün ${st.day} saat ${Math.round(st.time * 100)}`}, can ${Math.round(st.hp)}, bulaşma ${Math.round(st.mut)}, ${Math.round(fpsNow)} fps`;
function noteBox() {
  if (mode !== 'play' && mode !== 'panel') return; const here = where(), N = notes(), all = () => [...notes().map((n, i) => `${i + 1}. ${n.t}\n   [${n.w}]`), errors.length ? 'Hatalar: ' + errors.join(' | ') : '', `Cihaz: ${innerWidth}x${innerHeight}, ${ink.gpu.slice(0, 70)}`].filter(Boolean).join('\n');
  const keep = () => { const v = $('#nt').value.trim(); if (v) { const n = notes(); n.push({ t: v, w: here }); keepNotes(n); } return v; };
  panel('Not bırak', `<textarea id="nt" rows="4" placeholder="Ne oldu, ne hoşuna gitmedi?"></textarea><p style="font-size:15px;opacity:.75">Yerin ve olası hatalar kendiliğinden eklenir. Kayıtlı not: ${N.length}. Bitince hepsini kopyalayıp Claude'a yapıştır.</p>`, [
    ['Kaydet, oyuna dön', () => { if (keep()) say('Not kaydedildi', 1.6); }], ['Hepsini kopyala', () => { keep(); const s = all(), ta = $('#nt'); const ok = () => say('Notlar kopyalandı, Claude\'a yapıştır', 3), manual = () => { ta.value = s; ta.rows = 9; ta.select(); try { if (document.execCommand('copy')) return ok(); } catch (e) { } }; try { navigator.clipboard.writeText(s).then(ok, manual); } catch (e) { manual(); } ta.value = s; ta.rows = 9; return false; }],
    ['Notları temizle', () => { keepNotes([]); say('Notlar silindi', 1.5); }, !N.length], ['Kapat', () => 1]]); setTimeout(() => $('#nt') && $('#nt').focus(), 30);
}

/* ---- clock and body ---- */
function stepLife(dt) {
  const out = W === rural || urban(); if (!st.raid) st.time = Math.min(.96, st.time + dt / T.dayLen);
  st.mut += T.mutPerSec * (out ? 1 + (W.night || 0) * .8 : .55) * dt; st.food = Math.max(0, st.food - T.hungerPerSec * dt); st.water = Math.max(0, st.water - T.thirstPerSec * dt); if (st.food <= 0 || st.water <= 0) st.hp -= 1.4 * dt;
  const pf = st.fuel; st.fuel = Math.max(0, st.fuel - T.fuelPerSec * dt); if (pf > 0 && st.fuel <= 0 && W === shelter) say('Jeneratör söndü!', 3);
  if (st.hp <= 0) die('hp'); if (st.mut >= 100) { st.mut = 100; die('mut'); }
  if (st.raid) { st.raid = Math.max(.01, st.raid - dt); if (st.raid <= .01) { const inside = muts.some(m => m.w === shelter && m.st !== 'door' && !(m.dead >= 0)); if (!inside) { for (const m of muts) if (m.w === shelter && m.st === 'door') m.R.root.visible = false; st.raid = 0; morning(); } } }
  if (out && st.time > .7 && !st.seen['n' + st.day]) { st.seen['n' + st.day] = 1; say('Hava kararıyor. Sığınağa dön.', 4); }
}
function goal() {
  if (arena) { const L = muts.filter(live), q = L.sort((a, b) => hyp(a.x - P.x, a.z - P.z) - hyp(b.x - P.x, b.z - P.z))[0]; return [L.length ? `Dalga ${arena.n}: ${L.length} yaratık kaldı` : 'Hazırlan…', q && [q.x, q.z]]; }
  const H = st.time > .6, b = RURAL.bunker, C = shelter.things;
  const f = k => { const o = C.find(o => o.type === k); return [o.x, o.z]; };
  const T3 = (w, f) => { const o = w.things.find(o => o.id === f || o.type === f); return [o.x, o.z]; }, inn = P.z < -6; if (W === floor3) return !st.blood ? ['Kan örneği gerek: hastane, oda 0', null] : !st.ana ? ['Kanı çözümleyiciye koy', T3(floor3, 'analyse')] : ['Biyo mermi üret', T3(floor3, 'bio')];
  if (W === district) { if (muts.some(m => m.kind === 4 && m.w === district && !(m.dead >= 0))) { const m = muts.find(m => m.kind === 4 && m.w === district); return ['Bekçi\'yi devir: yorulunca çekirdeğine vur', [m.x, m.z]]; } return !st.seen.hint ? ['Valilikte Kat -3 kodunu ara', inn && P.x < 0 ? T3(district, 'hint') : [-13.5, -5.2]] : !st.card ? ['Arşivde personel kartını bul', inn && P.x < 0 ? T3(district, 'card') : [-13.5, -5.2]] : !st.door0 ? ['Hastanede oda 0\'ı bul', inn && P.x > 0 ? T3(district, 'door0') : [8, -5.2]] : !st.blood ? ['Oda 0\'da kan örneğini al', T3(district, 'blood')] : ['Sığınağa dön, Kat -3\'e in', T3(district, 'back2')]; }
  if (W === floor2 && (st.seen.code || st.blast)) return st.b3 ? ['Kat -3\'e in', [0, 0]] : st.blood || st.seen.hint ? ['Kat -3 şifresini gir', [0, 0]] : st.blast ? ['Şehirden hastaneye git', null] : [st.bomb ? 'Patlayıcıyı şehirdeki barikata götür' : 'Tezgâhta patlayıcı yap', st.bomb ? null : T3(floor2, 'gunbench')];
  if (W === floor2) return [st.seen.code ? 'Tezgâhta silahını geliştir' : 'Makineyle konuş', st.seen.code ? null : [floor2.things.find(o => o.type === 'ai').x, floor2.things.find(o => o.type === 'ai').z]];
  const L = id => { const o = city.things.find(o => o.id === id); return [o.x, o.z]; }; if (W === city) return !st.pistol ? ['Karakolda silah ara', st.time && P.z > -6 ? [-1.6, -5.4] : L('pistol')] : !st.cutter ? ['İtfaiyede demir makası ara', P.z > -6 ? [14.4, -5.4] : L('cutter')] : !st.mem.includes('cizim') ? (st.bomb || st.blast) && !st.blood ? [st.blast ? 'Hastane meydanına geç' : 'Patlayıcıyı barikata yerleştir', [26, 1.2]] : ['Tanıdık gelen binaya bak ya da geri dön', P.z > -6 ? [-17, -5.4] : L('m_cizim')] : (st.bomb || st.blast) && !st.blood ? [st.blast ? 'Hastane meydanına geç' : 'Patlayıcıyı barikata yerleştir', [26, 1.2]] : ['Köprüden sığınağa dön', [-29.6, .6]];
  if (W === rural) { if (!st.seen.in) return st.wood < 3 ? ['Ağaç kesip odun topla, sonra yolu izle', nearest('tree')] : ['Yolu izle, tepedeki sığınağı bul', b]; if (H) return ['Hava kararıyor, sığınağa dön', b]; if (st.wood < 3) return ['Yakıt ve kalas için odun topla', nearest('tree')]; if (st.cutter && !st.b2) return ['Demir makasını sığınağa götür', b]; if (!st.cutter) return [st.bridge < NEED ? `Doğudaki köprüyü onar (${st.bridge}/${NEED})` : 'Köprüden şehre geç', [BRIDGE.x, BRIDGE.z]]; return ['Evi ara, yiyecek ve hurda topla ya da sığınağa dön', st.wood > 9 ? b : [RURAL.house[0] + .5, RURAL.house[1] - 4]]; }
  if (evening()) return ['Kapı 2\'ye git, biri tıklatıyor', [shelter.doors[1].x, shelter.doors[1].z]]; if (st.raid) { const d = shelter.doors.filter(d => !d.broken).sort((a, b) => a.hp - b.hp)[0]; return ['Baskın! Kapılara kalas çak, içeri gireni öldür', d && [d.x, d.z]]; }
  if (st.fuel < 25) return [st.wood ? 'Jeneratöre odun at' : 'Odun bitti, dışarı çık', st.wood ? f('core') : [shelter.doors[0].x, shelter.doors[0].z]];
  if (st.mut > 45) return ['İnsan kal: iğneyi yap', f('inject')]; if (!st.seen.note) return ['Yatağın başındaki notu oku', f('note')];
  if (st.cutter && !st.b2) return ['Kat -2 zincirlerini kes', f('hatch')]; if (st.deniz && st.deniz.in && st.deniz.mut > 57) return ['Deniz\'e iğne yap, geceyi çıkaramaz', f('deniz')]; if (H) return ['Kapılara kalas çak, sonra uyu', f('bed')]; if (st.b2 && !st.seen.code) return ['Kat -2\'ye in, makineyle konuş', f('hatch')]; if (st.blood && !st.ana) return ['Kan örneğini Kat -3\'e indir', f('hatch')]; if (st.b2 && !st.blast) return [st.bomb ? 'Patlayıcıyı şehirdeki barikata götür' : 'Kat -2\'de patlayıcı yap', st.bomb ? [shelter.doors[0].x, shelter.doors[0].z] : f('hatch')]; if (st.blast && !st.blood) return ['Hastaneye git', [shelter.doors[0].x, shelter.doors[0].z]]; return ['Gün ışığı var: dışarıda malzeme topla', [shelter.doors[0].x, shelter.doors[0].z]];
}
function nearest(k) { let b = null, bd = 1e9; for (const o of W.things) if (o.type === k && !o.done) { const d = hyp(o.x - P.x, o.z - P.z); if (d < bd) { bd = d; b = o; } } return b && [b.x, b.z]; }

/* ---- interface ---- */
const ICON = {
  wood: '<path d="M3 15l12-9 6 4-12 9z" fill="#a9794c"/><ellipse cx="6" cy="17" rx="3.4" ry="2.9" fill="#e0bd87"/><path d="M5 17h2"/>', scrap: '<path d="M12 3l2 3 4-1 0 4 3 2-3 3 0 4-4-1-2 3-2-3-4 1 0-4-3-3 3-2 0-4 4 1z" fill="#9aa39e"/><circle cx="12" cy="11.6" r="3" fill="#efe7cf"/>', herb: '<path d="M12 21C12 12 7 10 4 5c6 0 9 4 8 9 0-6 3-9 8-10-1 6-4 9-8 10z" fill="#6f9a58"/>', berry: '<circle cx="8" cy="14" r="4.4" fill="#b3243b"/><circle cx="15.5" cy="15" r="4.4" fill="#c93a4e"/><path d="M8 10c1-4 4-6 8-6-1 3-4 4-6 4" fill="#6f9a58"/>', bottle: '<rect x="6.5" y="8" width="11" height="13" rx="3.4" fill="#5d8a92"/><rect x="9.5" y="3" width="5" height="5" fill="#8c9690"/><path d="M6.5 14h11"/>', band: '<rect x="3" y="8" width="18" height="8.4" rx="4" transform="rotate(-28 12 12)" fill="#ecd2ac"/><path d="M10 12.8l4-2.2M10.8 15l4-2.2"/>', med: '<rect x="3" y="7" width="18" height="13" rx="2" fill="#f4efe0"/><path d="M9 7V4h6v3"/><path d="M12 10v7M8.5 13.5h7" stroke="#b23a2c" stroke-width="3"/>',
  food: '<path d="M7 3v8a2.4 2.4 0 005 0V3M9.5 12v9M17 3c-3 2-3 7 0 9v9" fill="none"/>', water: '<path d="M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z" fill="#6fa3b8"/>', fuel: '<path d="M12 2c1 5 6 6 6 12a6 6 0 01-12 0c0-3 2-4 3-6 1 1 1 2 2 3 1-3 0-6 1-9z" fill="#e39a32"/>', lamp: '<path d="M3 9h9l5-3v12l-5-3H3z" fill="#8c9690"/><path d="M19 9l3-1M19 12h3M19 15l3 1"/>', photo: '<rect x="3.5" y="3" width="17" height="18" fill="#f4efe0"/><rect x="6" y="5.5" width="12" height="10" fill="#8fa19f"/><path d="M6 15l4-5 3 3 2-2 3 4" fill="#5b7a62"/>', pistol: '<path d="M2 7h19v4H11l-1 3H8l-2 6H2l2-9H2z" fill="#4b5557"/>', blade: '<path d="M3 21l4-4M5 15l4 4M8 16L19 3c2 3 1 7-3 10l-5 5z" fill="#cfd6d2"/>'
};
const ic = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`, BAG = [['wood', 'Odun'], ['scrap', 'Hurda'], ['herb', 'Ot'], ['berry', 'Yemek', 1], ['bottle', 'Matara', 2], ['band', 'Bandaj', 3], ['med', 'Kit', 4]], GA = [['food', 'Tokluk', () => st.food], ['water', 'Su', () => st.water], ['fuel', 'Yakıt', () => st.fuel]];
$('#vit').innerHTML = `<div id="face"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" class="r0"/><circle cx="50" cy="50" r="44" class="r1" pathLength="100"/></svg><i></i></div><div id="bars"><p><span id="hum">İnsanlık</span><b id="humN"></b></p><u class="hp"><s></s><b></b></u><u class="sta"><b></b></u><div id="ga">${GA.map(g => `<span id="g-${g[0]}" title="${g[1]}">${ic(g[0])}<u><b></b></u></span>`).join('')}</div></div>`;
$('#bag').innerHTML = BAG.map(b => `<button id="u-${b[0]}" title="${b[1]}"${b[2] ? '' : ' tabindex="-1" class="mat"'}>${ic(b[0])}<b></b>${b[2] ? `<kbd>${b[2]}</kbd>` : ''}<em>${b[1]}</em></button>`).join('');
$('#gun').innerHTML = `${ic('pistol')}<b></b><em></em>`; $('#lamp').innerHTML = `${ic('lamp')}<b></b>`; $('#jr').innerHTML = `${ic('photo')}<b></b>`;
BAG.forEach(b => { if (b[2]) $('#u-' + b[0]).onclick = e => { use(b[0]); e.currentTarget.blur(); }; });
const old = {}; let uiT = 0, hpLag = 100;
function pop(id, v) { const e = $('#u-' + id); if (old[id] !== undefined && v > old[id]) { e.classList.remove('up'); void e.offsetWidth; e.classList.add('up'); } old[id] = v; }
function ui(dt) {
  if (sayT > 0 && (sayT -= dt) <= 0) $('#say').style.opacity = 0;
  const a = $('#ask'); if (near && mode === 'play' && P.alive && !P.grab) { tmp.set(near.x, W.floor(near.x, near.z) + 2.1, near.z).project(cam); a.style.display = 'block'; a.style.left = clamp((tmp.x + 1) / 2 * innerWidth, 130, innerWidth - 130) + 'px'; a.style.top = clamp((1 - tmp.y) / 2 * innerHeight, 110, innerHeight - 60) + 'px'; a.children[1].textContent = askLabel(near); a.children[2].style.width = near.hold ? clamp(holdT / near.hold, 0, 1) * 100 + '%' : 0; } else a.style.display = 'none';
  hpLag = lerp(hpLag, st.hp, 1 - Math.exp(-(st.hp < hpLag ? 2.2 : 12) * dt)); const gr = $('#grab'); gr.style.display = P.grab ? 'block' : 'none'; if (P.grab) gr.lastElementChild.firstElementChild.style.width = clamp(P.grab.n / P.grab.need, 0, 1) * 100 + '%';
  if ((uiT -= dt) > 0) return; uiT = .06;
  const h = 100 - st.mut, k = power(); $('#face .r1').style.strokeDasharray = `${clamp(h, 0, 100)} 100`; $('#vit').style.setProperty('--sick', clamp((st.mut - 40) / 60, 0, 1)); $('#humN').textContent = `%${Math.max(0, Math.round(h))}`; $('#hum').textContent = arena ? 'Prova' : k > .25 ? 'İnsanlık, güçlü' : 'İnsanlık'; $('#vit').classList.toggle('bad', h < 35);
  $('#bars .hp b').style.width = clamp(st.hp, 0, 100) + '%'; $('#bars .hp s').style.width = clamp(hpLag, 0, 100) + '%'; $('#bars .hp').classList.toggle('low', st.hp < 30); $('#bars .sta b').style.width = clamp(st.sta, 0, 100) + '%'; $('#bars .sta').classList.toggle('low', st.sta < 18);
  $('#ga').style.display = arena ? 'none' : ''; GA.forEach(g => { const e = $('#g-' + g[0]), v = clamp(g[2](), 0, 100); e.lastElementChild.firstElementChild.style.width = v + '%'; e.classList.toggle('low', v < 25); });
  BAG.forEach(b => { const v = st[b[0]], e = $('#u-' + b[0]); e.style.display = v > 0 ? '' : 'none'; e.querySelector('b').textContent = v; pop(b[0], v); });
  const g = $('#gun'), pi = st.pistol && !arena; g.style.display = ''; if (g.dataset.k !== (pi ? 'p' : 'b')) { g.dataset.k = pi ? 'p' : 'b'; g.firstElementChild.outerHTML = ic(pi ? 'pistol' : 'blade'); } g.children[1].textContent = pi ? (P.rel > 0 ? '…' : st.mag) : 'Pala'; g.classList.toggle('bio', !!(pi && st.useBio && st.bio)); if (pi && st.useBio && st.bio) g.children[1].textContent = st.bio; g.children[2].textContent = pi && st.useBio && st.bio ? 'biyo' : pi ? `/ ${st.ammo}` : st.dmg > 1 ? 'bilenmiş' : ''; g.classList.toggle('low', !!pi && st.mag < 3);
  $('#bN').style.display = pi ? '' : 'none'; $('#jr').style.display = st.mem.length ? '' : 'none'; $('#jr b').textContent = `${st.mem.length}/5`; $('#lamp').style.display = W.spot ? '' : 'none'; $('#lamp b').textContent = W.lampOn === false ? 'Kapalı' : 'Açık';
  { const B = muts.find(m => m.w === W && m.kind === 4 && !(m.dead >= 0) && m.st === 'chase'), e = $('#boss'); e.style.display = B ? 'block' : 'none'; if (B) e.lastElementChild.firstElementChild.style.width = clamp(B.hp / KIND[4].hp, 0, 1) * 100 + '%'; }
  const T0 = arena ? .3 : st.time, an = (clamp(T0, 0, 1) * 180 - 90) * Math.PI / 180; $('#day span').textContent = arena ? `Dalga ${arena.n}` : `${st.day}. ${st.raid ? 'gece' : 'gün'}`; $('#sun').setAttribute('transform', `translate(${40 + Math.sin(an) * 30} ${34 - Math.cos(an) * 26})`); $('#sun circle').setAttribute('fill', T0 > .7 ? '#dfe6e4' : T0 > .52 ? '#e8803a' : '#f2c23c'); $('#sky').setAttribute('fill', T0 > .75 ? '#2c3f4a' : T0 > .52 ? '#d99a6a' : '#bcd3d0');
  const r = $('#raid'); r.style.display = st.raid ? 'block' : 'none'; if (st.raid) r.textContent = st.raid > .05 ? `Baskın, sabaha ${Math.ceil(st.raid)} sn` : 'İçeridekileri temizle';
  const [s, q] = goal(); if ($('#goal span').textContent !== s) { $('#goal span').textContent = s; const e = $('#goal'); e.classList.remove('up'); void e.offsetWidth; e.classList.add('up'); } const ar = $('#arrow'); if (q) { const d = Math.atan2(q[0] - P.x, q[1] - P.z) - yaw; ar.style.visibility = ''; ar.style.transform = `rotate(${180 - d * 180 / Math.PI}deg)`; } else ar.style.visibility = 'hidden';
}
/* the face in the corner is the hero's own model, drawn once */
function portrait() { try { const h = hero.head.getWorldPosition(new V3()), a = P.dir + .35, asp = cam.aspect, f = cam.fov; frozen = { cam: { at: [h.x, h.y, h.z], yaw: a * 180 / Math.PI, pitch: 4, d: 2, fov: 19 } }; ink.ss = 1; cam.aspect = 1; ink.size(200, 200, 1); tick(0); $('#face i').style.backgroundImage = `url(${cv.toDataURL('image/png')})`; frozen = null; ink.ss = 0; cam.aspect = asp; cam.fov = f; resize(); } catch (e) { frozen = null; ink.ss = 0; resize(); } }

/* ---- camera ---- */
const look = new V3(), eye = new V3();
function camera(dt, snap) {
  let d, p, tx, ty, tz, y = yaw, fov = 30;
  if (frozen && frozen.cam) { const c = frozen.cam; d = c.d; p = rad(c.pitch); y = rad(c.yaw);[tx, ty, tz] = c.at; fov = c.fov || 30; snap = true; }
  else if (mode === 'title') { const n = innerWidth < 620; d = n ? 11.5 : 8.6; p = rad(8); y = rad(17 + Math.sin(t * .22) * 4); const o = n ? 0 : -1.25 * Math.min(1.25, innerWidth / innerHeight / 1.4); tx = P.x + Math.cos(y) * o; tz = P.z - Math.sin(y) * o; ty = n ? 2.3 : 1.75; fov = 34; snap = true; }
  else { yaw = turn(yaw, yawT, 1 - Math.exp(-9 * dt)); y = yaw; const sm = innerWidth < innerHeight ? 1.28 : 1; d = W.camD * zoom * sm * (1 - .07 * (P.gd || 0)); const ring = W === shelter || W === floor2 || W === floor3; p = rad(ring ? 43 : 39); const k = ring ? .62 : 1; tx = P.x * k; tz = P.z * k; ty = P.y + (W === shelter ? .5 : 1.1); }
  tmp.set(tx, ty, tz); snap ? look.copy(tmp) : look.lerp(tmp, 1 - Math.exp(-7 * dt)); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  eye.set(look.x + Math.sin(y) * Math.cos(p) * d, look.y + Math.sin(p) * d, look.z + Math.cos(y) * Math.cos(p) * d); cam.position.copy(eye); if (shake > 0) { shake = Math.max(0, shake - dt * 1.3); cam.position.x += Math.sin(t * 71) * shake * .3; cam.position.y += Math.sin(t * 93) * shake * .3; } if (kickX || kickZ) { cam.position.x += kickX * .8; cam.position.z += kickZ * .8; kickX *= Math.exp(-14 * dt); kickZ *= Math.exp(-14 * dt); } cam.lookAt(look);
  if (W === rural) { rural.sun.position.set(look.x - 13, 24, look.z + 15); rural.sun.target.position.set(look.x, 0, look.z); }
  ink.u.far.value = Math.max(58, d * 2.6); ink.u.fogC.value.copy(W.fogView); W.cutaway && W.cutaway(y); if (W === rural) seeThrough(dt, d); if (urban()) cutCity(dt);
}
// anything between the camera and the hero gets out of the way
function seeThrough(dt, camD) {
  const ex = cam.position.x, ez = cam.position.z, ey = cam.position.y, dx = P.x - ex, dz = P.z - ez, L2 = dx * dx + dz * dz, menu = mode === 'title' || (frozen && !frozen.see);
  for (const q of rural.trees) {
    if (q.fall) { if (q.fall < 1) { q.fall = Math.min(1, q.fall + dt * (.3 + q.fall * 2.2)); q.g.rotation.x = q.fall * 1.5; if (q.fall >= 1) { shake = .25; snd.bang(); q.gone = 0; } } else if ((q.gone += dt) > 2.5) q.g.visible = false; continue; }
    if (q.sh > 0) { q.sh -= dt; q.g.rotation.z = Math.sin(t * 50) * .02 * q.sh / .3; }
    if (!frozen && !menu) { q.g.visible = true; continue; } // play: the shader window does the work
    const u = ((q.x - ex) * dx + (q.z - ez) * dz) / L2; let hide = false; if (frozen) { const ax = frozen.cam.at[0] - ex, az = frozen.cam.at[2] - ez, v = ((q.x - ex) * ax + (q.z - ez) * az) / (ax * ax + az * az), D = hyp(q.x - ex - ax * v, q.z - ez - az * v); hide = v > -.4 && v < .93 && D < frozen.cam.d * .3 * Math.max(.25, v) + 1.8; } else if (u > -.35 && u < 1.03) { const w = clamp(u, 0, 1); hide = hyp(q.x - ex - dx * w, q.z - ez - dz * w) < 2.6; } q.g.visible = !hide;
  }
  // cut the house open when inside, or when it stands in the line of sight
  let cut = !menu && inHouse(); if (!menu && !cut) { const [HX, HZ] = RURAL.house; for (let i = 1; i < 16 && !cut; i++) { const u = 1 - i / 40, x = ex + dx * u, z = ez + dz * u, y = lerp(ey, P.y + 1, u); if (x > HX - 4.4 && x < HX + 6.9 && z > HZ - 6.2 && z < HZ + 3 && y < 6.5 && y > 1.2) cut = true; } } if (frozen && frozen.cut) cut = true; rural.house.cut(cut);
}

/* ---- loop ---- */
let slow = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame); let dt = Math.min(.05, (now - last) / 1000 || .016); const real = now - last; last = now; if (window.PZ.manual) return;
  if (!frozen && !document.hidden && real < 200) { slow = lerp(slow, real, .04); fpsNow = 1000 / Math.max(1, slow); if (++frames > 50 && slow > 34 && ink.quality > .8) { ink.quality *= .9; frames = 0; resize(); } }
  tick(dt);
}
function tick(dt) {
  const raw = dt; if (stop > 0) { stop -= dt; dt *= .04; } else if (slowmo > 0) { slowmo -= dt; dt *= .3; } focus = lerp(focus, slowmo > 0 ? 1 : 0, 1 - Math.exp(-12 * raw)); t += dt;
  if (!frozen) { if (mode === 'play') { if (P.alive) { stepPlayer(dt); arena ? stepArena(dt) : (stepLife(dt), stepEerie(dt)); stepGun(dt); } for (const m of muts) if (m.w === W) stepMut(m, dt); } if (mode !== 'panel' || !P.alive) poseHero(dt); if (W === shelter) poseDeniz(dt); }
  if (mode === 'title' && !frozen) { hero.head.rotation.y = Math.sin(t * .5) * .25; }
    stepTrail(dt); fx(dt); stepDrops(dt); lampAt(); if (W === rural && !frozen && mode !== 'title') { tmp.set(P.x, P.y + 1, P.z); const vd = -tmq.copy(tmp).applyMatrix4(cam.matrixWorldInverse).z; tmp.project(cam); HOLE.value.set((tmp.x + 1) / 2 * ink.col.width, (tmp.y + 1) / 2 * ink.col.height, 3.1 / (vd * Math.tan(cam.fov * Math.PI / 360)) * ink.col.height / 2, vd); } else HOLE.value.w = 0;
  W.update(dt, t, mode === 'title' && !frozen ? .3 : st.time, st); camera(raw); if (frozen && urban()) W.update(0, t, st.time, st); hurt = Math.max(0, hurt - dt * 2.4);
  ink.u.hurt.value = hurt * .75; ink.u.sick.value = mode === 'title' ? 0 : clamp((st.mut - 60) / 40, 0, 1); ink.u.time.value = t; ink.u.focus.value = focus; ink.u.vig.value = W === shelter ? .5 : .24; if (hum) hum.gain.value = lerp(hum.gain.value, W === shelter && st.fuel > 0 && !mute && mode !== 'title' ? .055 : 0, .05);
  ui(dt); if (!PZ.blind) ink.render(W.scene, cam);
}
function resize() { const w = innerWidth, h = innerHeight; cam.aspect = w / h; cam.updateProjectionMatrix(); ink.size(w, h, Math.min(devicePixelRatio || 1, 2)); }

function begin(s) {
  arena = null; P.grab = null; P.queue = false; P.atk = null; P.roll = 0; P.vx = P.vz = 0;
  audio(); ac && ac.resume && ac.resume(); st = Object.assign(fresh(), s || {}); st.raid = 0; P.alive = true; P.sp = 0; P.charge = 0; P.aim = false; P.rel = 0; childT = 0; if (childO) childO.visible = false; mouse.down = false; yaw = yawT = rad(45); applyDoors(); clearMuts(shelter); clearMuts(city); clearMuts(district); populate(); lootDone(); syncDistrict(); syncDeniz(); shelter.chains.visible = !st.b2; if (st.time > .9) st.time = .5; if (!s) for (const o of rural.things) { if (o.type !== 'tree' && o.done) { o.done = false; if (o.g) { o.g.visible = true; if (o.g.fruit) o.g.fruit.visible = true; } } }
  document.body.classList.remove('menu'); $('#title').style.display = 'none'; $('#hud').classList.remove('off');
  if (s) { go(shelter, 3.6, 3.2, rad(200)); say(`${st.day}. gün`, 2); } else { go(rural, RURAL.wreck[0] + 3.1, RURAL.wreck[1] + .6, rad(110)); say('Neredeyim? Adım neydi?', 5); save(); } mode = 'play'; camera(0, true); setTimeout(() => { mode = 'play'; }, 0);
}

/* ---- controls ---- */
addEventListener('keydown', e => {
  if (mode === 'title') return; const c = e.code; if (e.target.tagName === 'TEXTAREA' && c !== 'Escape') return; if (c === 'KeyB' && !e.repeat) { e.preventDefault(); return noteBox(); } if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c) && mode === 'play') e.preventDefault(); if (e.repeat) return; if (c === 'KeyE' && struggle()) return; keys[c] = true;
  if (c === 'Space') dodge(); if (c === 'KeyF') kick(); if (c === 'KeyT') reload(); if (c === 'KeyC') setAim(!P.aim); if (c === 'KeyG') swapAmmo(); if (c === 'KeyL' && W.spot) { W.lampOn = W.lampOn === false; snd.click(); } if (c === 'KeyJ' && mode === 'play') journal(); if (c === 'KeyQ') yawT += Math.PI / 4; if (c === 'KeyR') yawT -= Math.PI / 4; if (c === 'KeyM') { mute = !mute; say(mute ? 'Ses kapalı' : 'Ses açık', 1); } if (c === 'KeyH') { hidden = !hidden; $('#hud').classList.toggle('off', hidden); }
  if (/^Digit[1-4]$/.test(c)) use(['berry', 'bottle', 'band', 'med'][c[5] - 1]); if (c === 'Escape') { if (mode === 'play' && P.alive) panel('Mola', '<p>Oyun duraklatıldı. Her sabah otomatik kaydedilir.</p>', [['Devam et', () => 1], ['Not bırak', () => { noteBox(); return false; }], ['Baştan başla', () => { arena ? startArena() : begin(null); }], ['Ana menü', () => { location.reload(); return false; }]]); else if (mode === 'panel' && P.alive) { $('#panel').style.display = 'none'; mode = 'play'; } }
});
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = false; P.charge = 0; });
const cv = $('#c'), touchOn = () => document.body.classList.add('t');
const press = () => { if (mode !== 'play' || !P.alive) return; if (struggle()) return; if (P.aim) return shoot(); mouse.down = true; P.charge = 0; }, release = () => { if (!mouse.down) return; mouse.down = false; const h = P.charge > CHARGE; P.charge = 0; if (mode !== 'play' || !P.alive) return; if (P.atk || P.roll > 0) { P.queue = h ? 'heavy' : true; return; } strike(h ? 'heavy' : 'light'); };
const point = e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = 1 - e.clientY / innerHeight * 2; }; let touchT = -9e9;
cv.addEventListener('pointermove', point); cv.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { touchT = performance.now(); touchOn(); } });
// mouse events, not pointer events: with the right button held, a left press sends no second pointerdown
const byTouch = () => performance.now() - touchT < 900;
cv.addEventListener('mousedown', e => { if (byTouch()) return; e.preventDefault(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); point(e); if (e.button === 0) press(); if (e.button === 2) st.pistol && !arena ? setAim(true) : kick(); });
addEventListener('mouseup', e => { if (byTouch()) return; if (e.button === 2) setAim(false); if (e.button === 0) release(); }); cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { if (mode === 'play') zoom = clamp(zoom * (1 + Math.sign(e.deltaY) * .08), .38, 1.35); }, { passive: true }); addEventListener('resize', () => ink && resize());
{ const s = $('#stick'), k = s.firstElementChild; let id = null; const mv = e => { if (e.pointerId !== id) return; const b = s.getBoundingClientRect(); let x = (e.clientX - b.left - b.width / 2) / 46, y = (e.clientY - b.top - b.height / 2) / 46; const l = hyp(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = y; joy.on = true; k.style.transform = `translate(${x * 34}px,${y * 34}px)`; }, up = e => { if (e.pointerId !== id) return; id = null; joy.x = joy.y = 0; joy.on = false; k.style.transform = ''; }; s.addEventListener('pointerdown', e => { id = e.pointerId; s.setPointerCapture(id); mv(e); }); s.addEventListener('pointermove', mv); s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up); $('#bA').addEventListener('pointerdown', press); for (const n of ['pointerup', 'pointercancel']) $('#bA').addEventListener(n, release); $('#bE').addEventListener('pointerdown', () => { if (!struggle()) keys.KeyE = true; }); for (const n of ['pointerup', 'pointercancel']) $('#bE').addEventListener(n, () => keys.KeyE = false); $('#bD').addEventListener('pointerdown', dodge); $('#bK').addEventListener('pointerdown', kick); $('#bN').addEventListener('pointerdown', () => setAim(!P.aim)); $('#lamp').onclick = e => { if (W.spot) W.lampOn = W.lampOn === false; e.currentTarget.blur(); }; $('#gun').onclick = swapAmmo; $('#nb').onclick = e => { e.currentTarget.blur(); noteBox(); }; $('#jr').onclick = e => { e.currentTarget.blur(); if (mode === 'play') journal(); }; $('#bR').addEventListener('pointerdown', () => yawT += Math.PI / 4); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touchOn(); }, true); }

/* ---- boot ---- */
window.PZ = {
  manual: false, blind: false, get st() { return st; }, P, muts, tick, T, spawn, act, poseMut, startArena, begAct, kick, dodge, noteBox, notes, get arena() { return arena; }, go: (n, x, z, d = 0) => go({ rural, city, floor2, district, floor3 }[n] || shelter, x, z, d), get W() { return W; }, get mode() { return mode; }, get rural() { return rural; }, get shelter() { return shelter; }, get city() { return city; }, get floor2() { return floor2; }, get district() { return district; }, get floor3() { return floor3; }, popDistrict, syncDistrict, popCity, shoot, setAim, showChild, syncDeniz, lootDone, remember, begin, keys, strike, sleep, get ink() { return ink; },
  // still picture for concept art: PZ.still({place, hero:[x,z,deg], cam:{at,yaw,pitch,d,fov}, w, h, set})
  still(o) { PZ.manual = true; frozen = null; go({ rural, city, floor2, district, floor3 }[o.place] || shelter, o.hero[0], o.hero[1], rad(o.hero[2])); Object.assign(st, o.set || {}); mode = 'play'; P.sp = o.sp || 0; P.ph = o.ph || 0; P.atk = o.atk || null; P.charge = o.charge || 0; P.roll = o.roll || 0; P.gd = o.gd || 0; for (const j of hero.joints) j.userData.q = null; poseHero(9); o.pose && o.pose(hero); frozen = { cam: o.cam, cut: o.cut, see: false }; for (let i = 0; i < 40; i++) W.update(.05, t += .05, st.time, st); o.muts && o.muts.forEach(f => f()); ink.ss = 1.7; cam.aspect = o.w / o.h; cam.updateProjectionMatrix(); ink.size(o.w, o.h, 1); tick(0); return cv; },
  live() { PZ.manual = false; frozen = null; ink.ss = 0; resize(); }
};
async function boot() {
  try { await Promise.race([Promise.all([document.fonts.load('700 40px "Amatic SC"', 'PATİENT'), document.fonts.load('700 40px "Barlow Condensed"', 'DİKKATŞĞ')]), new Promise(r => setTimeout(r, 2500))]); } catch (e) { }
  await new Promise(r => setTimeout(r, 30));
  try { ink = new InkRenderer(cv); } catch (e) { $('#new').textContent = 'WebGL açılamadı'; return; }
  makeTextures(); makeMaterials(); makeCharMaterial(); cam = new THREE.PerspectiveCamera(30, 1, 1, 160); rural = makeRural(); addBridge(rural); shelter = makeShelter(); city = makeCity(); floor2 = makeFloor2(); district = makeDistrict(); floor3 = makeFloor3(); makeSoldier(); shelter.things.push({ type: 'core', x: Math.sin(rad(45)) * 3.1, z: Math.cos(rad(45)) * 3.1, r: 1.35, hold: .28 }); hero = makeHero();
  makeTrail();
  go(rural, 2.6, 5.1, rad(22)); resize(); portrait(); const b = $('#new'); b.textContent = 'Yeni oyun'; b.onclick = () => begin(null); $('#arena').onclick = startArena; $('#arena').style.display = ''; const s = load(); if (s && s.seen && s.seen.in) { $('#cont').style.display = ''; $('#cont').onclick = () => begin(s); }
  requestAnimationFrame(n => { last = n; frame(n); }); window.PZ.ready = true;
}
boot();
}
