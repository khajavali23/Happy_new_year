/* The Last Second: the opening. In a quiet night a sparkler writes the old year, or the name in the link.
   The gold hangs there for a moment, then drifts together into one light. Its own canvas, emptied when it is over. */
(function (W) {
  'use strict';
  const R = Math.random, TAU = Math.PI * 2, clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), io = (k) => k * k * (3 - 2 * k);
  const GOLD = ['255,226,170', '255,190,96', '255,206,190'], START = .9, WRITE = 3, FALL = START + WRITE + 1.5;
  let c, g, w, h, t = 0, dots = [], sparks = [], sky = [], text = '', done = null, called = false, size = 1, pen = null, owed = 0;
  function aim() { // spread the dots evenly over the ink, in the order a hand would write them
    w = window.innerWidth; h = window.innerHeight; const d = Math.min(window.devicePixelRatio || 1, 1.5); c.width = Math.round(w * d); c.height = Math.round(h * d); g.setTransform(d, 0, 0, d, 0, 0); g.lineCap = 'round'; size = Math.max(1, Math.min(w, h) / 620);
    const k = document.createElement('canvas'), q = k.getContext('2d', { willReadFrequently: true }), tall = w < h * .9, lines = tall ? text.split(' ') : [text], font = (s) => `italic 600 ${s}px "Bodoni Moda", Didot, Georgia, serif`;
    q.font = font(100); const wide = Math.max(...lines.map((l) => q.measureText(l).width)) / 100, s = Math.min(w * .78 / wide, h * .5 / lines.length, h * .4), inks = []; let all = 0; k.width = w; k.height = h;
    lines.forEach((l, i) => { q.clearRect(0, 0, w, h); q.font = font(s); q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = q.strokeStyle = '#fff'; q.lineWidth = s * .014; const y = h * .44 + (i - (lines.length - 1) / 2) * s * .95; q.fillText(l, w / 2, y); q.strokeText(l, w / 2, y);
      const px = q.getImageData(0, 0, w, h).data, ink = [], back = /[\u0590-\u08ff]/.test(l) ? -1 : 1; for (let x = 0; x < w; x += 1.5) for (let y2 = 0; y2 < h; y2 += 1.5) if (px[((y2 | 0) * w + (x | 0)) * 4 + 3] > 128) ink.push([x, y2]); if (back < 0) ink.reverse(); inks.push(ink); all += ink.length; });
    if (!all) return false; const flat = inks.flat(); dots.forEach((o, i) => { const p = flat[Math.min(all - 1, Math.floor((i + R()) / dots.length * all))]; o.tx = p[0] + R() - .5; o.ty = p[1] + R() - .5; }); return true;
  }
  W.opening = {
    get on() { return !!done; }, get time() { return t; },
    start(words, then) {
      c = document.querySelector('#open'); g = c && c.getContext('2d'); if (!g) return false; text = words; t = 0; called = false; pen = null; sparks = []; owed = 0; const small = Math.min(window.innerWidth, window.innerHeight) < 700, n = small ? 1200 : 2000;
      dots = Array.from({ length: n }, (_, i) => ({ born: START + WRITE * i / n, late: R(), col: i % 3, tw: Math.floor(R() * 3), a: R() * TAU, ox: 0, oy: 0, tx: 0, ty: 0 })); sky = Array.from({ length: 90 }, () => [R(), R(), .5 + R() * 1.1, R() * TAU, .4 + R() * 1.2]);
      if (!aim()) return false; done = then; if (document.fonts && document.fonts.load) document.fonts.load('italic 600 100px "Bodoni Moda"', text).then(() => { if (done && t < START) aim(); }).catch(() => {}); return true;
    },
    stop() { if (!done) return; done = null; dots = []; sparks = []; c.width = c.height = 1; c.hidden = true; },
    step(dt, light, hand) { // light: where the gold ends, in pixels
      if (!done) return; t += dt; if (w !== window.innerWidth || h !== window.innerHeight) aim(); g.clearRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
      const out = 1 - clamp((t - FALL - .4) / 1), inn = clamp(t / 1.2), push = Math.min(w, h) * .11;
      for (const s of sky) { g.fillStyle = `rgba(205,220,255,${inn * out * (.35 + .3 * Math.sin(t * s[4] + s[3]))})`; g.fillRect(s[0] * w, s[1] * h, s[2] * size, s[2] * size); }
      const paths = GOLD.map(() => [new Path2D(), new Path2D(), new Path2D()]), fresh = new Path2D();
      for (const o of dots) {
        const age = t - o.born; if (age < 0) break; const e = 1 - Math.exp(-age * 5); let x = o.tx + Math.cos(o.a) * 9 * (1 - e) + Math.sin(t * .9 + o.a) * .7, y = o.ty + Math.sin(o.a) * 9 * (1 - e) + Math.cos(t * .8 + o.a) * .7;
        if (hand) { const dx = x + o.ox - hand[0], dy = y + o.oy - hand[1], l = Math.hypot(dx, dy) || 1; if (l < push) { const f = (1 - l / push) * 520 * dt; o.ox += dx / l * f; o.oy += dy / l * f; } } const dr = Math.exp(-2.6 * dt); o.ox *= dr; o.oy *= dr; x += o.ox; y += o.oy;
        const k = io(clamp((t - FALL - o.late * .5) / 1.3)); if (k >= 1) continue; if (k > 0) { const a = k * 1.5, dx = (x - light[0]) * (1 - k), dy = (y - light[1]) * (1 - k); x = light[0] + dx * Math.cos(a) - dy * Math.sin(a); y = light[1] + dx * Math.sin(a) + dy * Math.cos(a); }
        const p = age < .45 ? fresh : paths[o.col][o.tw]; p.moveTo(x, y); p.lineTo(x + .1, y);
      }
      const dot = (p, col, a) => { g.strokeStyle = `rgba(${col},${a * .13})`; g.lineWidth = 10 * size; g.stroke(p); g.strokeStyle = `rgba(${col},${a})`; g.lineWidth = 2.1 * size; g.stroke(p); };
      paths.forEach((ps, i) => ps.forEach((p, j) => dot(p, GOLD[i], .68 + .32 * Math.sin(t * (1.6 + j * .7) + j * 2.1 + i)))); dot(fresh, '255,248,226', 1);
      /* the sparkler */
      const i = Math.floor(clamp((t - START) / WRITE) * (dots.length - 1)), on = clamp((t - .35) / .4) * (1 - clamp((t - START - WRITE) / .5));
      if (on > 0) {
        const o = dots[i], to = [o.tx, o.ty]; if (!pen || Math.hypot(pen[0] - to[0], pen[1] - to[1]) > w * .4) pen = to.slice(); const m = 1 - Math.exp(-13 * dt); pen[0] += (to[0] - pen[0]) * Math.min(1, m * 2); pen[1] += (to[1] - pen[1]) * m;
        owed += dt * 300 * on; while (owed > 1) { owed--; const a = R() * TAU, v = (50 + 250 * R() * R()) * size; sparks.push({ x: pen[0], y: pen[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v - 25, t: 0, life: .25 + R() * .6 }); }
        const r = (62 + 9 * Math.sin(t * 41) + 6 * Math.sin(t * 67)) * size, f = g.createRadialGradient(pen[0], pen[1], 0, pen[0], pen[1], r); f.addColorStop(0, `rgba(255,250,235,${on})`); f.addColorStop(.09, `rgba(255,222,150,${.75 * on})`); f.addColorStop(.35, `rgba(255,160,70,${.16 * on})`); f.addColorStop(1, 'rgba(255,130,50,0)'); g.fillStyle = f; g.fillRect(pen[0] - r, pen[1] - r, r * 2, r * 2);
      }
      const hot = [new Path2D(), new Path2D()]; sparks = sparks.filter((p) => { p.t += dt; if (p.t > p.life) return false; const q = Math.exp(-2.4 * dt); p.vx *= q; p.vy = p.vy * q + 210 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const s = hot[p.t > p.life * .5 ? 1 : 0]; s.moveTo(p.x, p.y); s.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); return true; });
      g.lineWidth = 1.5 * size; g.strokeStyle = 'rgba(255,240,205,.95)'; g.stroke(hot[0]); g.strokeStyle = 'rgba(255,170,80,.6)'; g.stroke(hot[1]);
      if (t > FALL + .9 && !called) { called = true; done(); } if (t > FALL + 1.9) W.opening.stop();
    }
  };
})(window.WISH);
