/* The Last Second: the flock. The 365 days of 2027 take off as birds, follow the visitor, then land.
   Every bird watches its neighbours (keep apart, fly the same way, stay together) and chases a point that moves
   along a path, or the visitor's hand. The stages only draw S.bp (position, how much it is flying) and S.bv (velocity, wings). */
(function (W) {
  'use strict';
  const S = W.state, N = 365, P = S.bp, V = S.bv, mode = new Uint8Array(N), go = new Float32Array(N), age = new Float32Array(N); // mode 0 resting, 1 flying, 2 landing
  const H = new Float32Array(N * 4), ax = new Float32Array(N), ay = new Float32Array(N), az = new Float32Array(N), nx = new Float32Array(N), ny = new Float32Array(N), nz = new Float32Array(N), cx = new Float32Array(N), cy = new Float32Array(N), cz = new Float32Array(N), cn = new Uint16Array(N);
  for (let i = 0; i < H.length; i++) H[i] = Math.random();
  const LOG = 150, trail = new Float32Array(LOG * 3); let head = 0, t = 0, follow = 0, home = null, goal = null, landT = -1, skim = 0;
  const F = W.flock = {
    time: 0, get landing() { return landT >= 0; }, get flying() { let n = 0; for (let i = 0; i < N; i++) if (mode[i]) n++; return n; },
    start(rest) { // rest(i) -> [x, y] of a piece in the number
      home = rest; goal = null; landT = -1; t = F.time = 0; follow = 0; S.flock = true; P.fill(0); V.fill(0); mode.fill(0);
      for (let i = 0; i < N; i++) go[i] = .9 + (i / N) * 1.5 + H[i * 4] * .5; const c = rest(180); for (let k = 0; k < LOG; k++) { trail[k * 3] = c[0]; trail[k * 3 + 1] = c[1] + 1.5; trail[k * 3 + 2] = 1; }
    },
    land(where, spread = 2.1) { // where(i) -> [x, y, z]
      goal = where; landT = 0; for (let i = 0; i < N; i++) { if (!mode[i] && where !== home && t < 3.2) lift(i); go[i] = (i / N) * spread + H[i * 4 + 1] * .35; }
    },
    stop() { S.flock = false; P.fill(0); V.fill(0); mode.fill(0); },
    step(dt, o) { // o: tall, hand [x, y] or null, fast (hand speed), splash(x, z, strength)
      t += dt; F.time = t; if (landT >= 0) landT += dt; const tall = o.tall, sx = tall ? 1.9 : 4.3, near = S.cam.z * .34;
      if (landT < 0) for (let i = 0; i < N; i++) if (!mode[i] && t > go[i]) lift(i);
      /* the point they chase */
      follow += ((o.hand ? 1 : 0) - follow) * (1 - Math.exp(-3 * dt));
      let gx = Math.sin(t * .95 - .6) * sx, gy = (tall ? .8 : .55) + Math.sin(t * 1.27 + .4) * (tall ? 2.8 : 1.35), gz = -.8 + Math.cos(t * .95) * 2.6;
      if (o.hand) { F.hx = o.hand[0]; F.hy = Math.max(o.hand[1], S.ground + 1); } if (follow > .01) { gx += (F.hx - gx) * follow; gy += (F.hy - gy) * follow; gz += (.6 - gz) * follow; }
      if (landT >= 0) { gx *= .3; gy = tall ? 1.6 : .8; gz = near; } // one last sweep towards the visitor
      head = (head + 1) % LOG; trail[head * 3] = gx; trail[head * 3 + 1] = gy; trail[head * 3 + 2] = gz;
      /* neighbours */
      ax.fill(0); ay.fill(0); az.fill(0); nx.fill(0); ny.fill(0); nz.fill(0); cx.fill(0); cy.fill(0); cz.fill(0); cn.fill(0);
      const R2 = 1.2, sep = tall ? .3 : .27;
      for (let i = 0; i < N; i++) { if (mode[i] !== 1) continue; const a = i * 4, x = P[a], y = P[a + 1], z = P[a + 2];
        for (let j = i + 1; j < N; j++) { if (mode[j] !== 1) continue; const b = j * 4, dx = x - P[b], dy = y - P[b + 1], dz = z - P[b + 2], d = dx * dx + dy * dy + dz * dz; if (d > R2) continue;
          if (d < sep) { const f = (1 - d / sep) * 15 / Math.sqrt(d + .002); ax[i] += dx * f; ay[i] += dy * f; az[i] += dz * f; ax[j] -= dx * f; ay[j] -= dy * f; az[j] -= dz * f; }
          nx[i] += V[b]; ny[i] += V[b + 1]; nz[i] += V[b + 2]; nx[j] += V[a]; ny[j] += V[a + 1]; nz[j] += V[a + 2]; cx[i] -= dx; cy[i] -= dy; cz[i] -= dz; cx[j] += dx; cy[j] += dy; cz[j] += dz; cn[i]++; cn[j]++; } }
      let active = 0, lowest = -1; const fps = Math.min(LOG - 2, .8 / Math.max(dt, .006)), max = tall ? 8.5 : 9.5;
      for (let i = 0; i < N; i++) {
        const k = i * 4; if (!mode[i]) continue; active++; age[i] += dt;
        if (mode[i] === 1 && landT > go[i] + .55) { mode[i] = 2; age[i] = 0; }
        if (mode[i] === 1) {
          const lag = trail.length / 3, q = ((head - Math.floor(H[k + 2] * fps) + lag * 2) % lag) * 3, w = t * (.5 + H[k] * .7) + H[k + 1] * 6.283, r = (tall ? .8 : 1.25) * (.35 + H[k + 3]);
          const tx = trail[q] + Math.cos(w) * r * 1.5, ty = trail[q + 1] + Math.sin(w * 1.3) * r * .8, tz = trail[q + 2] + Math.sin(w) * r * 1.2;
          let x = tx - P[k], y = ty - P[k + 1], z = tz - P[k + 2]; const d = Math.hypot(x, y, z) || 1, pull = Math.min(d, 3) * (6 + follow * 3.5) / d; x *= pull; y *= pull; z *= pull;
          if (cn[i]) { const c = 1 / cn[i]; x += (nx[i] * c - V[k]) * 2.2 + cx[i] * c * 2; y += (ny[i] * c - V[k + 1]) * 2.2 + cy[i] * c * 2; z += (nz[i] * c - V[k + 2]) * 2.2 + cz[i] * c * 2; }
          if (o.hand && o.fast > 9) { const ex = P[k] - o.hand[0], ey = P[k + 1] - o.hand[1], e = Math.hypot(ex, ey) + .1; if (e < 3) { const f = (3 - e) * Math.min(o.fast - 9, 14) * 1.7 / e; x += ex * f; y += ey * f; z += (H[k] - .4) * f * 3; } } // startled
          const edge = (tall ? 3.3 : 7.6) - Math.abs(P[k]), top = (tall ? 5.6 : 3.7) - P[k + 1]; if (edge < 0) x += edge * 9 * Math.sign(P[k]); if (top < 0) y += top * 9; // stay in the picture
          const low = S.ground + .55 - P[k + 1]; if (low > -.7) y += (low + .7) * 26;
          V[k] += (x + ax[i]) * dt; V[k + 1] += (y + ay[i]) * dt; V[k + 2] += (z + az[i]) * dt;
          const s = Math.hypot(V[k], V[k + 1], V[k + 2]) || 1, lim = s > max ? max / s : s < 2.6 ? 1 + (2.6 / s - 1) * Math.min(1, dt * 6) : 1; V[k] *= lim; V[k + 1] *= lim; V[k + 2] *= lim;
          V[k + 3] = Math.min(1, V[k + 3] + dt * 2.6); if (P[k + 1] < S.ground + .75) lowest = k;
        } else {
          const g = goal(i), x = g[0] - P[k], y = g[1] - P[k + 1], z = (g[2] || 0) - P[k + 2], d = Math.hypot(x, y, z);
          V[k] += (x * 13 - V[k] * 6.6) * dt; V[k + 1] += (y * 13 - V[k + 1] * 6.6) * dt; V[k + 2] += (z * 13 - V[k + 2] * 6.6) * dt;
          const fold = d < .8 || age[i] > 2.2; V[k + 3] = Math.max(0, V[k + 3] - (fold ? dt * 3.2 : 0));
          if (V[k + 3] <= 0 && (d < .12 || age[i] > 2.8)) { P[k + 3] = Math.max(0, P[k + 3] - dt * 4); if (!P[k + 3]) { mode[i] = 0; V[k] = V[k + 1] = V[k + 2] = 0; if (i % 9 === 0) W.sound.chime(i, .045); } }
        }
        P[k] += V[k] * dt; P[k + 1] += V[k + 1] * dt; P[k + 2] = Math.min(P[k + 2] + V[k + 2] * dt, S.cam.z * .6);
      }
      if (lowest >= 0 && t - skim > .3) { skim = t; o.splash(P[lowest], P[lowest + 2], .45); } // a wing touches the water
      if (landT > 0 && !active) { F.stop(); return true; } return false;
    }
  };
  function lift(i) { const k = i * 4, h = home(i); mode[i] = 1; age[i] = 0; P[k] = h[0]; P[k + 1] = h[1]; P[k + 2] = 0; P[k + 3] = 1; V[k] = (H[k] - .5) * 2; V[k + 1] = 1.6 + H[k + 1] * 2.2; V[k + 2] = 1 + H[k + 2] * 2.4; V[k + 3] = 0; if (i % 24 === 0) W.sound.flutter(); }
})(window.WISH);
