# Organ Farmer: 3D presentation (Three.js)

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
