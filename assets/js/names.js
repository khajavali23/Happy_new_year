/* The Last Second: names. A link ending in #for=Sara makes the wish Sara's; #for=Sara&from=Anil also says who sent it.
   The part after # never leaves the browser: it is not sent to the server that hosts the page. */
(function (W) {
  'use strict';
  const S = W.state, MAX = 24;
  const clean = (v) => Array.from(String(v || '').normalize('NFC').replace(/[\u0000-\u001f\u007f<>\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, MAX).join('').trim();
  const area = W.shards['7'].map((ps) => ps.reduce((sum, p) => { let a = 0; for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; a += p[i] * p[j + 1] - p[j] * p[i + 1]; } return sum + Math.abs(a) / 2; }, 0));
  const local = () => !/^https?:$/.test(location.protocol) || /^(localhost|127\.|\[::1\]|0\.0\.0\.0)/.test(location.host);

  /* Finds a place in the name for each of the 365 pieces: draw the text, then spread 365 points evenly over the ink. */
  function shape(name, tall) {
    const N = 365, PX = 26, box = tall ? [7.9, 5, 1.7] : [15, 3.9, .1], c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
    const font = (s) => `700 ${s}px "Instrument Sans", "Helvetica Neue", Arial, sans-serif`, words = name.split(' ');
    let best = null; g.font = font(100);
    for (let cut = 0; cut < 2 ** Math.min(words.length - 1, 6); cut++) { // every way of breaking it into lines
      const lines = [words[0]]; for (let i = 1; i < words.length; i++) (cut >> (i - 1)) & 1 ? lines.push(words[i]) : lines[lines.length - 1] += ' ' + words[i];
      const ms = lines.map((l) => g.measureText(l)), w = Math.max(...ms.map((m) => m.width)) / 100 + .08, up = ms[0].actualBoundingBoxAscent / 100, dn = ms[ms.length - 1].actualBoundingBoxDescent / 100, h = up + dn + (lines.length - 1) * 1.02 + .08;
      const k = Math.min(box[0] / w, box[1] / h); if (!best || k > best.k) best = { k, lines, up, dn };
    }
    const size = best.k * PX, n = best.lines.length; c.width = Math.ceil(box[0] * PX) + 8; c.height = Math.ceil(box[1] * PX) + 8;
    g.font = font(size); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = size * .045; g.fillStyle = g.strokeStyle = '#fff';
    best.lines.forEach((l, i) => { const y = c.height / 2 + ((best.up - best.dn - (n - 1) * 1.02) / 2 + i * 1.02) * size; g.fillText(l, c.width / 2, y); g.strokeText(l, c.width / 2, y); });
    const d = g.getImageData(0, 0, c.width, c.height).data, ink = []; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 110) ink.push((i / 4) % c.width, Math.floor(i / 4 / c.width));
    const m = ink.length / 2; if (m < 60) return null;
    const px = new Float32Array(N), py = new Float32Array(N), sx = new Float32Array(N), sy = new Float32Array(N), cnt = new Float32Array(N);
    for (let i = 0; i < N; i++) { const k = Math.floor((i + .5) / N * m) * 2; px[i] = ink[k] + (i % 7) * .05; py[i] = ink[k + 1] + (i % 5) * .05; }
    for (let r = 0; r < 14; r++) {
      sx.fill(0); sy.fill(0); cnt.fill(0);
      for (let i = 0; i < m; i++) { const x = ink[i * 2], y = ink[i * 2 + 1]; let b = 0, e = 1e9; for (let k = 0; k < N; k++) { const u = px[k] - x, v = py[k] - y, q = u * u + v * v; if (q < e) { e = q; b = k; } } sx[b] += x; sy[b] += y; cnt[b]++; }
      for (let k = 0; k < N; k++) if (cnt[k]) { px[k] = sx[k] / cnt[k]; py[k] = sy[k] / cnt[k]; }
    }
    const out = new Float32Array(N * 4), order = Array.from({ length: N }, (_, i) => i).sort((a, b) => px[a] - px[b]); // the year writes from left to right
    order.forEach((k, i) => { out[i * 4] = (px[k] - c.width / 2) / PX; out[i * 4 + 1] = (c.height / 2 - py[k]) / PX + box[2]; out[i * 4 + 2] = 1 + (i % 3) * .03; out[i * 4 + 3] = Math.min(1.7, Math.sqrt(Math.max(cnt[k], 1) / PX / PX / area[i]) * .95); });
    return out;
  }

  const read = (k) => { try { return clean(new URLSearchParams(location.hash.slice(1)).get(k)); } catch (e) { return ''; } };
  const code = (v) => encodeURIComponent(clean(v)).replace(/[!'()*.]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
  let now = '', wide = null;
  W.names = {
    clean, max: MAX, local,
    to: read('for'), from: read('from'),
    link(name, by) {
      const site = document.querySelector('link[rel=canonical]').href, base = local() && !/your-domain\.example/i.test(site) ? site : location.href.split(/[?#]/)[0].replace(/index\.html$/, '');
      return `${base}#for=${code(name)}${clean(by) ? '&from=' + code(by) : ''}`;
    },
    message: (name, by) => `*${clean(name)}, this one is yours* ✨\n\nI have something for you for the New Year. Your name is hidden inside it.\n\nTurn the clock to midnight and see what happens. Keep your sound on.${clean(by) ? `\n\n– ${clean(by)}` : ''}\n\n${W.names.link(name, by)}`,
    aim(name, tall, jump) { // choose what the pieces will spell
      if (name === now && tall === wide) return !!now; const t = shape(name, tall); if (!t) return false;
      now = name; wide = tall; S.nameTo.set(t); if (jump || S.spell < .02) S.nameAt.set(t); return true;
    },
    turn(tall) { if (now && tall !== wide) W.names.aim(now, tall, true); },
    ease(k) { const a = S.nameAt, b = S.nameTo; for (let i = 0; i < a.length; i++) a[i] += (b[i] - a[i]) * k; }
  };
})(window.WISH);
