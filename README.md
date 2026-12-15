# Organ Farmer: 3D presentation (Three.js)

## Live page (GitHub Pages)

**https://jaisnavbuildsrandomshit.github.io/organ-farmer-presentation/**

To turn it on (one time): the repo must be **public** (Settings → General → Danger Zone → Change visibility),
then Settings → Pages → Source: **Deploy from a branch** → branch `claude/zen-mayer-dxknb6` (or `main` after merging), folder **/ (root)** → Save.
The page updates a minute after every push.


## Two versions
- **`world.html` / `organ-farmer-world.html`: the ONE CONTINUOUS WORLD version.** No cuts: the camera flies *into* the
  scientist's monitor (the screen is a real see-through doorway), through a 3D data world where every app is a place,
  back out of the monitor into the lab, and finally up through the ceiling and the roof into a sunset field of organ crops
  (real sky scattering, sun shadows). Live: https://jaisnavbuildsrandomshit.github.io/organ-farmer-presentation/world.html
- **`index.html` / `organ-farmer.html`: the classic version** (cuts + the hybrid HTML desktop).

Both use the same 31 clicks and the same script. Short script: **`BASIC-SCRIPT.md`**.

A clicker-driven 3D presentation for the "Jobs of the Future: Organ Farmer" talk.
What to say on each click is in **`PRESENTER-SCRIPT.md`**. The design plan is in `PLAN.md`.

## Run it
**Easiest:** open `organ-farmer.html` in Chrome (double-click). It needs internet the first time (Three.js loads from a CDN).

**From the source files** (needed only if you edit the code):
```
python3 -m http.server 8123
```
then open http://localhost:8123

After editing the code, rebuild the single file: `npm install` once, then `npm run build`.

## Real photos
Put the experiment photos in `assets/photos/` with the exact names listed in `assets/photos/README.md`.
They appear in the scientist's computer (clicks 11–15). Keep `organ-farmer.html` next to the `assets` folder.

## Controls
| Key | Action |
|---|---|
| → / Space / Page Down / click / clicker | next beat (if an animation is still playing, it finishes it first) |
| ← / Page Up / right-click | previous beat |
| number + Enter | jump to that beat (rehearsal) |
| R | replay the current beat |
| F | fullscreen |
| M | mute |
| B | black screen (for questions) |
| H | show the beat counter |
