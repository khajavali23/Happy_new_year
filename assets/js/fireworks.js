/* The Last Second: fireworks over the finished year. A light canvas above the stage, so both stages share it.
   It draws only while something is burning. */
(function (W) {
  'use strict';
  const MAX = 1000, COLOURS = [[255, 214, 140], [255, 138, 128], [140, 214, 255], [190, 160, 255], [150, 255, 196], [255, 170, 225]];
  const c = document.querySelector('#fire'), g = c && c.getContext('2d'), R = Math.random;
  let rockets = [], sparks = [], glows = [], w = 0, h = 0, dirty = false, turn = 0;
  function size() { if (w === window.innerWidth && h === window.innerHeight) return; w = window.innerWidth; h = window.innerHeight; const k = Math.min(window.devicePixelRatio || 1, 1.5); c.width = Math.round(w * k); c.height = Math.round(h * k); g.setTransform(k, 0, 0, k, 0, 0); g.lineCap = 'round'; }
  function burst(r) {
    const unit = Math.min(w, h), n = Math.min(r.big ? 170 : 120, MAX - sparks.length), pw = unit * (r.big ? 1.05 : .9), kind = r.kind; W.sound.pop(r.big);
    glows.push({ x: r.x, y: r.y, r: pw * .42, t: 0, col: r.col });
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2; let vx, vy;
      if (kind === 2) { vx = Math.pow(Math.sin(a), 3) * .95; vy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17; } // a heart
      else if (kind === 1 && i % 3) { vx = Math.cos(a); vy = Math.sin(a) * .42; } // a ring around a small core
      else { const s = Math.sqrt(R()) * (kind === 1 ? .4 : 1); vx = Math.cos(a) * s; vy = Math.sin(a) * s; }
      sparks.push({ x: r.x, y: r.y, vx: vx * pw, vy: vy * pw, t: 0, life: 1.3 + R() * .8, col: i % 5 ? r.col : [255, 246, 224], s: 2 + R() * 1.6 });
    }
  }
  W.fire = {
    get busy() { return rockets.length + sparks.length + glows.length > 0; },
    launch(x, y, o = {}) { // to a point on the screen, in pixels
      if (!g || rockets.length > 7) return false; size(); const from = Math.max(y + 60, h * (o.from || .56));
      rockets.push({ x0: x + (R() - .5) * w * .12, y0: from, x1: x, y1: y, x, y: from, t: 0, len: .55 + R() * .2, big: o.big, kind: o.kind === undefined ? turn % 3 : o.kind, col: COLOURS[turn % COLOURS.length] }); turn++; W.sound.whistle(); return true;
    },
    step(dt) {
      if (!g || !W.fire.busy) { if (dirty) { g.clearRect(0, 0, w, h); dirty = false; } return; }
      size(); g.clearRect(0, 0, w, h); dirty = true; g.globalCompositeOperation = 'lighter';
      rockets = rockets.filter((r) => { r.t += dt / r.len; const e = 1 - Math.pow(1 - Math.min(r.t, 1), 2), x = r.x0 + (r.x1 - r.x0) * e, y = r.y0 + (r.y1 - r.y0) * e;
        g.strokeStyle = 'rgba(255,236,196,.9)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(r.x - (x - r.x) * 2, r.y - (y - r.y) * 2); g.lineTo(x, y); g.stroke(); r.x = x; r.y = y; if (r.t < 1) return true; burst(r); return false; });
      glows = glows.filter((b) => { b.t += dt / .5; if (b.t >= 1) return false; const f = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r); f.addColorStop(0, `rgba(${b.col},${.5 * (1 - b.t)})`); f.addColorStop(1, `rgba(${b.col},0)`); g.fillStyle = f; g.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2); return true; });
      const drag = Math.exp(-1.9 * dt);
      sparks = sparks.filter((p) => { p.t += dt; if (p.t >= p.life) return false; p.vx *= drag; p.vy = p.vy * drag + 60 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        const k = 1 - p.t / p.life, a = k > .35 ? 1 : k / .35 * (.55 + R() * .45); g.strokeStyle = `rgba(${p.col},${a})`; g.lineWidth = p.s * (.5 + k * .8); g.beginPath(); g.moveTo(p.x - p.vx * .1, p.y - p.vy * .1); g.lineTo(p.x + .1, p.y); g.stroke(); return true; });
    },
    stop() { rockets = []; sparks = []; glows = []; }
  };
})(window.WISH);
