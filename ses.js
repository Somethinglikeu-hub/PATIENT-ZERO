// PATIENT ZERO demo: recorded sounds and voices. If a file is missing, the small synth in game.js plays instead.
'use strict';
window.SES = (() => {
  const FX = 'boom chop death1 death2 door growl1 growl2 hit1 hit2 hurt1 hurt2 roar shield shot shriek1 shriek2 slam1 slam2 step1 step2 step3 swing'.split(' '), LOOPS = ['forest', 'bunker', 'drone', 'heli'];
  let ac = null, out, fx, vox, amb, wet, ana, wave, mute = false, duck = 1, cur = []; const buf = {}, wait = {}, last = {}, loops = {};
  // the files can come down while the title screen is up; decoding has to wait for the first click
  const raw = {}, bytes = n => raw[n] || (raw[n] = fetch(`sesler/${n}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(e => { delete raw[n]; throw e; }));
  const load = n => buf[n] ? Promise.resolve(buf[n]) : wait[n] || (wait[n] = bytes(n).then(b => { delete raw[n]; return b; }).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then(b => buf[n] = tune(n, b)).catch(() => { delete wait[n]; return null; }));
  // recordings come in very different strengths and some start late: measure once, even them out
  function tune(n, b) { const a = b.getChannelData(0), H = b.sampleRate * .02 | 0, e = []; let m = 1e-4; for (let i = 0; i + H <= a.length; i += H) { let s = 0; for (let j = 0; j < H; j += 2) s += a[i + j] ** 2; const v = Math.sqrt(s / H * 2); e.push(v); if (v > m) m = v; } const L = LOOPS.includes(n.slice(3)), want = n === 'fx/heli' ? .13 : L ? .085 : n.startsWith('fx/') ? .27 : .22; b.k = Math.max(.15, Math.min(n.startsWith('fx/') ? 7 : 2.6, want / m)); b.off = L || !n.startsWith('fx/') || n === 'fx/crash' ? 0 : Math.max(0, e.findIndex(v => v > m * .16) * .02 - .015); return b; }
  function init(a) {
    if (ac || !a) return; ac = a; const c = ac.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 5; c.attack.value = .003; c.release.value = .16; out = ac.createGain(); out.connect(c); c.connect(ac.destination);
    const g = v => { const q = ac.createGain(); q.gain.value = v; q.connect(out); return q; }; fx = g(.9); vox = g(1.25); amb = g(1); ana = ac.createAnalyser(); ana.fftSize = 512; wave = new Uint8Array(512); vox.connect(ana);
    const n = ac.sampleRate * 1.5 | 0, ir = ac.createBuffer(2, n, ac.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); } const v = ac.createConvolver(); v.buffer = ir; wet = ac.createGain(); wet.gain.value = .5; wet.connect(v); v.connect(out);
    FX.forEach(q => load('fx/' + q)); LOOPS.forEach(q => load('fx/' + q));
  }
  /* o: v volume, r speed, j random speed, pan, at delay, echo, cut low-pass, len, gap: do not repeat within this many seconds */
  function play(n, o = {}) {
    if (!ac || mute) return !!ac; const b = buf[n.includes('/') ? n : 'fx/' + n]; if (!b) return false; const now = ac.currentTime; if (o.gap && now - (last[n] || -9) < o.gap) return true; last[n] = now;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = (o.r || 1) * (1 + (Math.random() - .5) * 2 * (o.j === undefined ? .07 : o.j)); g.gain.value = (o.v === undefined ? 1 : o.v) * (b.k || 1); let e = s; const link = q => { e.connect(q); e = q; };
    if (o.cut) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.cut; link(f); } if (o.radio) { const f = ac.createBiquadFilter(), h = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 480; h.type = 'lowpass'; h.frequency.value = 2900; link(f); link(h); }
    if (o.pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-.85, Math.min(.85, o.pan)); link(p); } link(g); g.connect(o.bus || fx); if (o.echo) { const w = ac.createGain(); w.gain.value = o.echo; g.connect(w); w.connect(wet); }
    const t = now + (o.at || 0); s.start(t, b.off || 0); if (o.len) { g.gain.setValueAtTime(g.gain.value, t + o.len - .08); g.gain.linearRampToValueAtTime(0, t + o.len); s.stop(t + o.len); } if (o.own) o.own.push({ s, g }); return true;
  }
  const any = (...a) => a[Math.random() * a.length | 0];
  const id = q => `${window.LANG === 'tr' ? 'tr' : 'en'}/${q}`, KID = 1.13;
  // a line that is still on its way is said as soon as it lands, if that is not too late
  const voice = (q, o = {}) => { if (ac && !mute && !buf[id(q)]) { const t = ac.currentTime; load(id(q)).then(b => b && ac.currentTime - t < 1.2 && say(q, o)); return true; } return say(q, o); }, say = (q, o = {}) => play(id(q), Object.assign({ j: 0, bus: vox, own: cur, r: q[0] === 'K' ? KID : 1, radio: q[0] === 'A' }, o));
  function quiet() { for (const q of cur) { try { q.g.gain.cancelScheduledValues(0); q.g.gain.setTargetAtTime(0, ac.currentTime, .06); q.s.stop(ac.currentTime + .4); } catch (e) { } } cur = []; }
  function level() { if (!ac || mute) return 0; ana.getByteTimeDomainData(wave); let s = 0; for (const v of wave) s += (v - 128) ** 2; return Math.min(1, Math.sqrt(s / wave.length) / 26); }
  /* background loops overlap their own ends, so there is no seam */
  function bed(want, dt) {
    if (!ac) return; const lv = level(); duck += ((lv > .06 ? .45 : 1) - duck) * Math.min(1, dt * 4); amb.gain.value = duck;
    for (const n of LOOPS) { const b = buf['fx/' + n], v = mute ? 0 : want[n] || 0; let L = loops[n]; if (!b || (!L && v <= 0)) continue; if (!L) { L = loops[n] = { g: ac.createGain(), v: 0, next: 0 }; L.g.gain.value = 0; L.g.connect(amb); } L.v += (v - L.v) * Math.min(1, dt * 1.4); L.g.gain.value = L.v; if (v <= 0 && L.v < .004) { continue; }
      if (ac.currentTime > L.next - .25) { const X = Math.min(1.8, b.duration * .2), t = Math.max(ac.currentTime + .02, L.next), s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(b.k, t + X); g.gain.setValueAtTime(b.k, t + b.duration - X); g.gain.linearRampToValueAtTime(0, t + b.duration); s.connect(g); g.connect(L.g); s.start(t); L.next = t + b.duration - X; } }
  }
  return { init, play, voice, quiet, level, bed, any, load, async prefetch(L) { const q = L.map(n => /^[A-Z]\d/.test(n) ? id(n) : 'fx/' + n).filter(n => !buf[n] && !wait[n]), run = async () => { while (q.length) { const n = q.shift(); if (!buf[n] && !wait[n]) try { await bytes(n); } catch (e) { } } }; await Promise.all([run(), run(), run(), run()]); }, FX, LOOPS, preload: L => ac ? Promise.all(L.map(q => load(/^[A-Z]\d/.test(q) ? id(q) : 'fx/' + q))) : null, dur: q => { const b = buf[id(q)]; return b ? b.duration / (q[0] === 'K' ? KID : 1) : 0; }, set mute(v) { mute = v; if (v) quiet(); }, get ready() { return !!buf['fx/hit1']; }, get ac() { return ac; }, buf };
})();
