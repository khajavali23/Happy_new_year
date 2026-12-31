/* The Last Second: sound. Synthesised in the browser. On by default; only the visitor turns it off.
   Browsers keep audio locked until the first touch, click or key, so it starts on that. */
(function (W) {
  'use strict';
  let ctx, out, pad, low, noise, on = true, tone0 = 180, missed = 0;
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  function start() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC(); out = ctx.createDynamicsCompressor(); const master = ctx.createGain(); master.gain.value = .8; out.connect(master).connect(ctx.destination);
    pad = ctx.createGain(); pad.gain.value = .11; low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 180;
    [[73.42, 1], [73.8, 1], [110, .6], [146.8, .35], [220.6, .16]].forEach(([f, v]) => { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; a.gain.value = v * .3; o.connect(a).connect(low); o.start(); });
    low.connect(pad).connect(out);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  const tone = (f, v, len, type, when = 0) => { const t = ctx.currentTime + when, o = ctx.createOscillator(), a = ctx.createGain(); o.type = type || 'sine'; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .008); a.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(a).connect(out); o.start(t); o.stop(t + len + .05); };
  const hiss = (f, q, v, len, to) => { const t = ctx.currentTime, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), a = ctx.createGain(); s.buffer = noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + len); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(a).connect(out); s.start(t); s.stop(t + len); };
  let lastChime = 0;
  W.sound = {
    get on() { return on; },                                       // what the visitor wants
    get live() { return on && !!ctx && ctx.state === 'running'; }, // what can be heard now
    unlock() { // call from a user gesture
      if (!on || (!ctx && !start())) return; low.frequency.value = tone0;
      if (ctx.state !== 'running') ctx.resume().then(() => { if (missed && performance.now() - missed < 2500) W.sound.burst(); missed = 0; }).catch(() => {});
    },
    set(v) { on = v; if (on) W.sound.unlock(); else if (ctx) ctx.suspend(); },
    pause(v) { if (ctx && on) { if (v) ctx.suspend(); else ctx.resume().catch(() => {}); } },
    mood(v, s = 2) { tone0 = v; if (ctx) low.frequency.setTargetAtTime(v, ctx.currentTime, s / 3); },
    tick(n) { if (W.sound.live) { hiss(3200 + n * 60, 9, .5, .05); tone(1150 + n * 22, .05, .06, 'square'); } },
    burst() { if (on && !W.sound.live) missed = performance.now(); if (W.sound.live) { hiss(300, .7, .5, 2.2, 5000); [146.8, 220, 293.7, 440].forEach((f, i) => tone(f, .12, 4, 'sine', i * .05)); } },
    midnight() { if (W.sound.live) [73.4, 110, 146.8, 185, 293.7].forEach((f, i) => tone(f, .3 / (1 + i * .5), 7 - i * .7)); },
    shatter() { if (W.sound.live) { hiss(5200, .5, .9, .9, 1500); for (let i = 0; i < 16; i++) tone(1800 + Math.random() * 4200, .035, .35 + Math.random() * .5, 'triangle', Math.random() * .5); } },
    chime(i, v = .07) { if (!W.sound.live || ctx.currentTime - lastChime < .035) return; lastChime = ctx.currentTime; const f = 293.66 * Math.pow(2, SCALE[((i % 11) + 11) % 11] / 12); tone(f, v, 2.2); tone(f * 2.004, v * .4, 1.3); tone(f * 3.01, v * .15, .7); },
    flutter() { if (W.sound.live) for (let i = 0; i < 4; i++) { const v = .1 * (1 - i * .2); setTimeout(() => { if (W.sound.live) hiss(700 + Math.random() * 500, .8, v, .11, 300); }, i * 75 + Math.random() * 25); } },
    whistle() { if (W.sound.live) hiss(700, 14, .16, .6, 2600); },
    pop(big) { if (!W.sound.live) return; const t = ctx.currentTime, o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.setValueAtTime(big ? 120 : 150, t); o.frequency.exponentialRampToValueAtTime(42, t + .3); a.gain.setValueAtTime(big ? .4 : .26, t); a.gain.exponentialRampToValueAtTime(.0001, t + .5); o.connect(a).connect(out); o.start(t); o.stop(t + .55); hiss(1500, .6, big ? .3 : .2, .9, 5200); },
    drop(v = .1) { if (!W.sound.live) return; const t = ctx.currentTime, o = ctx.createOscillator(), a = ctx.createGain(), f = 520 + Math.random() * 260; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.1, t + .09); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + .01); a.gain.exponentialRampToValueAtTime(.0001, t + .35); o.connect(a).connect(out); o.start(t); o.stop(t + .4); },
    dawn() { if (W.sound.live) [146.8, 220, 293.7, 370, 440, 587.3, 740].forEach((f, i) => tone(f, .085, 9, 'sine', i * .42)); }
  };
})(window.WISH);
