# BUILD SPEC: Organ Farmer 3D presentation (Three.js)

Story and slide plan: `slide-plan.md`. Research: `research-organ-farmer.md`, `research-deep-sonnet.md`. Visual facts: `visual-reference-haiku.md`. User's sketch of Scene 1: `sketches/scene1.png`.

## Look decisions (chosen by the user — follow these)
| Topic | Decision |
|---|---|
| Art style | **Cinematic realistic**: realistic lighting, reflections, glossy materials, film grain. Characters built in code (slightly stylized is OK). |
| Gore | **Some blood**: wet, veiny, pulsing organs, a raw tissue ring at the base, blood seeping around the base, red-stained bedding. No splatter on walls, no open cavities. |
| Lab mood | **Cold white + flicker**: bright sterile white light, cold blue tint, one fluorescent panel flickers. |
| Dialogue | **Comic speech bubbles** above characters' heads (HTML overlay positioned from 3D head positions). |
| Computer UI (slides 6–10) | **Realistic Windows/Mac-like desktop**: everyday OS look, windows, folders, image viewer. |
| Farmer | **Classic cartoon farmer**: straw hat, plaid shirt, denim overalls, boots, pitchfork, wheat in mouth. |
| Exit gag | Guards **lift him by the arms, legs dangling/kicking**, still holding the pitchfork. |
| Sound | **Yes, procedural Web Audio only** (no files): hum, heartbeat, door hiss, alarm, moo. Toggle with `M`. Start on first click. |

## Tech constraints
- Plain HTML + ES modules. **No build step, no npm.** Load Three.js r170 from a CDN via an importmap:
  `"three": "https://unpkg.com/three@0.170.0/build/three.module.js"`, `"three/addons/": "https://unpkg.com/three@0.170.0/examples/jsm/"`.
- **No downloaded assets** (no HDRIs, no textures, no models). Everything is procedural: geometry built in code, textures drawn on `<canvas>`, environment lighting from `RoomEnvironment` + `PMREMGenerator`.
- It must run when served by `python -m http.server` from the project folder.

## Files
- `index.html`: canvas, importmap, overlay `<div>` for text and bubbles, loads `js/main.js`.
- `js/main.js`: renderer, post-processing, slide/beat navigation, render loop, audio.
- `js/scenes/sceneN-*.js`: one file per slide, built one at a time.

## Shell (main.js)
- `WebGLRenderer`, antialias, `ACESFilmicToneMapping`, sRGB output, shadows on (PCFSoft), full window, handles resize, pixel ratio capped at 2.
- Post: `EffectComposer` → `RenderPass` → `UnrealBloomPass` (subtle) → a custom `ShaderPass` for film grain + vignette + slight chromatic aberration → `OutputPass`.
- Scene registry: `const scenes = [scene1, ...]`. A scene module exports `create(ctx)` returning `{ scene, camera, update(dt, t), next() /* returns false when out of beats */, dispose() }`. `ctx` = `{ renderer, overlay, audio }`.
- Keys: → / Space / click = `next()`, and if it returns false go to the next scene. ← = previous scene. `F` = fullscreen, `M` = mute, `H` = hide the slide counter.

## Scene 1: "The Lab" (from the user's sketch)
**Composition (the user's drawing):** camera looks **straight at a large wall-mounted shelving unit**, centered, filling about 65% of the frame width. The unit has **3 shelves** stacked vertically, with organs growing on rats on every shelf. The lab room frames it (walls, floor, ceiling visible at the edges). **No humans.**

**Room:** a sterile, hyper-clean lab. White and pale grey tiled walls (canvas tile texture with grout and subtle roughness variation), a polished epoxy floor with reflections, ceiling with recessed fluorescent panels (emissive and bloom). Cold light (#E8F1F5, slight cyan). Light `FogExp2`. Props at the edges for realism: stainless counters, a biosafety cabinet, a sink, a glass-front fridge, a monitor with an animated green ECG line.

**Shelving unit:** brushed stainless steel frame (metalness 1, roughness ~0.3). Each shelf holds **4–5 clear acrylic enclosures** (MeshPhysicalMaterial `transmission`) with label plates ("SPECIMEN K-07", "CARDIAC-03", "AURICLE-01"; canvas text) and small green/amber LEDs. Thin IV tubing runs from a drip bag above each enclosure into it (TubeGeometry, with a red fluid tint).

**Rats (procedural):** white/pink lab rats on bedding. Elongated body, tapered head, pink ears, nose and paws, dark red eyes, long pink tail (TubeGeometry). Fur look: MeshPhysicalMaterial with `sheen`, roughness ~0.8. Breathing animation and occasional head twitches. Vary the poses.

**Organs on the rats' backs:** each rat carries one oversized organ (up to about 60% of its body size):
- **Heart:** lumpy anatomical heart plus vessel tubes, crimson, **beats** at ~70 bpm (lub-dub).
- **Kidney:** bean shape, deep maroon, slow pulse.
- **Human ear** on the back (Vacanti mouse nod), pale flesh tone.
- **Liver or lung lobe:** dark red-brown or spongy pink.
Material: MeshPhysicalMaterial, **clearcoat 1, clearcoat roughness ~0.1** (wet), canvas-generated **branching vein texture** used as the map plus a bump map, and vertex-noise displacement. Base: a raw tissue ring (displaced torus). **Blood:** dark-red glossy seepage around the base (a decal-like disc with a canvas texture) and red-stained patches on the bedding.

**Lighting:** RoomEnvironment (low intensity) + RectAreaLights from the ceiling panels, with a soft key light on the shelf. One panel **flickers** irregularly.

**Camera and beats:** on load, a very slow 20-second push-in toward the shelf with a tiny handheld drift. Beat 1: glide to a close-up of the beating-heart rat. Then return `false`.

**Audio:** 60 Hz hum, fluorescent buzz during the flicker, heartbeat thump synced to the heart.

**Text overlay:** none.

## Rules
Smallest complete code that meets this spec. No extra options. Put a `// shortcut: <limit>, <when to upgrade>` comment on any known shortcut.

## Self-check before reporting
1. Serve with `python -m http.server 8123` and confirm every file returns HTTP 200.
2. `node --check` each JS file.
3. No external URLs except unpkg Three.js.
4. Open it in a browser, take screenshots at 1920×1080 and 1280×720, and check the console for errors.
5. Report: the files, line counts, spec items done vs. skipped, and any shortcut comments.
