/* The Last Second: the story.
   Acts: light -> universe -> clock -> shatter -> sweep -> dawn -> days
   The visitor causes every one of them. Each act also has a button that does the same thing. */
(function (W) {
  'use strict';
  const S = W.state, $ = (s) => document.querySelector(s), root = document.documentElement;
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), damp = (r, dt) => 1 - Math.exp(-r * dt);
  const plain = () => root.classList.remove('js');
  let stage, act = '', later = [], idle = 0, L = {}, down = false, touch = false, moved = 0, tauTo = 0, left = 365, freeing = false, dayAt = -1, litCount = 0, lastTick = 45, keyDir = 0, seen = false, prev = null;
  const NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dayName = W.dayName = (i) => { const d = new Date(Date.UTC(2027, 0, 1 + i)); return `${WEEK[d.getUTCDay()]} ${d.getUTCDate()} ${NAMES[d.getUTCMonth()]} 2027`; };

  /* ---------- composition for any screen ---------- */
  W.layout = function (a) {
    const t = Math.tan(Math.PI / 9), fit = (half, high) => Math.max(half / (t * a), high / t), tall = a < .9;
    S.at = tall ? [[-1.95, 2.3], [1.95, 2.3], [-1.95, -2.2], [1.95, -2.2]] : [-1.5, -.5, .5, 1.5].map((k) => [k * 3.84, 0]);
    S.ground = tall ? -4.45 : -2.25;
    L = { tall, open: { z: 9, y: 0, ly: 0 }, cosmos: { z: tall ? 17 : 14.5, y: 0, ly: 0 }, clock: { z: fit(4.15, 5.9), y: .2, ly: tall ? -1.1 : -1.5 },
      year: { z: tall ? fit(4.5, 8.6) : fit(8.9, 5.2), y: tall ? .6 : .3, ly: tall ? -2 : -1.25 } };
    L.dawn = { z: L.year.z * .985, y: tall ? -3.5 : -.55, ly: tall ? -3 : -1.62 };
    const s = S.at[3]; S.sunX = (s[0] - .95) / L.dawn.z; // behind the 7
    const f = { light: 'open', universe: 'cosmos', clock: 'clock', shatter: 'clock', sweep: 'year', dawn: 'dawn', days: 'dawn' }[act];
    W.names.turn(tall);
    if (f) { gsap.killTweensOf(S.cam); Object.assign(S.cam, L[f]); }
  };
  const fly = (k, d, ease = 'power2.inOut') => gsap.to(S.cam, Object.assign({ roll: 0 }, L[k], { overwrite: true, duration: S.calm ? .01 : d, ease }));
  const to = (o, d, ease = 'power2.inOut', delay = 0) => gsap.to(S, Object.assign({}, o, { overwrite: 'auto', duration: S.calm ? Math.min(d, .8) : d, ease, delay: S.calm ? Math.min(delay, .4) : delay }));
  const after = (d, fn) => { later.push(gsap.delayedCall(S.calm ? d * .75 : d, fn)); };

  /* ---------- words ---------- */
  const line = $('#line'), hint = $('#hint'), go = $('#go'), tag = $('#day'), count = $('#count'), end = $('#end');
  function say(text, note, o = {}) {
    gsap.killTweensOf([line, hint, '#line span']);
    gsap.to([line, hint], { opacity: 0, duration: line.textContent ? .45 : 0, onComplete() {
      line.className = o.name ? 'big named' : o.big ? 'big' : ''; if (o.name) line.style.setProperty('--n', Array.from(o.name).length); line.textContent = ''; hint.textContent = note || ''; hint.className = o.gift ? 'gift' : '';
      text.split(' ').forEach((w, i) => { if (i) line.append(' '); const s = document.createElement('span'); s.textContent = w; line.append(s); });
      if (o.name) { const s = document.createElement('span'); s.className = 'name'; s.dir = 'auto'; s.textContent = o.name; line.append(' ', s); }
      gsap.set(line, { opacity: 1 });
      gsap.fromTo('#line span', { opacity: 0, y: S.calm ? 0 : 18, filter: S.calm ? 'none' : 'blur(8px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.3, stagger: .11, ease: 'power3.out' });
      gsap.fromTo(hint, { opacity: 0 }, { opacity: 1, duration: 1, delay: text ? .7 : 0 });
    } });
  }
  const hush = () => { gsap.killTweensOf([line, hint]); gsap.to([line, hint], { opacity: 0, duration: .5 }); };
  function button(text, fn) { go.textContent = text; go.hidden = !text; go.classList.remove('show'); go.onclick = fn; idle = 0; }
  const enter = (name) => { act = name; root.dataset.act = name; idle = 0; };

  /* ---------- acts ---------- */
  function opening() { // a sparkler writes the old year, or the name in the link, and its gold becomes the light
    if (S.calm || !W.opening.start(W.names.to || '2026', light)) return light();
    enter('open'); S.pAlpha = 0; if (W.names.to) $('#live').textContent = W.names.to;
  }
  function light() {
    enter('light'); if (S.pAlpha < 1) to({ pAlpha: 1 }, 1.2); Object.assign(S, { pA: 0, pB: 1, pMix: 0, pK: 34, pTurb: 1.6, pDrag: 5, swell: .3, vis: .012 });
    to({ light: 1 }, 3, 'power2.out', .3);
    after(1.1, () => say(W.names.to ? `${W.names.to}, something is waiting for you.` : 'Something is still awake.', 'Press and hold the light.'));
    button('Wake the light', () => { S.hold = 1; awaken(); });
  }
  function awaken() {
    if (act !== 'light') return; enter('universe'); hush(); button('', null); W.sound.burst(); W.sound.mood(900, 1);
    moved = 0; Object.assign(S, { burst: S.calm ? 1 : 17, vis: .3, pK: .02, pTurb: 1.1, pDrag: .75, pMix: 0 });
    if (!S.calm) { S.flash = .13; S.shake = 1; } to({ flash: 0 }, .7, 'power2.out'); to({ shake: 0 }, 1.6, 'power2.out'); to({ hold: 0 }, 2.4, 'power3.out'); to({ vis: 1 }, 1.4, 'power1.out');
    fly('cosmos', 4, 'power2.out');
    S.pB = 1; to({ pMix: 1 }, .1, 'none', .9); to({ pK: 1.7, pTurb: .3, pDrag: 1.5 }, 2.6, 'power2.inOut', .7);
    after(3, () => { say('It was never just one.', 'Move through it. It feels you.'); button('Move on', clock); });
  }
  function clock() {
    if (act !== 'universe') return; enter('clock'); hush(); button('', null); W.sound.mood(240, 3); seen = false;
    S.sec = 45; lastTick = 45; S.pA = 1; S.pB = 2; S.pMix = 0; to({ pMix: 1 }, 2.6); to({ pK: 1.5, pTurb: .12, pDrag: 1.8 }, 2);
    fly('clock', 3.4); to({ clock: 1 }, 3.6, 'power1.inOut', .5); to({ hand: 1 }, 1.5, 'power2.out', 3.2);
    after(3.4, () => { seen = true; say('2026 is stuck on its last seconds.', L.tall ? 'Drag the hand round to midnight.' : 'Take the hand. Drag it round to midnight.'); button('Turn to midnight', () => { gsap.to(S, { sec: 60, duration: 2.6, ease: 'power1.in' }); }); });
  }
  function midnight() {
    if (act !== 'clock') return; enter('shatter'); button('', null); hush(); gsap.killTweensOf(S, 'sec'); S.sec = 60; tag.hidden = true; count.textContent = '';
    W.sound.midnight(); W.sound.mood(120, .5); S.tremble = 0; seen = false; S.tau = tauTo = 0;
    if (!S.calm) { S.flash = .28; S.shake = .8; } to({ flash: 0 }, .7, 'power2.out'); to({ shake: 0 }, .8, 'power2.out');
    to({ crack: 1, crackGlow: 1 }, .16, 'power4.out');            // the glass gives
    after(1.5, () => { W.sound.shatter(); if (!S.calm) S.shake = 1; to({ shake: 0 }, 1.2, 'power2.out'); to({ hand: 0 }, .5); to({ crackGlow: .25 }, 2.5); gsap.to(S, { pTurb: .6, duration: 1 });
      const o = { v: 0 }; gsap.to(o, { v: .17, duration: 1.5, ease: 'expo.out', onUpdate() { tauTo = Math.max(tauTo, o.v); } }); });
    after(3.1, () => { seen = true; say('Time is broken. Now you move it.', touch ? 'Drag right for forward, left for back.' : 'Move right for forward, left for back.'); button('Let time run', () => { gsap.to({ v: tauTo }, { v: 1, duration: 2.6, ease: 'power1.in', onUpdate() { tauTo = Math.max(tauTo, this.targets()[0].v); } }); }); });
  }
  function form() {
    if (act !== 'shatter') return; enter('sweep'); hush(); button('', null); seen = false; left = 365; freeing = false; S.rel.fill(-1); S.six = true; tauTo = 1;
    gsap.killTweensOf(S, 'hand'); S.hand = 0; to({ tau: 1.5, clockFade: 0 }, 1.6, 'power1.in'); S.pA = 2; S.pB = 3; S.pMix = 0; to({ pMix: 1, pK: 1.2, pTurb: .1 }, 3); fly('year', 3.6);
    to({ year: 1 }, 4.2, 'power1.inOut', .8); to({ water: 1 }, 3, 'none', 1.6); W.sound.mood(320, 3);
    after(4.6, () => { S.clock = 0; seen = true; say('2026 gave you 365 days.', touch ? 'They are all in the last number. Sweep them free.' : 'They are all in the last number. Sweep across it to free them.'); count.textContent = '365'; button('Let the year go', () => release(true)); });
  }
  function free(i, vx, vy) { if (S.rel[i] >= 0) return; S.rel[i] = S.t; S.ix[i] = clamp(vx, -3, 3) + (Math.random() - .5) * 1.4; S.iy[i] = clamp(vy, -2, 3) + Math.random() * .9; left--; W.sound.chime(i * 7, .035); }
  function release() {
    if (freeing) return; freeing = true; button('', null); hush();
    const rest = []; for (let i = 0; i < 365; i++) if (S.rel[i] < 0) rest.push(i);
    rest.sort(() => Math.random() - .5).forEach((i, k) => after(k / rest.length * 1.7, () => { free(i, (Math.random() - .3) * 1.6, 1 + Math.random()); count.textContent = left || ''; }));
    after(2.4, () => { count.textContent = ''; say('They are not gone. They are the light behind you.', ''); });
    after(6.2, dawn);
  }
  function dawn() {
    if (act !== 'sweep') return; enter('dawn'); hush(); count.textContent = ''; button('', null); W.sound.dawn(); W.sound.mood(1500, 7);
    S.sunY = -.09; S.pA = 3; S.pB = 4; S.pMix = 0; to({ pMix: 1, pK: .5, pTurb: .25 }, 7); to({ pAlpha: .5 }, 6);
    to({ dawn: 1 }, 6.5, 'power1.inOut'); to({ sunY: .034 }, 10, 'power2.out', .6); to({ rays: 1 }, 5, 'power1.inOut', 2.5); fly('dawn', 8, 'power1.inOut');
    to({ seven: 1 }, 6.2, 'power1.inOut', 2.2); after(3, () => { S.six = false; });
    if (W.sound.on) for (let i = 0; i < 24; i++) after(3 + i * .2, () => W.sound.chime(i, .04));
    after(9.6, () => say('A new year.', '')); after(12.2, () => say('A new beginning.', '')); after(14.8, () => say('Infinite possibilities.', '')); after(18, finish);
  }
  /* If the link carries a name, the 365 days spell it before they become 2027 again. */
  let told = false, flown = false, forName = false, lastRip = null, ripN = 0;
  function finish() {
    const name = !told && !!W.names.to && W.names.aim(W.names.to, L.tall, true);
    if (!flown && !S.calm) return takeOff(name); if (!name) return days();
    told = true; S.six = false; hush(); to({ spell: 1 }, 4.6, 'power1.inOut'); for (let i = 0; i < 20; i++) after(.6 + i * .16, () => W.sound.chime(i * 17, .04));
    after(3, () => say('365 days, and your name is on every one.', '')); after(9.2, () => { hush(); to({ spell: 0 }, 3.4, 'power1.inOut'); }); after(11.6, days);
  }

  /* The days wake up: 365 birds, one flock. They follow the visitor, then land as the name, or as 2027 again. */
  const rest = (i) => [S.at[3][0] + mid[i][0], S.at[3][1] + mid[i][1]], written = (i) => [S.nameAt[i * 4], S.nameAt[i * 4 + 1], S.nameAt[i * 4 + 2]];
  function takeOff(name) {
    flown = true; forName = name; if (name) told = true; S.six = false; hush(); gsap.killTweensOf(S, 'seven,tremor'); S.seven = Math.max(S.seven, .7); to({ seven: 1 }, .5); S.tremor = 0; to({ tremor: 1 }, .9, 'power2.in'); to({ tremor: 0 }, 1.2, 'none', .95);
    W.flock.start(rest); if (name) to({ hide: 1 }, 1.8, 'power1.inOut', 1.1); W.sound.mood(2200, 2);
    after(1.2, () => say('Your new days are awake.', touch ? 'Drag, and they follow you.' : 'Move, and they follow you.'));
  }
  function comeDown() { // the flock lands
    if (W.flock.landing) return; hush(); W.sound.mood(1500, 3); if (forName) S.spell = 1; W.flock.land(forName ? written : rest);
    if (forName) after(2.6, () => say('365 days, and your name is on every one.', ''));
  }
  function landed() {
    if (act !== 'dawn') return; if (!forName) { after(.5, days); return; }
    S.hide = 0; after(3.6, () => { hush(); to({ spell: 0 }, 3.4, 'power1.inOut'); }); after(6, days);
  }
  function ripple(x, z, s) { S.rip.set([x, z, S.t, s], ripN * 4); ripN = (ripN + 1) % 10; }
  /* Fireworks: a short show when the year is complete, then one wherever the visitor touches the sky. */
  function show(n) {
    if (S.calm) return;
    for (let i = 0; i < n; i++) after(.5 + i * .42, () => { const last = i === n - 1; W.fire.launch(window.innerWidth * (last ? .5 : .14 + ((i * .37) % .72)), window.innerHeight * (last ? .24 : .1 + ((i * .29) % .24)), { big: last, kind: last ? 2 : i % 2 }); });
  }
  function days() {
    if (act === 'days') return; enter('days'); later.forEach((c) => c.kill()); later = []; S.six = false; seen = true; S.rel.fill(0); if (S.spell) to({ spell: 0 }, 2.4); if (S.flock) W.flock.land(rest, .8); if (S.hide) to({ hide: 0 }, 1.6);
    const touchOne = S.calm ? 'Touch a day to light it, or the water to call the fish.' : 'Touch a day to light it, the sky for fireworks, or the water to call the fish.';
    say(W.names.to ? 'Happy New Year,' : 'Happy New Year', W.names.from ? `${W.names.from} sent you 365 new days, none of them used. ${touchOne}` : `365 new days, none of them used. ${touchOne}`, { big: true, name: W.names.to, gift: W.names.from });
    show(9);
    if (S.mine >= 0) after(2, () => lightDay(S.mine));
    after(3.6, () => { end.hidden = false; gsap.fromTo(end, { opacity: 0 }, { opacity: 1, duration: 2 }); });
  }
  function mark() { count.textContent = litCount ? (litCount === 365 ? 'All 365 days lit' : `${litCount} of 365 lit`) : ''; }
  function lightDay(i, quiet) { if (i < 0 || S.lit[i] > 0) return; S.lit[i] = .01; gsap.to(S.lit, { [i]: 1.5, duration: .25, ease: 'power2.out' }); gsap.to(S.lit, { [i]: 1, duration: 1.6, delay: .25 }); litCount++; W.sound.chime(i, quiet ? .03 : .08); mark(); }
  let whole = null;
  function wholeYear() {
    if (whole && whole.isActive()) return; if (whole) { gsap.killTweensOf(S.lit); S.lit.fill(0); litCount = 0; } hint.textContent = ''; const o = { i: -1 };
    whole = gsap.to(o, { i: 364, duration: S.calm ? .6 : 6.5, ease: 'power1.inOut', onUpdate() { for (let k = 0; k <= Math.floor(o.i); k++) lightDay(k, true); if (o.i < 364) label(Math.max(0, Math.floor(o.i))); }, onComplete() { label(-1); if (!S.calm) gsap.fromTo(S, { flash: .1, rays: 1.9 }, { flash: 0, rays: 1.15, duration: 4 }); show(6); hint.textContent = 'Every day of it is yours.'; gsap.fromTo(hint, { opacity: 0 }, { opacity: 1, duration: 1.4 }); } });
  }
  function label(i) { // names the day under the pointer
    if (i === dayAt && i !== S.mine && !tag.hidden) return; dayAt = i; tag.hidden = i < 0; if (i < 0) return;
    tag.textContent = dayName(i); const c = mid[i], p = stage.toScreen(S.at[3][0] + c[0], S.at[3][1] + c[1], .4), w = tag.offsetWidth / 2 + 12;
    tag.style.transform = `translate(${clamp(p[0], w, window.innerWidth - w)}px, ${Math.max(60, p[1] - (touch ? 62 : 40) - (i === S.mine ? 14 : 0))}px) translateX(-50%)`;
  }
  const mid = W.shards['7'].map((ps) => { const a = ps.flat(); let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; } return [x / a.length * 2, y / a.length * 2]; });
  const mid6 = W.shards['6'].map((ps) => { const a = ps.flat(); let x = 0, y = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; } return [x / a.length * 2, y / a.length * 2]; });
  function pick() { const p = stage.toWorld(S.tx, S.ty, .4), x = p[0] - S.at[3][0], y = p[1] - S.at[3][1]; let b = -1, d = touch ? .09 : .045; mid.forEach((c, i) => { const e = (c[0] - x) ** 2 + (c[1] - y) ** 2; if (e < d) { d = e; b = i; } }); return b; }

  function skip() {
    if (act === 'days') return; W.opening.stop();
    if (act === 'dawn' && S.flock && forName && !W.flock.landing) { later.forEach((c) => c.kill()); later = []; comeDown(); return; }
    if (act === 'dawn' && S.flock) { days(); return; }
    if (act === 'dawn' && S.dawn > .98) { later.forEach((c) => c.kill()); later = []; finish(); return; } // the sun is up: go straight on
    later.forEach((c) => c.kill()); later = []; gsap.killTweensOf(S); gsap.killTweensOf(S.cam); $('#veil').classList.add('on');
    setTimeout(() => {
      Object.assign(S, { hold: 0, light: 1, clock: 0, clockFade: 0, hand: 0, crack: 0, tau: 0, year: 1, six: false, seven: 1, water: 1, dawn: 1, sunY: .034, rays: 1, flash: 0, shake: 0, pA: 4, pB: 4, pMix: 1, pK: 2, pTurb: .25, pDrag: 1.6, vis: 1, pAlpha: .5 }); S.cam.roll = 0;
      act = 'dawn'; Object.assign(S.cam, L.dawn); tag.hidden = true; button('', null); count.textContent = ''; S.spell = S.hide = 0; $('#veil').classList.remove('on'); finish(); focusLine();
    }, 480);
  }
  function again() {
    later.forEach((c) => c.kill()); later = []; gsap.killTweensOf(S); gsap.killTweensOf(S.cam); gsap.killTweensOf(S.lit); if (whole) whole.kill(); whole = null; $('#veil').classList.add('on');
    setTimeout(() => {
      Object.assign(S, { light: 0, hold: 0, clock: 0, clockFade: 1, hand: 0, crack: 0, crackGlow: 0, tau: 0, sec: 45, year: 0, six: true, seven: 0, water: 0, dawn: 0, rays: 0, flash: 0, pAlpha: 1, spell: 0, hide: 0, tremor: 0 }); W.flock.stop(); W.fire.stop(); S.rip.fill(0); told = flown = false; ask(null); S.rel.fill(-1); S.lit.fill(0); S.hot.fill(0);
      Object.assign(S.cam, L.open, { roll: 0 }); litCount = 0; tauTo = 0; end.hidden = true; count.textContent = ''; label(-1); line.textContent = hint.textContent = ''; line.className = ''; $('#veil').classList.remove('on'); W.sound.mood(180); light(); focusLine();
    }, 480);
  }
  /* ---------- your day, and passing it on ---------- */
  const pickForm = $('#pick'), sendForm = $('#send'), toBox = $('#to'), byBox = $('#by'), note = $('#note'), dSel = $('#pick-d'), mSel = $('#pick-m'); let typing = 0;
  function ask(form, from) { // opens one of the two small forms, or closes both
    [pickForm, sendForm].forEach((f) => { f.hidden = f !== form; }); $('#acts').hidden = !!form; root.classList.toggle('asking', !!form); note.textContent = '';
    clearTimeout(typing); if (form !== sendForm && act === 'days' && S.spell) to({ spell: 0 }, 2.2);
    if (form) (form === sendForm ? toBox : dSel).focus({ preventScroll: true }); else if (from) from.focus({ preventScroll: true });
    if (form === sendForm && toBox.value) spellBox();
  }
  function fillDays() { const n = new Date(Date.UTC(2027, +mSel.value + 1, 0)).getUTCDate(), v = Math.min(+dSel.value || 1, n); dSel.textContent = ''; for (let i = 1; i <= n; i++) dSel.add(new Option(i, i)); dSel.value = v; }
  function spellBox() { const n = W.names.clean(toBox.value); if (sendForm.hidden) return; if (n && W.names.aim(n, L.tall)) to({ spell: 1 }, 2.6, 'power1.inOut'); else to({ spell: 0 }, 1.8); }
  function named() { const n = W.names.clean(toBox.value); if (!n) { note.textContent = 'Write their name first.'; toBox.focus({ preventScroll: true }); } return n; }
  const localNote = () => (W.names.local() ? ' It will open for them once this site is online.' : '');
  function setupAsk() {
    NAMES.forEach((m, i) => mSel.add(new Option(m, i))); fillDays(); mSel.onchange = fillDays;
    byBox.value = W.names.to; // whoever this link was for is the one sending the next
    $('#own').onclick = () => ask(pickForm); $('#pass').onclick = () => ask(sendForm);
    document.querySelectorAll('.ask .back').forEach((b) => { b.onclick = () => ask(null, b.closest('form') === pickForm ? $('#own') : $('#pass')); });
    [pickForm, sendForm].forEach((f) => f.addEventListener('keydown', (e) => { if (e.key === 'Escape') ask(null, f === pickForm ? $('#own') : $('#pass')); }));
    pickForm.onsubmit = (e) => { e.preventDefault(); const i = Math.round((Date.UTC(2027, +mSel.value, +dSel.value) - Date.UTC(2027, 0, 1)) / 864e5); S.mine = i; S.lit[i] ? W.sound.chime(i, .08) : lightDay(i); ask(null, $('#own')); key7 = -1; S.lastMove = undefined;
      hint.textContent = `${dayName(i)}. It is already waiting for you.`; gsap.killTweensOf(hint); gsap.fromTo(hint, { opacity: 0 }, { opacity: 1, duration: 1.4 }); };
    toBox.oninput = () => { note.textContent = ''; clearTimeout(typing); typing = setTimeout(spellBox, 320); };
    $('#wa').onclick = () => { const n = named(); if (!n) return; window.open('https://wa.me/?text=' + encodeURIComponent(W.names.message(n, byBox.value)), '_blank', 'noopener'); note.textContent = `Choose ${n} in WhatsApp.` + localNote(); };
    sendForm.onsubmit = async (e) => { e.preventDefault(); const n = named(); if (!n) return; const url = W.names.link(n, byBox.value); let ok = false;
      try { await navigator.clipboard.writeText(url); ok = true; } catch (_) { /* older browser, or not allowed */ const t = document.createElement('textarea'); t.value = url; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); try { ok = document.execCommand('copy'); } catch (_e) { /* shown below instead */ } t.remove(); }
      note.textContent = (ok ? `Copied. This link belongs to ${n} now.` : url) + localNote(); };
    const vv = window.visualViewport; if (vv) { const lift = () => { const k = window.innerHeight - vv.height - vv.offsetTop; root.style.setProperty('--kb', `${vv.scale < 1.05 && k > 80 ? Math.round(k) : 0}px`); }; vv.addEventListener('resize', lift); vv.addEventListener('scroll', lift); } // stay above a phone keyboard
    window.addEventListener('hashchange', () => location.reload());
  }
  const focusLine = () => line.focus({ preventScroll: true });

  /* ---------- every frame ---------- */
  S.tx = 0; S.ty = 0;
  function update(dt) {
    S.t += dt; const has = S.lastMove !== undefined;
    if (!has && !S.calm) { S.tx = Math.sin(S.t * .5) * .25; S.ty = Math.sin(S.t * .77) * .2; }
    const k = damp(S.calm ? 30 : 9, dt), ox = S.px, oy = S.py; S.px += (S.tx - S.px) * k; S.py += (S.ty - S.py) * k;
    const p = stage.toWorld(S.px, S.py, 0), vx = clamp((p[0] - S.wx) / Math.max(dt, .004), -30, 30), vy = clamp((p[1] - S.wy) / Math.max(dt, .004), -30, 30); S.wx = p[0]; S.wy = p[1]; S.vx += (vx - S.vx) * damp(12, dt); S.vy += (vy - S.vy) * damp(12, dt);
    const dxs = S.px - ox, dys = S.py - oy; idle += dt; if (Math.abs(dxs) + Math.abs(dys) > .004 && act !== 'light') idle = Math.max(0, idle - dt * 1.6);

    // the light: shy at first, then it is yours
    const lead = act === 'light' ? (has ? (down || keyDir ? 5 : 1.5) : 1.2) : 7, wob = S.calm ? 0 : act === 'light' ? .3 : .06, lt = stage.toWorld(S.px, S.py, 1);
    S.lx += (lt[0] + Math.sin(S.t * 1.9) * wob - S.lx) * damp(lead, dt); S.ly += (lt[1] + Math.cos(S.t * 2.3) * wob - S.ly) * damp(lead, dt); S.lz = 1;

    if (act === 'light') {
      const holding = (down || keyDir) && S.light > .3; if (holding) idle = 0;
      S.hold = clamp(S.hold + (holding ? dt / 1.8 : -dt / .8)); S.swell = .3 + S.hold * 1.6; S.vis = .012 + S.hold * S.hold * .12; S.pTurb = 1.6 + S.hold * 14; S.shake = S.calm ? 0 : S.hold * .25; if (W.sound.on) W.sound.mood(180 + S.hold * 1300, .3);
      if (S.hold >= 1) awaken();
    } else if (act === 'universe') {
      if (!go.hidden) { moved += Math.hypot(dxs, dys) + Math.abs(keyDir) * dt * .8; if (moved > 3.4) clock(); }
    } else if (act === 'clock' && seen) {
      const a = Math.atan2(S.tx * (window.innerWidth / window.innerHeight), S.ty - clockY()), r = Math.hypot(S.tx * window.innerWidth / window.innerHeight, S.ty - clockY());
      if (down && prev !== null && r > .06) { let d = a - prev; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; turn(d / (Math.PI * 2) * 60 * (1 - .35 * (S.sec - 45) / 15)); } prev = down ? a : null;
      if (keyDir) turn(keyDir * dt * 6);
      if (!down && !keyDir && !gsap.isTweening(S)) S.sec = Math.max(45, S.sec - dt * .5 * (S.sec % 1 > .05 ? 1 : 0));
      S.tremble = S.calm ? 0 : Math.sin(S.t * 34) * .004 * (1 + (S.sec - 45) / 5) + (Math.sin(S.t * 2.1) > .93 ? .012 : 0);
      const s = Math.floor(S.sec + .02); if (s !== lastTick) { lastTick = s; W.sound.tick(s - 45); }
      count.textContent = `23:59:${Math.min(59, s)}`; S.crackGlow = Math.max(0, (S.sec - 54) / 6) * .5;
      if (S.sec >= 59.9) midnight();
    } else if (act === 'shatter') {
      if (seen) { // a finger can swipe again; a mouse cannot, so its gain makes the screen edges the ends of time
        const gain = touch ? (down ? .55 : 0) : dxs > 0 ? (1 - tauTo) / Math.max(.12, .86 - ox) : tauTo / Math.max(.12, ox + .86);
        tauTo = clamp(tauTo + dxs * Math.min(gain, 2.5) + keyDir * dt * .35, .03, 1);
      }
      S.tau += (tauTo - S.tau) * damp(S.tau < .1 ? 14 : 7, dt); if (seen && S.tau > .95) form();
    } else if (act === 'sweep' && seen && !freeing) {
      if (keyDir) for (let n = 0; n < 2; n++) { const i = S.rel.findIndex((v) => v < 0); if (i >= 0) free(i, keyDir, 1); }
      const q = stage.toWorld(S.px, S.py, .5), q0 = stage.toWorld(ox, oy, .5);
      if (Math.hypot(q[0] - q0[0], q[1] - q0[1]) > .004) for (let n = 0; n <= 4; n++) { const x = q0[0] + (q[0] - q0[0]) * n / 4 - S.at[3][0], y = q0[1] + (q[1] - q0[1]) * n / 4 - S.at[3][1]; for (let i = 0; i < 365; i++) if (S.rel[i] < 0 && (mid6[i][0] - x) ** 2 + (mid6[i][1] - y) ** 2 < .2) free(i, S.vx * .28, S.vy * .28); }
      count.textContent = left; if (left < 110) release();
    } else if (act === 'days') {
      if (S.spell) W.names.ease(damp(S.calm ? 60 : 5, dt));
      const i = whole && whole.isActive() || S.spell > .02 || S.flock ? -1 : key7 >= 0 ? key7 : has && (!touch || down) ? pick() : -1;
      for (let j = 0; j < 365; j++) S.hot[j] += ((j === i ? 1 : 0) - S.hot[j]) * damp(j === i ? 16 : 4, dt);
      if (!(whole && whole.isActive())) label(i >= 0 ? i : S.spell > .02 || S.flock || S.lit[S.mine] === undefined || !S.lit[S.mine] ? -1 : S.mine); if (i >= 0 && down) lightDay(i);
    }
    if (S.flock) {
      const near = S.moved !== undefined && S.t - S.moved < 1.4 && act === 'dawn'; if (keyDir) { S.tx = clamp(S.tx + keyDir * dt * 1.2, -.9, .9); S.moved = S.t; }
      const done = W.flock.step(dt, { tall: L.tall, hand: near ? [S.wx, S.wy] : null, fast: Math.hypot(S.vx, S.vy), splash(x, z, s) { const q = stage.under(x, z); ripple(q[0], q[1], s); } });
      if (act === 'dawn' && !W.flock.landing && (W.flock.time > 14 || W.flock.time > 9 && !near)) comeDown(); if (done) landed();
    }
    if (S.water > .5) W.fish.step(dt, L.dawn, window.innerWidth / window.innerHeight, (x, z, back) => { const q = stage.rings(x, z); ripple(q[0], q[1], back ? 1.3 : .8); W.sound.drop(back ? .09 : .05); });
    if (S.water > .6 && has) { // the water answers a touch
      const q = stage.toWater(S.px, S.py), v = Math.hypot(dxs, dys) / Math.max(dt, .004); if (q && lastRip && v > .12 && (!touch || down) && Math.hypot(q[0] - lastRip[0], q[1] - lastRip[1]) > .55) { ripple(q[0], q[1], clamp(v * .5, .2, .8)); lastRip = q; } if (!q || !lastRip) lastRip = q;
    }
    W.fire.step(dt); if (W.opening.on) W.opening.step(dt, stage.toScreen(S.lx, S.ly, S.lz), has ? [(S.px + 1) / 2 * window.innerWidth, (1 - S.py) / 2 * window.innerHeight] : null);
    if (idle > 9 && !go.hidden && (seen || act === 'light' || act === 'universe')) go.classList.add('show');
  }
  const clockY = () => 1 - stage.toScreen(0, 0, .3)[1] / window.innerHeight * 2;
  const turn = (d) => { S.sec = clamp(S.sec + d, 45, 60); if (d > 0) idle = 0; };
  let key7 = -1;

  /* ---------- input ---------- */
  function bind(canvas) {
    const at = (e) => { S.tx = e.clientX / window.innerWidth * 2 - 1; S.ty = 1 - e.clientY / window.innerHeight * 2; S.lastMove = 1; S.moved = S.t; key7 = -1; };
    const jump = () => { S.px = S.tx; S.py = S.ty; };
    canvas.addEventListener('pointerdown', (e) => { if (e.button) return; touch = e.pointerType === 'touch'; down = true; at(e); if (touch) jump(); prev = null; const hit = act === 'days' && S.spell < .02 && !S.flock ? pick() : -1; lightDay(hit); if (hit < 0 && S.water > .6) { const q = stage.toWater(S.tx, S.ty); if (q) { ripple(q[0], q[1], 1.5); lastRip = q; W.sound.drop(); const p = stage.pond(S.tx, S.ty); if (p) W.fish.call(p[0], p[1]); } else if (act === 'days' && !S.calm) W.fire.launch(e.clientX, e.clientY); } try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* synthetic */ } });
    window.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' && !down) return; at(e); });
    ['pointerup', 'pointercancel', 'blur'].forEach((n) => window.addEventListener(n, () => { down = false; prev = null; }));
    canvas.addEventListener('wheel', (e) => { const d = clamp((e.deltaY + e.deltaX) / 400, -.5, .5); if (act === 'clock' && seen) turn(d * 5); else if (act === 'shatter' && seen) tauTo = clamp(tauTo + d * .4, .03, 1); }, { passive: true });
    window.addEventListener('keydown', (e) => {
      if (e.target.closest && e.target.closest('input, select, form') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.closest('button') && (e.key === ' ' || e.key === 'Enter')) return;
      const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
      if (act === 'days' && seen) { if (d) { key7 = (key7 + d + 365) % 365; e.preventDefault(); $('#live').textContent = dayName(key7); } else if ((e.key === ' ' || e.key === 'Enter') && key7 >= 0) { lightDay(key7); $('#live').textContent = `${dayName(key7)}, lit`; e.preventDefault(); } return; }
      if (d || e.key === ' ') { keyDir = d || 1; e.preventDefault(); }
    });
    window.addEventListener('keyup', () => { keyDir = 0; });
  }

  /* ---------- start ---------- */
  function boot() {
    let canvas = $('#world'); S.calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; if (S.calm) S.cam.sway = 0;
    const force = /[?&]render=2d/.test(location.search);
    const fallback = () => { const c = canvas.cloneNode(false); canvas.replaceWith(c); canvas = c; bind(c); stage = W.stage = W.Stage2D(c); };
    if (!force && window.THREE) { try { stage = W.Stage3D(canvas); } catch (e) { console.warn('[last second] 3D unavailable, using the 2D stage.', e); stage = null; } }
    if (stage) { bind(canvas); canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); const old = stage; fallback(); old.dispose(); root.dataset.stage = 'canvas2d'; }); } else fallback();
    if (!stage) { plain(); return; }
    W.stage = stage; root.dataset.stage = stage.kind; W.ready = true; root.classList.add('ready');
    window.addEventListener('resize', () => stage.resize());
    let last = 0, slow = 0; const frame = (now) => { requestAnimationFrame(frame); if (document.hidden) { last = 0; return; } const ms = last ? now - last : 16, dt = Math.min(ms, 50) / 1000 * (W.speed || 1); last = now; update(dt); stage.render(dt); W.frames = (W.frames || 0) + 1; slow = ms > 24 && ms < 200 ? slow + 1 : Math.max(0, slow - .34); if (slow > 45) { slow = 0; stage.degrade(); } };
    gsap.ticker.lagSmoothing(200, 33); requestAnimationFrame(frame);
    const sb = $('#sound'); sb.onclick = () => { const on = !W.sound.on; W.sound.set(on); sb.setAttribute('aria-pressed', String(on)); sb.textContent = on ? 'Sound on' : 'Sound off'; };
    ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach((n) => window.addEventListener(n, (e) => { if (!W.sound.live && !(e.target.closest && e.target.closest('#sound'))) W.sound.unlock(); }, { passive: true }));
    document.addEventListener('visibilitychange', () => { W.sound.pause(document.hidden); });
    $('#skip').onclick = skip; $('#all').onclick = wholeYear; $('#again').onclick = again; setupAsk();
    W.debug = { get act() { return act; }, get left() { return left; }, get lit() { return litCount; }, get tau() { return tauTo; }, get seen() { return seen; }, acts: { awaken, clock, midnight, form, release, dawn, days, skip, finish } };
    opening();
  }
  try { boot(); } catch (e) { console.error('[last second]', e); plain(); }
})(window.WISH);
