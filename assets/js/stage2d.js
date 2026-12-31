/* The Last Second: Canvas 2D stage, used when WebGL is missing or lost.
   Same state, same pieces, same interactions, flatter light. */
(function (W) {
  'use strict';
  const S = W.state, TAU = Math.PI * 2, clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), ss = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  W.Stage2D = function (canvas) {
    const g = canvas.getContext('2d', { alpha: false }); if (!g) return null;
    let w, h, u, cx, cy, seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const prep = (list) => list.map((p) => { const a = p.polys.flat(); let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; } x /= a.length / 2; y /= a.length / 2; return { x, y, tone: p.tone || 0, r: [rnd(), rnd(), rnd(), rnd()], polys: p.polys.map((f) => f.map((v, i) => v - (i % 2 ? y : x))) }; });
    const num = (k) => prep(W.shards[k].map((p) => ({ polys: p }))), clock = prep(W.clockParts()), two = num('2'), zero = num('0'), six = num('6'), seven = num('7');
    const dots = Array.from({ length: 1100 }, () => ({ h: [rnd(), rnd(), rnd(), rnd()], x: 0, y: 0, vx: 0, vy: 0 }));
    const X = (x) => cx + x * u, Y = (y) => cy - y * u;
    function piece(p, ox, oy, x, y, a, s, fill) { const c = Math.cos(a) * s * u, n = Math.sin(a) * s * u; g.fillStyle = fill; g.beginPath(); for (const f of p.polys) { for (let i = 0; i < f.length; i += 2) { const px = X(ox + x) + f[i] * c - f[i + 1] * n, py = Y(oy + y) - (f[i] * n + f[i + 1] * c); i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); } g.fill(); }
    const rgb = (r, gg, b, a = 1) => `rgba(${r | 0},${gg | 0},${b | 0},${a})`;
    function target(m, h) {
      if (m === 0) { const a = h[0] * TAU, r = Math.sqrt(h[3]) * S.swell; return [S.lx + Math.cos(a) * r, S.ly + Math.sin(a) * r]; }
      if (m === 1) { const r = .5 + 9 * h[0], a = Math.floor(h[1] * 3) * 2.0944 + r * .52 + (h[2] - .5) * 1.4 + S.t * .5 / (.6 + .35 * r); return [Math.cos(a) * r, Math.sin(a) * r * .55]; }
      if (m === 2) { const r = 4.05 + 6 * h[0] ** 3, a = TAU * h[1] + S.t * .04; return [Math.cos(a) * r, Math.sin(a) * r]; }
      return [(h[0] - .5) * 34, S.ground + .2 + h[1] * 13];
    }
    function shimmer(gy, D) { // light on the waves, closer together towards the horizon
      for (let i = 0; i < 90; i++) { const a = (i * .61803) % 1, b = (i * .7548) % 1, y = gy + b * b * (h - gy), l = (.02 + .07 * b) * w, x = ((a + S.t * .006 * (i % 2 ? 1 : -1) + 2) % 1) * (w + l * 2) - l, k = .5 + .5 * Math.sin(S.t * 1.3 + i * 2.1); g.strokeStyle = rgb(120 + 135 * D, 150 + 40 * D, 210, (.05 + .2 * k) * (1 - b * .5) * S.water); g.lineWidth = Math.max(1, (1 + 2 * b) * h / 900); g.beginPath(); g.moveTo(x - l, y); g.quadraticCurveTo(x, y + Math.sin(S.t + i) * 5 * b, x + l, y); g.stroke(); } }
    const COAT = [['#f6e4d4', '#ff7a1c'], ['#ffa21f', '#ff7414'], ['#f6e4d4', '#e02a1c'], ['#23233a', '#ff8420']];
    function koi(under) {
      const F = W.fish, H = S.cam.y - S.ground, order = Array.from({ length: F.n }, (_, i) => i).sort((a, b) => F.pos[a * 4 + 2] - F.pos[b * 4 + 2]);
      for (const i of order) { const n = i * 4, k = S.cam.z / (S.cam.z - F.pos[n + 2]), up = F.pos[n + 1] - S.ground; if (up > 0 === under) continue;
        const x = X(F.pos[n] * k), y = Y(S.ground + H - (H - up) * k), s = F.dir[n + 3] * k * u, fx = F.dir[n] || .001, fy = F.dir[n + 1], len = Math.max(.45, Math.hypot(fx, fy)), c = COAT[i % 4], wag = Math.sin(F.pos[n + 3] - 3.6) * .07;
        g.save(); g.translate(x, y); g.scale(fx < 0 ? -1 : 1, 1); g.rotate(-Math.atan2(fy, Math.abs(fx))); g.scale(s * len, s); g.globalAlpha = under ? Math.max(.35, .8 + up * .5) : 1;
        g.fillStyle = c[1]; g.beginPath(); g.moveTo(-.26, wag * .5); g.quadraticCurveTo(-.4, -.1 + wag, -.54, -.16 + wag); g.lineTo(-.43, wag); g.lineTo(-.53, .14 + wag); g.quadraticCurveTo(-.4, .08 + wag, -.26, wag * .5); g.moveTo(.16, -.08); g.lineTo(.04, -.19); g.lineTo(-.18, -.05); g.fill();
        g.fillStyle = c[0]; g.beginPath(); g.moveTo(.5, 0); g.bezierCurveTo(.38, -.15, 0, -.16, -.3, -.025 + wag * .5); g.lineTo(-.3, .025 + wag * .5); g.bezierCurveTo(0, .15, .38, .13, .5, 0); g.fill();
        g.save(); g.clip(); g.fillStyle = c[1]; [[.3, -.05, .1], [.02, -.06, .13], [-.22, 0, .07]].forEach((q) => { g.beginPath(); g.ellipse(q[0] + (i % 3) * .03, q[1], q[2], q[2] * .7, 0, 0, TAU); g.fill(); }); g.restore();
        g.fillStyle = '#14101c'; g.beginPath(); g.arc(.41, -.022, .014, 0, TAU); g.fill(); g.restore(); }
      g.globalAlpha = 1;
    }
    const stage = {
      kind: 'canvas2d', count: dots.length, scale: 1, degrade() {}, dispose() {},
      resize() { const d = Math.min(window.devicePixelRatio || 1, 1.5); w = canvas.width = Math.round(window.innerWidth * d); h = canvas.height = Math.round(window.innerHeight * d); W.layout(w / h); stage.fit(); },
      fit() { u = h / 2 / (Math.tan(Math.PI / 9) * S.cam.z); cx = w / 2 - S.cam.x * u; cy = h / 2 + (S.cam.ly + (S.cam.y - S.cam.ly) * .1) * u; },
      toWorld(x, y) { return [((x + 1) / 2 * w - cx) / u, (cy - (1 - y) / 2 * h) / u]; },
      toScreen(x, y) { const k = window.innerWidth / w; return [X(x) * k, Y(y) * k]; },
      toWater(x, y) { const p = stage.toWorld(x, y); return p[1] < S.ground - .1 ? p : null; },
      pond(x, y) { const p = stage.toWater(x, y); if (!p) return null; const H = S.cam.y - S.ground, k = (S.ground + H - p[1]) / H; return [p[0] / k, S.cam.z - S.cam.z / k]; }, // the screen has no depth: work out how far away that water would be
      rings(x, z) { const H = S.cam.y - S.ground, k = S.cam.z / (S.cam.z - z); return [x * k, S.ground + H - H * k]; },
      under: (x, z) => [x, S.ground - .25 - Math.max(0, z + 4) * .12],
      render(dt) {
        stage.fit(); const D = S.dawn, gy = Y(S.ground);
        const sk = g.createLinearGradient(0, 0, 0, S.water > .5 ? gy : h); sk.addColorStop(0, rgb(5 + 25 * D, 8 + 8 * D, 18 + 62 * D)); sk.addColorStop(.6, rgb(7 + 118 * D, 11 + 34 * D, 24 + 104 * D)); sk.addColorStop(1, rgb(10 + 240 * D, 17 + 118 * D, 36 + 84 * D)); g.fillStyle = sk; g.fillRect(0, 0, w, h);
        if (D > .01) { const sx = X(S.sunX * S.cam.z), sy = gy - S.sunY * 20 * u, r = u * 12, sg = g.createRadialGradient(sx, sy, 0, sx, sy, r); sg.addColorStop(0, rgb(255, 246, 220, D)); sg.addColorStop(.05, rgb(255, 208, 130, D * .7)); sg.addColorStop(.3, rgb(255, 150, 70, D * .22)); sg.addColorStop(1, rgb(255, 120, 40, 0)); g.fillStyle = sg; g.fillRect(0, 0, w, h); }
        /* dust */
        const n = Math.min(dots.length, Math.ceil(dots.length * Math.min(1, S.vis * 3))), kd = Math.exp(-S.pDrag * dt); g.fillStyle = D > .5 ? '#ffd9a0' : '#c9dcff';
        for (let i = 0; i < n; i++) { const d = dots[i], a = target(S.pA, d.h), b = target(S.pB, d.h), tx = a[0] + (b[0] - a[0]) * S.pMix, ty = a[1] + (b[1] - a[1]) * S.pMix, dx = d.x - S.wx, dy = d.y - S.wy, f = S.calm ? 0 : Math.exp(-(dx * dx + dy * dy) * .6);
          d.vx += ((tx - d.x) * S.pK + (S.vx * 9 + dx * 5) * f) * dt; d.vy += ((ty - d.y) * S.pK + (S.vy * 9 + dy * 5) * f) * dt; d.vx *= kd; d.vy *= kd; if (S.burst) { const q = d.h[1] * TAU; d.vx += Math.cos(q) * S.burst * (.3 + d.h[3]); d.vy += Math.sin(q) * S.burst * (.3 + d.h[3]); } d.x += d.vx * dt; d.y += d.vy * dt;
          const z = (1.2 + 2.6 * d.h[2] ** 6) * h / 900; g.globalAlpha = (.5 + .5 * d.h[3]) * S.pAlpha; g.fillRect(X(d.x), Y(d.y), z, z); }
        g.globalAlpha = 1; S.burst = 0;
        /* clock */
        if (S.clock > .001 && S.clockFade > .01) { g.globalAlpha = S.clockFade; for (const p of clock) { const k = ss(0, 1, S.clock * 1.6 - p.r[0] * .6), ix = p.x, iy = p.y - 2.4, il = Math.hypot(ix, iy), t = Math.max(S.tau * 3.6 - il * .05, 0), v = (1.1 + 5.5 * Math.exp(-il * .55)) * (.45 + p.r[0]) * (1 - Math.exp(-.5 * t)) * 2, m = .75 + .5 * p.r[1]; const c = p.tone ? [150 * m, 165 * m, 190 * m] : [24 * m, 32 * m, 50 * m]; piece(p, 0, 0, p.x + ix * S.crack * .03 + ix / (il + .4) * v, p.y + iy * S.crack * .03 + iy / (il + .4) * v, t * (1 + 3 * p.r[2]) * (p.r[3] > .5 ? 1 : -1), k * (1 + t * .35 * p.r[1]), rgb(c[0] + 90 * S.crackGlow, c[1] + 120 * S.crackGlow, c[2] + 160 * S.crackGlow)); } g.globalAlpha = 1; }
        if (S.hand > .01) { const a = S.sec / 60 * TAU - S.tremble; g.strokeStyle = rgb(190, 220, 255, Math.min(1, S.hand)); g.lineWidth = Math.max(2, u * .05); g.beginPath(); g.moveTo(X(-Math.sin(a) * .6), Y(-Math.cos(a) * .6)); g.lineTo(X(Math.sin(a) * 3), Y(Math.cos(a) * 3)); g.stroke(); }
        /* water */
        if (S.water > .01) { const wg = g.createLinearGradient(0, gy, 0, h); wg.addColorStop(0, rgb(10 + 190 * D, 16 + 70 * D, 32 + 88 * D, S.water)); wg.addColorStop(.35, rgb(8 + 62 * D, 13 + 20 * D, 26 + 54 * D, S.water)); wg.addColorStop(1, rgb(4 + 14 * D, 7 + 5 * D, 14 + 30 * D, S.water)); g.fillStyle = wg; g.fillRect(0, gy, w, h - gy); }
        if (S.water > .5) { shimmer(gy, D); koi(true); }
        /* numerals */
        const gone = 1 - Math.max(clamp(S.spell * 2), S.hide); g.globalAlpha = gone; if (S.year > .001 && gone > .01) [two, zero, two].forEach((q, i) => q.forEach((p) => { const k = ss(0, 1, S.year * 1.6 - p.r[0] * .6), m = .7 + .6 * p.r[1]; piece(p, S.at[i][0], S.at[i][1], p.x + (1 - k) * (p.r[2] - .5) * 12, p.y + (1 - k) * (p.r[3] - .5) * 8, (1 - k) * 4, k, rgb((34 + 26 * D) * m, (42 + 14 * D) * m, (60 - 6 * D) * m)); }));
        g.globalAlpha = 1;
        if (S.six && S.year > .001) six.forEach((p, i) => { const k = ss(0, 1, S.year * 1.6 - p.r[0] * .6), a = S.rel[i] < 0 ? 0 : S.t - S.rel[i], m = .75 + .5 * p.r[1], e = 1 - Math.exp(-1.5 * a); if (a < 9) piece(p, S.at[3][0], S.at[3][1], p.x + (1 - k) * (p.r[2] - .5) * 12 + S.ix[i] * e, p.y + (1 - k) * (p.r[3] - .5) * 8 + S.iy[i] * e + a ** 1.9 * .22, a * 2 * p.r[2], k * (1 - ss(.5, 6, a) * .85) * (S.calm ? 1 - clamp(a) : 1), rgb(70 * m + 140 * ss(0, 2, a), 84 * m + 140 * ss(0, 2, a), 116 * m + 130 * ss(0, 2, a))); });
        if (S.seven > .001) seven.forEach((p, i) => { const q = clamp(S.seven * 3.2 - i / 365 * 2.2), k = 1 - (1 - q) ** 3, l = Math.min(i === S.mine ? 1.8 : 1, S.lit[i] * (i === S.mine ? 1.8 : 1) + S.hot[i] * .5), m = .7 + .6 * p.r[1], sx = S.sunX * S.cam.z - S.at[3][0], sy = S.ground - S.at[3][1] + 1, n = i * 4, fw = S.flock ? S.bp[n + 3] : 0, fg = S.flock ? S.bv[n + 3] : 0, e = ss(0, 1, S.spell * 1.9 - i / 365 * .7 - p.r[0] * .2), v = S.calm ? +(e > .5) : e, arc = S.calm ? 0 : Math.sin(Math.PI * e), x0 = S.calm ? p.x : sx + (p.x - sx) * k, y0 = S.calm ? p.y : sy + (p.y - sy) * k; if (fg > .97) return; const mx = (v, k) => v + (S.bp[n + k] - S.at[3][k] - v) * fw;
          piece(p, S.at[3][0], S.at[3][1], mx(x0 + (S.nameAt[n] - S.at[3][0] - x0) * v + arc * (p.r[1] - .5) * 2.4 + Math.sin(S.t * 57) * S.tremor * .035, 0), mx(y0 + (S.nameAt[n + 1] - S.at[3][1] - y0) * v + arc * ((p.r[2] - .5) * 2.4 + .7), 1), (S.calm ? 0 : (1 - k) * 5) + arc * (p.r[1] - .5) * 7, ss(0, .3, k) * (i === S.mine && S.spell < .02 ? 1 + .8 * S.lit[i] : 1) * (1 + (S.nameAt[n + 3] - 1) * v) * (S.calm ? Math.abs(e * 2 - 1) : 1) * (1 - fg), i === S.mine && S.lit[i] > .3 ? rgb(40, 110, 255) : rgb((150 + 40 * D) * m + 90 * l, 82 * m + 130 * l, 34 * m + 120 * l)); });
        if (S.flock) for (let i = 0; i < 365; i++) { const n = i * 4, a = S.bv[n + 3]; if (a < .03) continue; const f = Math.hypot(S.bv[n], S.bv[n + 1]) || 1, ux = S.bv[n] / f, uy = S.bv[n + 1] / f, hh = i * .61803 % 1, s = S.cam.z * .0165 * (.75 + .6 * hh) * a * u * (1 + S.bp[n + 2] / S.cam.z), wv = Math.sin(S.t * (10 + 5 * hh) + hh * 40) * .7, X0 = X(S.bp[n]), Y0 = Y(S.bp[n + 1]), pt = (x, y, z) => [X0 + (ux * y - uy * x * .75) * s, Y0 - (uy * y + ux * x * .75 + z) * s];
          g.fillStyle = i === S.mine ? '#286eff' : rgb(44 + 110 * hh, 18 + 40 * hh, 18 + 8 * hh); g.beginPath(); [[0, .6, 0], [.5, .2, wv * .5], [1.15, -.3, wv], [.45, 0, wv * .4], [.1, -.6, 0], [-.1, -.6, 0], [-.45, 0, wv * .4], [-1.15, -.3, wv], [-.5, .2, wv * .5]].forEach((q, j) => { const w2 = pt(...q); j ? g.lineTo(w2[0], w2[1]) : g.moveTo(w2[0], w2[1]); }); g.fill(); }
        /* rings on the water */
        for (let i = 0; i < 40; i += 4) { const a = S.t - S.rip[i + 2]; if (S.rip[i + 3] <= 0 || a > 4) continue; g.lineWidth = Math.max(1, u * .03); for (let k = 0; k < 3; k++) { const r = (a * 1.8 - k * .4) * u; if (r <= 0) continue; g.strokeStyle = rgb(190 + 65 * D, 210, 250 - 60 * D, .5 * Math.min(1, S.rip[i + 3]) * Math.exp(-a * 1.1) / (1 + k)); g.beginPath(); g.ellipse(X(S.rip[i]), Y(S.rip[i + 1]), r, r * .22, 0, 0, TAU); g.stroke(); } }
        if (S.water > .5 && W.fish.leaping) koi(false);
        /* the light */
        const li = S.light * (1 - D * .75); if (li > .01) { const x = X(S.lx), y = Y(S.ly), r = u * (.7 + S.hold * 2.4), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rgb(240, 247, 255, Math.min(1, li))); q.addColorStop(.08, rgb(170, 205, 255, .5 * Math.min(1, li))); q.addColorStop(1, rgb(90, 140, 255, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
        if (S.flash > .01) { g.fillStyle = rgb(225, 236, 255, Math.min(1, S.flash)); g.fillRect(0, 0, w, h); }
      }
    };
    stage.resize(); return stage;
  };
})(window.WISH);
