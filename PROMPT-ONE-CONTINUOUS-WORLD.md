# Prompt: rebuild ORGAN FARMER as ONE continuous, HYPERREALISTIC 3D world (100× version)

Copy everything below the line into Claude (or any coding AI) as one message. Attach `ORGAN-FARMER-PRESENTATION.md` and the `assets/photos/` folder with it.

---

You are a senior real-time 3D developer and film director. Build a **clicker-driven 3D presentation** for a 6-minute school talk called **"Jobs of the Future: ORGAN FARMER"** as **one single, continuous 3D world with one unbroken camera shot**: no cuts, no slide changes, no fades to black, no flat HTML windows. The audience should feel like they rode one camera through one place for 6 minutes. It must look **hyperrealistic, like real camera footage or a film's VFX shot**: real-world scale, real materials, real light. Someone glancing at a screenshot should think it's a photo. No cartoon or low-poly look anywhere. (Keep it school-appropriate: realistic lab, a little blood at most, nothing gory.)

The attached `ORGAN-FARMER-PRESENTATION.md` has the full script (31 clicks, 4 presenters), all facts, and the jokes. Keep the story, the facts and the click count the same. Only change *how* it is shown.

## Hard rules
1. **One world, one camera.** Every beat is a stop along one long camera path through one connected world. Moving between beats is always a smooth, motivated camera move (dolly, crane, push-in, fly-through). The camera never teleports. Going backwards plays the path in reverse, smoothly.
2. **One click = one beat.** →/Space/PageDown/clicker = next, ←/PageUp = previous, number+Enter = jump (fly there quickly), R = replay beat, F = fullscreen, M = mute, B = black screen, H = beat counter. If a beat's animation is still playing when someone clicks, finish it instantly, then the next click moves on.
3. **No narration text on screen.** The presenters speak. On screen, only words that belong to the world: signs, labels, screens, holograms, numbers, dates, prices, photo captions.
4. **Real photos** from `assets/photos/` appear *inside the world* as physical objects: framed prints on a lab wall, lit display cases, or holographic panels the scientist pulls up. Each gets a small "REAL PHOTO" tag and an honest caption. If a file is missing, that frame shows a placeholder card with the file name and nothing breaks.
5. **Runs on one good laptop** in Chrome at 1080p, 60 fps on High (never below 45). Ship it as a GitHub Pages site plus, if size allows, **one self-contained `index.html`** (photos and models embedded), plus the source.

## The world: one continuous journey (map each click to a place)
Design one connected map. Suggested route (improve it if you have a better idea):

| Clicks | Place in the world | What the camera does |
|---|---|---|
| 0–2 | **Night. A cold white lab** (flickering panel, hum, heartbeats). Shelf of clear enclosures: rats with a heart, kidney, ear and lung growing on their backs. | Fade up from black, slow dolly along the shelf, push into the hero heart rat; the title **ORGAN FARMER** appears as a glitching neon sign *in the lab*, not as an overlay. |
| 3–7 | Same lab: the skit | Classic farmer (overalls, straw hat, pitchfork) appears and waves, scientist stares, slams the red alarm button, room goes red, two security guards lift the kicking farmer out the door; silence; scientist sits at his computer. One continuous handheld-style shot that follows the action. |
| 8 | **Through the monitor** | Push into the scientist's screen; the pixels open up like a doorway, so the computer becomes a real place, a dark infinite "data world" built into the same scene (no scene swap). |
| 9–10 | **The waiting-list plain** | 100,000 glowing human figures standing on an endless dark plain (GPU instancing). Camera cranes up to reveal the scale. "100,000+" stands as giant 3D numbers on the ground. New figures drop in; some fade dark; "13 / day" ticks. |
| 11–15 | **The DNA timeline bridge** | A giant glowing DNA helix you walk along like a bridge. Each year (1997, 2017, 2023, 2025, TODAY) is a platform with a 3D diorama **and** the real photo in a lit frame next to it. 1997: the Vacanti ear mouse. 2017: mouse pancreas in a rat → islets to a diabetic mouse, "370 days". 2023: pig embryo with a glowing human-cell kidney; rat morphs into a pig. 2025: patient with pig kidney, counter to "271 days", MAVS gene switch flips. TODAY: an ultra-clean pig facility, "$75–100M · ~125 organs / year". |
| 16–19 | **Four benefit rooms** off the bridge | Access (a long queue collapses into one ORDER button), Your own cells (DNA strands lock, ✓ MATCH), Cheaper long-term (balance scale: $94k/yr dialysis blocks vs $1M organ, tips at year ~11), End the black market (dark alley lit up by a clean delivery pod; "5–10% (WHO est.)"). The camera glides room to room through doorways. |
| 20–21 | **The organ farm itself** | Fly down into a huge clean, futuristic facility: a conveyor of 7 stations (Hospital order → Patient cells → Stem cells → Empty slot (CRISPR) → Inject → Grow → Harvest + pack). A drone carries the pod to a hospital; coins stream back: "hospital pays the farm". |
| 22–28 | **Back in the lab** (reached physically: the farm connects back to the lab, or the camera pulls back out of the monitor in one move) | The lab dims; a holographic job badge "ORGAN FARMER · est. 2040s" flips to show daily tasks, then skills orbit it, then education and today's jobs (Animal technician ~$45–51k, Research vet, Barrier technician). Two pedestals DRUG (FDA biologic) and HUMAN ORGAN (NOTA 1984) with an organ wobbling between them, then a giant red **UNDECIDED** stamp slams down in 3D. The farmer walks back in wearing a lab coat with a CERTIFIED badge, thumbs up; the scientist facepalms. |
| 29–30 | **Up through the roof into the sunset field** | One continuous crane straight up through the lab ceiling (no flash cut). The lab is revealed as a small white building in an endless field at golden hour where the "crops" are beating hearts, kidneys and lungs on stalks, swaying in the wind. The credits roll as text floating in the sky / written in the clouds. |

