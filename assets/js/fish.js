/* The Last Second: the koi under the water. They wander, come to a touch, and now and then one leaps.
   Both stages draw them from W.fish.pos and W.fish.dir. */
(function (W) {
  'use strict';
  const N = 16, S = W.state, pos = new Float32Array(N * 4), dir = new Float32Array(N * 4), list = [];
  let seed = 77, key = '', call = null, wait = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let V = null; // the pond as the final camera sees it: z, height above the water, half width per unit of distance
  const wide = (d) => d * V.half;
  function fill() {
    list.length = 0;
    for (let i = 0; i < N; i++) { const d = V.h * (4 + 6.5 * ((i + .5) / N)), s = rnd() < .5 ? 1 : -1; list.push({ x: (rnd() * 1.8 - .9) * wide(d), d, a: s > 0 ? rnd() * .6 - .3 : Math.PI + rnd() * .6 - .3, v: .5 + rnd() * .4, ph: rnd() * 9, dep: .09 + rnd() * .2, size: (.46 + rnd() * .26) * V.h, w: rnd() * 9, jump: -1, high: 0 }); }
  }
  const leap = (f) => { f.jump = 0; f.high = V.h * (.5 + rnd() * .25); };
  W.fish = {
    n: N, pos, dir, get leaping() { return list.some((f) => f.jump >= 0); },
    call(x, z) { if (V) call = { x, d: V.z - z, t: 0, leapt: S.calm }; }, // a touch on the water
    step(dt, cam, aspect, splash) {
      const k = [cam.z, cam.y, S.ground, aspect].map((v) => v.toFixed(2)).join(); if (k !== key) { key = k; V = { z: cam.z, h: cam.y - S.ground, half: Math.tan(Math.PI / 9) * aspect }; fill(); }
      if (call && (call.t += dt) > 5) call = null;
      if (!S.calm && (wait -= dt) < 0) { wait = 4 + rnd() * 4; const c = list.filter((f) => f.d > V.h * 5 && f.d < V.h * 9 && Math.abs(f.x) < wide(f.d) * .75 && f.jump < 0); if (c.length) leap(c[Math.floor(rnd() * c.length)]); }
      list.forEach((f, i) => {
        let tx = Math.cos(f.a), td = Math.sin(f.a) * .55, fast = 1; f.w += dt; // mostly across the view, so they are seen from the side
        const turn = Math.sin(f.w * .5 + i) * .5; tx += -Math.sin(f.a) * turn; td += Math.cos(f.a) * turn * .5;
        const e = wide(f.d), lo = V.h * 3.9, hi = V.h * 11; if (Math.abs(f.x) > e * .95) tx -= Math.sign(f.x) * 2.2; if (f.d < lo) td += 1.6; if (f.d > hi) td -= 1.6;
        if (call) { const dx = call.x - f.x, dd = call.d - f.d, l = Math.hypot(dx, dd) || 1; if (l > f.size * 1.1) { tx += dx / l * 2.4; td += dd / l * 2.4; fast = 2.1; } if (!call.leapt && call.t > .9 && l < V.h * 2.5 && f.jump < 0) { call.leapt = true; leap(f); } }
        for (const o of list) if (o !== f) { const dx = f.x - o.x, dd = f.d - o.d, q = dx * dx + dd * dd, r = f.size * 1.1; if (q < r * r && q > 0) { const l = Math.sqrt(q); tx += dx / l * (1 - l / r) * 2; td += dd / l * (1 - l / r) * 2; } }
        let da = Math.atan2(td, tx) - f.a; da = Math.atan2(Math.sin(da), Math.cos(da)); if (f.jump < 0) f.a += Math.max(-1.9 * dt, Math.min(1.9 * dt, da * dt * 1.8));
        const sp = f.v * V.h * .62 * (S.calm ? .5 : 1) * (f.jump >= 0 ? 3 : fast), dy0 = -f.dep * V.h; f.x += Math.cos(f.a) * sp * dt; f.d += Math.sin(f.a) * sp * dt; f.ph += dt * (4 + 5 * sp / V.h);
        let y = dy0 + Math.sin(f.w * .8) * .03 * V.h, vy = 0;
        if (f.jump >= 0) { const was = y + (f.high - dy0) * 4 * f.jump * (1 - f.jump); f.jump += dt / 1.25; const j = Math.min(f.jump, 1), now = y + (f.high - dy0) * 4 * j * (1 - j); vy = (f.high - dy0) * 4 * (1 - 2 * j) / 1.25; if ((was < 0) !== (now < 0)) splash(f.x, V.z - f.d, now < 0); y = now; if (f.jump >= 1) f.jump = -1; }
        vy *= .6; const l = Math.hypot(sp, vy) || 1; pos.set([f.x, S.ground + y, V.z - f.d, f.ph], i * 4); dir.set([Math.cos(f.a) * sp / l, vy / l, -Math.sin(f.a) * sp / l, f.size], i * 4);
      });
    }
  };
})(window.WISH);
