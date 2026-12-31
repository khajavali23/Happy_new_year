# The Last Second

An interactive New Year wish for 1 January 2027, created by Khaja Vali.
Static HTML, CSS and JavaScript. No build step, no backend, no requests to other sites (WhatsApp opens only when a visitor presses its button).

## The idea

2026 had 365 days. So does 2027. Only one number changes. The 6 and the 7 are each cut into exactly 365 pieces, one per day, and the visitor makes the change happen:

Before the first act, a sparkler writes 2026 (or the name in the link) in the night, and its gold drifts together into one light.

1. **Hold** the last living light until it becomes a universe.
2. **Move** through it.
3. **Turn** the clock's stuck hand through the last 15 seconds.
4. **Move time** itself after midnight breaks: right is forward, left is back.
5. **Sweep** the days of 2026 free. They become the light behind you.
6. The sun rises behind **2027**, and the new days wake up: 365 birds in one flock that **follows your hand**, then lands as a name or as 2027.
7. **Touch** any piece to light a real date. Touch the water: it ripples, and the koi come. Touch the sky and a firework goes up; a short show greets the finished year.

## A wish for one person

Add `#for=` and a name to the address, and the 365 pieces spell that name before the final wish:

```
https://your-address/#for=Sara
https://your-address/#for=Sara%20Khan
https://your-address/#for=Sara&from=Anil
```

The first screen then greets them ("Sara, something is waiting for you."), and with `&from=` the ending says who sent it.

You don't have to write links by hand: **Send it on**, at the end of the page, makes them and spells the name while you type. Any language works, up to 24 characters; shorter names look best. The name stays in the link. It is not sent to your server or stored.

Visitors can also choose the day of 2027 that matters to them. It stays lit until they leave the page.

## Run it

```bash
cd new_year
python3 -m http.server 8000
```

Open http://localhost:8000. Double-clicking `index.html` works too.

## Before you publish

Replace `YOUR-DOMAIN.example` (one command in `SEO-SETUP.md`), then follow `LAUNCH-CHECKLIST.md`.

## Deploy

Upload everything **except `_archive/` and `_videos/`**. All paths are relative, so a sub-folder works.

- **Netlify**: drag the folder onto https://app.netlify.com/drop. No build command.
- **GitHub Pages**: push to a repository, then Settings > Pages > Deploy from a branch > `main`, `/ (root)`.
- **Hostinger**: upload the contents into `public_html`.

## Files

```
index.html               the page, its metadata and the written wish
assets/css/style.css
assets/js/story.js       the acts, words, timing and input: start here
assets/js/names.js       reads the name in the link, spells it, makes new links
assets/js/flock.js       the 365 birds: how they fly, follow and land
assets/js/opening.js     the sparkler that writes 2026 or a name when the page opens
assets/js/fish.js        the koi: how they swim, come to a touch and leap
assets/js/fireworks.js   the fireworks over the finished year
assets/js/state.js       values shared by the story and the stages
assets/js/stage3d.js     WebGL stage: sky, particles, shards, water, light
assets/js/stage2d.js     Canvas 2D stage, used without WebGL
assets/js/shards.js      numerals and clock face cut into pieces (generated)
assets/js/sound.js       synthesised sound, on by default (starts at the first touch, click or key)
assets/js/vendor/        Three.js r170 (MIT), GSAP 3.13 (GreenSock standard licence)
assets/fonts/            Bodoni Moda, Instrument Sans (SIL Open Font License)
assets/images/og-image.jpg
_videos/                 the showcase videos. Do not upload
_archive/the-unreal-v1.zip   the previous website, complete. Do not upload
```

## Change the words

Every line is in `story.js`, in the `say('line', 'hint')` calls. The credit is in `index.html`, twice: once in `#end`, once in the written version below it.

## If something is missing

- No WebGL, or the graphics crash midway: the 2D stage takes over with the same interactions. Preview it with `?render=2d`.
- Reduced motion: no camera sway, shake, flying pieces, birds, fireworks or sparkler opening.
- No JavaScript, or a script fails: the written wish appears.
- Slow device: resolution drops to protect the frame rate.
- Every act has a button that completes it. It appears after a pause, or when reached with Tab. Space and the arrow keys work throughout.
