/* The Last Second: the shared state. story.js writes it, the stages read it. */
(function (W) {
  'use strict';
  W.state = {
    t: 0, calm: false,
    px: 0, py: 0, wx: 0, wy: 0, vx: 0, vy: 0,                 // pointer: screen (-1..1), world, velocity
    lx: 0, ly: 0, lz: 1, light: 0, hold: 0,                   // the living light
    pA: 0, pB: 0, pMix: 0, pK: 3, pTurb: .25, pDrag: 1.6, swell: .12, vis: .004, pAlpha: 1, burst: 0, // particles
    clock: 0, clockFade: 1, crack: 0, crackGlow: 0, tau: 0, hand: 0, sec: 45, tremble: 0,
    year: 0, six: true, seven: 0, water: 0, ground: -2.3, at: [[0, 0], [0, 0], [0, 0], [0, 0]],
    rel: new Float32Array(365).fill(-1), ix: new Float32Array(365), iy: new Float32Array(365), // days of 2026 let go
    lit: new Float32Array(365), hot: new Float32Array(365),                                       // days of 2027 lit
    spell: 0, nameAt: new Float32Array(1460), nameTo: new Float32Array(1460), mine: -1,             // a name made of days; the visitor's own day
    flock: false, bp: new Float32Array(1460), bv: new Float32Array(1460), hide: 0, tremor: 0,      // the days as birds
    rip: new Float32Array(40),                                                                     // rings on the water
    dawn: 0, sunX: 0, sunY: -.1, rays: 0, expo: 1.1, flash: 0, shake: 0,
    cam: { x: 0, y: 0, z: 9, ly: 0, sway: .5, roll: 0 }
  };
})(window.WISH);