Lighting should travel too: cold night lab → neon data world → golden sunset. Use one continuous colour-grading curve driven by the camera's position along the path.

## Quality bar: HYPERREALISM (this is the "100×")
**Pipeline:** build and light the world in **Blender**, **bake the lighting** (Cycles lightmaps + baked AO, light probes / irradiance volumes for moving objects), export as compressed **GLB (Draco/Meshopt + KTX2 textures)**, then render in the browser with Three.js **WebGPURenderer** (WebGL2 fallback). Baked global illumination is what makes browser 3D look photographic; real-time-only lighting will look fake.

- **Assets:** photogrammetry / scanned, CC0 or CC-BY where possible: **Poly Haven** (HDRIs, 4K PBR textures, scanned models), **ambientCG**, **Sketchfab** scanned lab equipment, animals and food-safe organ models (check the licence, credit them). Real-world scale in metres.
- **Humans:** photoreal characters, not blocky or toon. Scanned or Character Creator / Reallusion humans (or similar realistic rigged models) with 4K skin textures, **subsurface scattering on skin**, realistic eyes (refraction, wet highlight), strand-like or card-based hair, cloth with real fabric textures (denim, plaid flannel, cotton lab coat, suits). Animation from motion capture (Mixamo or similar mocap clips) blended smoothly: walk, idle, wave, slam button, two-person carry, leg kick, sit, type, thumbs-up, facepalm. Blinking, eye darts, breathing, simple lip/jaw movement.
- **Animals and organs:** realistic lab rats and pigs (scanned or groomed fur, whiskers, pink skin, moving chest). Organs look **wet and alive**: subsurface scattering, clear-coat wet sheen, vein and fat detail in normal + displacement maps, a slow realistic heartbeat (not a cartoon bounce), IV lines and sutures.
- **Lab realism:** imperfect surfaces: tile grout with grime, scuffed epoxy floor, fingerprints and smudges on acrylic and glass, dust in the air, cable runs, warning stickers, real product-style labels. Fluorescent panels with real flicker and a slight green cast.
- **Lighting:** real light units and colour temperatures (cold 5500–6500 K lab panels, red alarm strobes, 2700 K golden-hour sun), soft area shadows, contact shadows, light leaking through the door, volumetric fog and light shafts, sky + sun from a real HDRI for the field.
- **Camera like a real cinema camera:** physical exposure (ISO / shutter / aperture) with auto-exposure adapting between zones, **real depth of field with bokeh**, subtle motion blur, slight lens distortion and vignetting, tiny chromatic aberration at the edges, film grain at real ISO levels, handheld micro-shake in the lab, rack focus between characters. 24–50 mm lenses, never wider than 18 mm.
- **Post:** ACES/AgX tone mapping, GTAO, screen-space reflections on the wet-look floor, bloom only on real light sources, per-zone colour grade (cold teal lab → neon data world → warm sunset), TAA/SMAA so edges never shimmer.
- **The data world (Act 2):** even "inside the computer" should feel physical: real glass, real glow, haze, reflections, as if a real camera filmed a giant installation art piece, not flat UI.
- **The organ field:** realistic soil and furrows, real wheat-like stalks, wet organs catching the low sun, wind moving everything, birds, heat haze, the lab as a real white building with a gravel road.
- **Sound:** realistic recorded-style sounds (CC0 from freesound/Pixabay or high-quality procedural): room tone, fluorescent buzz, rat squeaks, heart monitor, real alarm, footsteps on vinyl, door, a cinematic underscore.
- **Performance:** instancing for the crowd and the field, LOD with impostors far away, texture streaming, only animate zones near the camera, precompile all shaders on the loading screen, preload everything so no beat stutters. Target 1080p 60 fps on a good laptop with a quality slider (Ultra / High / Lite).
- **Honesty check:** after every stage, screenshot each beat and compare it side by side with a real photo of a lab, a pig farm and a sunset field. Fix whatever gives it away as CG (plastic-looking skin, flat lighting, too-clean surfaces, perfect symmetry, missing contact shadows).

## Engineering requirements
- Three.js (latest, WebGPURenderer + TSL with WebGL2 fallback), ES modules, Vite for development; Blender source files for the world; a build step that outputs **one self-contained `index.html`** with photos and models embedded (if that's over ~150 MB, also output a normal folder build for GitHub Pages).
- A beat system: each beat = `{ id, cameraStop, enter(), exit() }` with every animation as a tween, so it can be finished instantly, reversed and seeked. Seeking to beat N rebuilds the correct state of the world.
- A rehearsal mode (`?rehearse`) that shows the beat number, the presenter line from the script and a timer in a corner.
- A "safe" mode (`?lite`) for weaker machines: no SSR/DOF, fewer instances.
- Test with Playwright: screenshot every beat at 1920×1080, confirm no console errors, and check that going forward and backward through all 31 beats works.
- Must work deployed on **GitHub Pages** (relative paths only, `.nojekyll`).

## Deliverables
1. Full source + `README.md` (how to run, controls, how to add photos).
2. The single-file `index.html`.
3. Screenshots of all 31 beats so I can review.
4. An updated `ORGAN-FARMER-PRESENTATION.md` with each click's new camera location noted next to the script line.

Work in stages: first block out the world in Blender with real scale and bake test lighting; then the world layout and the camera path with grey boxes (show me screenshots of every stop), then characters and the skit, then each zone at full quality, then lighting/post/sound, then performance and the single-file build. After each stage, check the screenshots yourself and fix anything ugly before moving on.
