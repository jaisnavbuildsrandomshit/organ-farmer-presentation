# ORGAN FARMER: Master Build Plan (Three.js)

This plan supersedes `slide-plan.md` wherever the two disagree. `BUILD-SPEC.md` still holds for the look of the lab (Scene 1 details), materials and code rules.
What the group says out loud is in **`PRESENTER-SCRIPT.md`**. Each `[CLICK n]` there matches beat **n** in this plan.

---

## 0. Decisions

| Topic | Decision |
|---|---|
| Who performs the skit | **3D characters** act it out on screen. **No speech bubbles.** The presenters say the lines themselves, in their own voice. |
| On-screen text | **No narrator sentences.** Only words and numbers that belong to the picture: the title, counters, labels on objects, years on the timeline, and the job badge. |
| Act 2 style | **Hybrid desktop**: a realistic (generic, unbranded) desktop with windows, where each window shows **live 3D content**. |
| Milestone photos | **Real photos** in a "Photos" window on the scientist's desktop (clicks 11–15), next to the DNA-helix timeline. Files go in `assets/photos/` (list in `assets/photos/README.md`); if a file is missing, the 3D recreation shows instead. |
| Pacing | **Clicker per beat.** Nothing advances on its own except idle loops. |
| Ethics scene | **None.** Keep to the script. |
| Ending | **Organ crop field**: the camera cranes up out of the lab to a sunset field of beating organs, then the sources roll as credits. |
| Machine | **Your own good laptop.** Full quality (bloom, reflections, soft shadows); loading Three.js from the CDN is OK. |
| Kept from BUILD-SPEC | Cinematic realistic look, "some blood" level, cold white lab with flicker, classic cartoon farmer, guards lift him with legs kicking, procedural Web Audio only, no downloaded assets, no build step. |

---

## 1. Run sheet (whole show at a glance)

Target length: **6 min** of speaking. **29 clicks.** "Beat" means one click.

| Beat | Script scene | What happens on screen | Approx. sec |
|---|---|---|---|
| 0 | — | Black "click to begin" screen (unlocks audio). The lab fades in with a slow push toward the shelf. | 20 |
| 1 | 1 The Lab | Camera glides closer. Flicker, hum, heartbeats. | 15 |
| 2 | 2 Title | Close-up of the beating-heart rat → glitch → **JOBS OF THE FUTURE: ORGAN FARMER** | 8 |
| 3 | 3 Wrong Farmer | Wide shot. The farmer is suddenly standing in the lab. Moo. He waves. | 8 |
| 4 | 4 Not That Type | Door hiss. The scientist walks in, stops, stares. Head tilt. | 10 |
| 5 | 5 Security | Scientist slams the red button. Room goes red, siren light spins, alarm whoop. | 6 |
| 6 | 6 Carried Out | Two guards march in, lift the farmer by the arms (legs kicking, pitchfork still in hand) and carry him out. | 10 |
| 7 | 6 → 7 | Door shuts. Alarm off, lights back to white. Silence. Scientist adjusts glasses, walks to his desk and sits. | 8 |
| 8 | 7 Let Me Show You | Over-the-shoulder shot, then the camera pushes **into the monitor**. The screen becomes the whole view: the desktop. | 6 |
| 9 | 8 Problem | Window "Transplant Waiting List" opens: 100,000 glowing figures fill it, counter rolls to **100,000+**. | 15 |
| 10 | 8 Problem | A new figure drops in every ~1.5 s (badge "+1 every 8–10 min, sped up"). Figures fade to dark. Day counter **13 / day**. | 20 |
| 11 | 9 Almost Real | Window "Timeline" opens: a rotating DNA helix. Camera flies to rung **1997**: a mouse with an ear-shaped scaffold. | 15 |
| 12 | 9 | Rung **2017**: a rat with a glowing pancreas → islet cells fly to a mouse → blood-sugar line flattens, "370 days". | 15 |
| 13 | 9 | Rung **2023**: a pig embryo with a small kidney glowing with human cells. The rat **morphs into a pig** ("it scaled up"). | 15 |
| 14 | 9 | Rung **2025**: a pig kidney on a patient silhouette with a day counter to **271**. A switch labelled **MAVS** flips OFF and the human cells multiply. | 20 |
| 15 | 9 | Rung **today**: a white clean-room farm building with pens. Counters: **$75–100M**, **125 organs / yr**. FDA stamp "CLINICAL TRIALS". | 15 |
| 16 | 10 Benefits | Window "Access": a long queue of figures dissolves into a single "ORDER" button. | 12 |
| 17 | 10 | Window "Your Own Cells": a patient's DNA strand matches the organ's DNA like a key in a lock (green check). | 12 |
| 18 | 10 | Window "Cost": a balance scale. $94k dialysis blocks drop in year by year; around **year 10** the scale tips against the **$1M** organ ("reported target price"). | 18 |
| 19 | 10 | Window "Black Market": a dark alley with a shady cooler. A legal delivery pod lights it up and the alley window closes. **5–10%** tag. | 12 |
| 20 | 11 Business | Window "Pipeline": a conveyor belt runs, stage by stage (see §4.11). | 25 |
| 21 | 11 | A delivery drone flies the pod to a hospital; coins fly back to the farm. Loop. | 10 |
| 22 | 12 Job | The camera pulls **back out of the monitor** into the lab. A holographic badge rises: **ORGAN FARMER · est. 2040s**. | 10 |
| 23 | 12 | Badge flips: **Daily tasks** (four icons animate). | 12 |
| 24 | 12 | **Skills** (five icons orbit the badge). | 12 |
| 25 | 12 | **Education** and **closest jobs today**, with the **~$45–51k** tag. | 15 |
| 26 | 12 Big question | A farmed organ hovers between two pedestals, **DRUG** and **HUMAN ORGAN**. It wobbles, then a stamp slams: **UNDECIDED**. Scene goes grey. | 20 |
| 27 | 13 Callback | Door hiss. The farmer is back in a lab coat over his overalls, pitchfork, thumbs up. Sparkle sting. | 8 |
| 28 | 13 | Scientist slowly facepalms. | 6 |
| 29 | Final | Camera cranes up through the ceiling into a **sunset field of beating organs** swaying like wheat. Silence apart from wind and heartbeats. | 15 |
| 30 | Sources | Credits roll over the field (movie style). Ends on black. | 20 |

The click on the start screen is **[CLICK 0]** in the presenter script; beats 1–30 are one click each.

---

## 2. Architecture

### 2.1 Files
```
index.html                  canvas, importmap, #overlay (HTML layer), #desktop (HTML desktop), loads js/main.js
css/style.css               overlay, desktop windows, title glitch, credits
js/main.js                  renderer, composer, director, input, render loop
js/director.js              global beat list, seek(n), next/prev
js/audio.js                 procedural Web Audio engine (hum, heartbeat, hiss, alarm, moo, glitch, whoosh, coin, stamp, wind)
js/post.js                  EffectComposer: RenderPass → UnrealBloom → Grain/Vignette/CA shader → Glitch (on demand) → Output
js/lib/materials.js         shared materials: wetOrgan, steel, acrylic, tiles, epoxyFloor, fabric, denim, plaid, labCoat, suit
js/lib/textures.js          canvas textures: veins, tiles, plaid, labels, desktop wallpaper, money, warning stripes
js/lib/organs.js            makeHeart, makeKidney, makeEar, makeLung, makeLiver, makePancreas (+ beat/pulse updaters)
js/lib/animals.js           makeRat, makeMouse, makePig, makePigEmbryo, morphRatToPig
js/lib/humans.js            makeHuman(rigOptions) + outfits: farmer, scientist, guard, patient silhouette
js/lib/poses.js             pose library + tween helper + walk cycle
js/lib/props.js             shelf, enclosures, IV bags, door, alarm button, siren, desk, monitor, chair, counters, fridge
js/sets/lab.js              the lab set (used in Acts 1 and 3)
js/sets/desktop.js          HTML desktop + window manager + scissor viewports for 3D inside windows
js/sets/field.js            sunset organ crop field (ending)
js/windows/waitlist.js      beats 9–10
js/windows/timeline.js      beats 11–15
js/windows/benefits.js      beats 16–19
js/windows/pipeline.js      beats 20–21
js/beats.js                 the ordered list of all 30 beats (the "script" in code)
```

### 2.2 Director: how clicks work
- `beats.js` exports an array. Each beat looks like `{ id, set: 'lab'|'desktop'|'field', enter(ctx, {instant}) }`.
- `enter` starts the beat's animations (GSAP-style timelines written as small tweens in `poses.js`). With `instant: true` it jumps straight to the end state.
- **Next (→, Space, PageDown, click, clicker):** if the current beat's animation is still running, **finish it instantly** first (so a nervous double-click never breaks anything); otherwise go to the next beat.
- **Back (←, PageUp):** `seek(n-1)` = reset the set, then replay beats `0..n-1` with `instant: true`. Every beat must therefore be **deterministic** (fixed random seeds).
- **Number keys + Enter:** jump to a beat (for rehearsal). `R` = replay the current beat. `B` = black screen toggle (for questions). `F` = fullscreen. `M` = mute. `H` = show/hide a tiny beat counter in the corner (hidden by default).
- Sets stay loaded the whole time (lab, desktop and field are built at startup behind a loading screen), so there are no load pauses mid-show.

### 2.3 Rendering
- Renderer per BUILD-SPEC (ACES, sRGB, PCFSoft shadows, pixel ratio ≤ 2).
- **Lab and field:** full post stack (bloom, film grain, vignette, slight chromatic aberration). The glitch pass is switched on only during beats 2 and 8.
- **Desktop:** the desktop itself is HTML/CSS (crisp text). Each window has a transparent content area. Every frame, `desktop.js` reads each open window's rectangle and draws that window's own mini-scene into it with `renderer.setViewport` + `setScissor`. Windows can open with a scale-up animation and be dragged a little by an "invisible hand" for realism.
- **Monitor dive (beat 8):** the lab monitor's screen material uses a `WebGLRenderTarget` showing a screenshot-like canvas of the desktop. The camera dollies until the monitor fills the frame, a quick glitch masks the switch, then the real HTML desktop takes over at the same framing. Beat 22 reverses this.
- **Performance targets:** 60 fps at 1080p on your laptop. Use `InstancedMesh` for anything counted in hundreds or more (figures, field organs, wheat). The shelf has ≤ 15 rats.

### 2.4 Audio (procedural, `audio.js`)
| Sound | How | Used in beats |
|---|---|---|
| Lab hum | 60 Hz + 120 Hz sine, low gain, slight LFO | 0–8, 22–28 |
| Fluorescent buzz | band-passed noise gated by the flicker | whenever the panel flickers |
| Heartbeat | two short low sine thumps (lub-dub), synced to the heart mesh | lab, field |
| Monitor beep | short 1 kHz blip on each ECG peak | lab |
| Glitch | bit-crushed noise burst | 2, 8, 22 |
| Moo | sawtooth with pitch bend + formant filter | 3 |
| Door hiss | white noise, high-pass sweep | 4, 7, 27 |
| Alarm | two-tone whoop, square wave | 5–6 |
| Footsteps | filtered clicks | 4, 6, 7 |
| Whoosh | noise sweep | dives, window opens |
| Coin | two high sines | 21 |
| Stamp | low thud + noise | 15, 26 |
| Sparkle | bright arpeggio | 27 |
| Wind | slow-filtered noise | 29–30 |
- Master gain with `M` mute. The presenters talk over everything, so keep music-level sounds **quiet** (they must never cover a speaker). Loud sounds only where the script has silence: moo, alarm, door.

---

## 3. Shared building blocks

### 3.1 Organs (`organs.js`)
All use the `wetOrgan` material: MeshPhysicalMaterial, clearcoat 1, clearcoat roughness 0.1, a canvas vein map + bump, and vertex-noise displacement.
- **Heart:** a deformed sphere with lobes, plus aorta and vessel tubes; beats at ~70 bpm by scaling 1 → 1.08 → 1 twice (lub-dub). Also emits a `beat` event for audio.
- **Kidney:** a bean shape (sphere squashed and bent with a sine), maroon, slow pulse.
- **Ear:** a lathe/extruded helix shape, pale flesh, no pulse (1997 scaffold). Reused in beat 11.
- **Lung lobe:** spongy pink, with breathing scale.
- **Liver:** a wedge, dark red-brown.
- **Pancreas:** an elongated lumpy tube, pale pink-yellow, with an optional glow for beat 12.
- Each comes with an optional **base**: a raw tissue ring plus a blood-seep disc (BUILD-SPEC gore level).

### 3.2 Animals (`animals.js`)
- **Rat / mouse:** a capsule body, cone head, ears, eyes, a tube tail, sheen fur. Idle animations: breathing, occasional head twitch, nose wiggle. The mouse is a 0.6× rat.
- **Pig:** rounded body, snout cylinder, triangle ears, curly tube tail, pink skin. Idle animation: snuffle.
- **morphRatToPig:** cross-fade + scale. The rat shrinks into a puff of particles while the pig grows out of the same spot (cheap and readable).
- **Pig embryo:** a translucent sphere of small cells (instanced) with a glowing kidney bud.

### 3.3 Human characters (`humans.js`, `poses.js`)
- One rig for everyone: hips → spine → chest → neck → head; shoulders → upper arm → forearm → hand; hips → thigh → shin → foot. Built from capsules and rounded boxes, each joint a pivot `Group`.
- **Slightly stylized** (big hands, simple faces: eyes, brows, mouth as small meshes) so they read from the back of the class.
- **Outfits:**
  - **Farmer:** straw hat (a lathe disc with a woven canvas texture), plaid shirt (canvas plaid), denim overalls with straps and buttons, rubber boots, pitchfork, a wheat stalk in the mouth that bobs while he chews. Later: lab coat over the overalls.
  - **Scientist:** white lab coat (a flared skirt cylinder from the chest down), glasses, blue gloves, ID badge, neat hair.
  - **Guards (×2):** scale 1.25, black suits, white shirt, black tie, sunglasses, earpiece cable, stone face.
  - **Patient silhouette** (beat 14): a translucent blue figure lying down.
- **Pose library:** `idle`, `wave`, `chew`, `walk` (cycle), `stop`, `stare` (slow head tilt), `slamButton`, `pointOut`, `adjustGlasses`, `sitDown`, `typing`, `armsUp` (being lifted), `legKick` (cycle), `march` (stiff cycle), `thumbsUp`, `facepalm`.
- Tween helper: `tweenPose(rig, pose, seconds, ease)`. Mouths open and close only as gestures (no lip sync, because the presenters speak).

---

## 4. Beat by beat

Camera notes use the lab layout: the **shelf** on the back wall, the **door** on the left wall, the **red button** beside the door, the **scientist's desk** front right facing the shelf, open floor in the middle.

### 4.1 Beats 0–1: The Lab
- Set: exactly per BUILD-SPEC "Scene 1" (3-shelf wall unit, 4–5 acrylic enclosures per shelf, rats carrying a heart, kidney, ear, lung or liver, IV lines, labels like "CARDIAC-03", green/amber LEDs, flicker panel, stainless props, the ECG monitor).
- Beat 0: black screen, "click to begin" in small grey type. Click → audio starts, fade in over 3 s, slow 20 s push-in with a slight handheld drift.
- Beat 1: the camera glides down to shelf height, drifting along the middle shelf so the class sees the rats up close. The flicker gets more frequent.
- Done when: it looks unsettling and clean, every organ moves, the hum + heartbeat are audible but quiet.

### 4.2 Beat 2: Title
- The camera settles on CARDIAC-03 (the biggest beating heart). Heartbeats get louder for 3 beats.
- Glitch pass bursts for 0.6 s with a glitch sound; the title appears in HTML over the 3D: **JOBS OF THE FUTURE** (small, letter-spaced) / **ORGAN FARMER** (large, a cold white with a red chromatic split, a slight per-letter jitter). It stays until the next click.

### 4.3 Beat 3: The Wrong Farmer
- Hard cut (glitch frame) to a wide shot from the desk corner. The farmer stands in the middle of the floor, chewing wheat, pitchfork upright.
- Moo plays. 0.5 s later he gives a big wave at the camera.
- Comedy detail: a few loose straws on the spotless floor around his boots, plus a tiny fly circling his hat.

### 4.4 Beat 4: Not That Type
- Door hiss. The sliding door opens; the scientist walks in (walk cycle, 2 s), stops mid-step, stares at the farmer. A slow head tilt. The farmer keeps chewing.
- Camera: a medium two-shot, slow push. Hold.

### 4.5 Beat 5: Security
- The scientist turns without breaking eye contact and slams the red button with the flat of his hand.
- All the white lights dim to 20 %, a red rotating spotlight (the siren on the ceiling) sweeps, red emissive strips pulse, alarm whoop plays. Camera shake for 0.3 s on the slam.

### 4.6 Beat 6: Carried Out
- The guards march in through the door in step (stiff march cycle). They stop either side of the farmer, grab his arms and lift him 30 cm off the floor (`armsUp`). His legs kick (`legKick` cycle), the pitchfork stays in his hand, the wheat bobs wildly.
- They carry him out through the door (he faces the camera on the way out). The alarm continues.

### 4.7 Beat 7: Silence
- Door shuts. Alarm stops, red off, white lights return with one flicker. A 1 s pause with the hum only.
- The scientist adjusts his glasses, turns, walks to his desk, sits down and starts typing.

### 4.8 Beat 8: Into the computer
- Over-the-shoulder shot of the scientist's monitor (the desktop is visible on it). The camera pushes in past his shoulder; glitch + whoosh at the moment the screen fills the frame; hand-off to the HTML desktop at the same framing.
- Desktop: a clean, generic OS look (no real brand names or logos): a blurred lab-teal wallpaper with a subtle helix, a taskbar with a clock, a few folder icons ("Specimens", "Orders", "Research").

### 4.9 Beats 9–10: The Problem (`waitlist.js`)
- Beat 9: a window titled "Transplant Waiting List — USA" opens. Inside: a dark 3D space where **100,000 small glowing figures** (instanced, 2 triangles each, billboarded) pour in and settle into a huge crowd seen from above. The camera slowly pulls back to show its scale. Big counter in the window corner rolls 0 → **100,000+**.
- Beat 10: a second, smaller window: "Live". A new figure drops into the crowd every ~1.5 s with a soft tick; a badge reads "+1 every 8–10 min (sped up)". Every few seconds, one figure in the crowd fades from teal to dark grey; a day counter ticks **13 / day**. The fading is slow and quiet; let it be sad.

### 4.10 Beats 11–15: It's Almost Real Right Now (`timeline.js`)
- A tall window "Timeline". Inside: a slowly rotating **DNA double helix** made of instanced spheres and rods. Each milestone is a rung with a floating 3D diorama on a small glass plinth and a year label.
- Beat 11 · **1997:** a mouse with an ear-shaped scaffold on its back. A small tag: "cartilage scaffold — not a real ear" (accurate to the research).
- Beat 12 · **2017:** a rat with a glowing pancreas. Glowing islet particles flow out along an arc into a small mouse; a tiny blood-sugar line graph beside it goes from spiky to flat; label **370 days**.
- Beat 13 · **2023:** a pig embryo (translucent cell ball) with a kidney bud that glows teal ("human cells"). Then the rat from beat 12 slides over and **morphs into a pig**, label "rats → pigs: human-sized organs".
- Beat 14 · **2025:** the translucent patient silhouette with a pig kidney glowing in place; a day counter runs to **271**. Next to it a big toggle switch labelled **MAVS** flips to OFF and the teal human cells in a mini embryo multiply quickly.
- Beat 15 · **Today:** a small white clean-room building with a cutaway roof showing pens of pigs. Counters: **$75–100M** build cost, **125 organs / yr**. A stamp slams down on a document: "FDA CLINICAL TRIALS".
- Between rungs, the camera flies smoothly up the helix (1.2 s, ease in-out).

### 4.11 Beats 16–19: Benefits (`benefits.js`)
Four windows open one per click, tiled 2×2; the previous ones stay visible but dim.
- Beat 16 · **Access:** a long single-file queue of figures. They dissolve into particles that reform into one glowing "ORDER" button; a cursor clicks it.
- Beat 17 · **Your own cells:** two DNA strands (patient and organ) slide together and the base pairs lock with green flashes; a green check appears. A red "rejection" X fades away.
- Beat 18 · **Cost:** a 3D balance scale. On the right pan, a gold block labelled **$1M (reported)**. On the left pan, grey blocks labelled **$94k** drop in one by one with a year counter. At **year 10–11** the scale tips. Small text: "dialysis cost per year (Medicare)".
- Beat 19 · **Black market:** a dark, wet alley with a buzzing streetlight and a shady cooler. A clean white delivery pod descends with light; the alley darkens and the window closes itself. Tag **5–10% of kidney transplants (WHO est.)**.

### 4.12 Beats 20–21: How the business works (`pipeline.js`)
- A wide window "Order #4471 — Pipeline". A side view of a factory conveyor belt with 7 stations; each station lights up as the item reaches it (about 2.5 s per station) and a station label appears:
  1. **Hospital order:** a tablet with an order form, a red "URGENT" tag.
  2. **Patient cells:** a blood vial with a barcode.
  3. **Stem cells:** the vial flows into a flask of glowing spheres.
  4. **Empty slot (CRISPR):** an embryo with a puzzle-piece-shaped gap; a laser-like "scissors" snips a DNA strand.
  5. **Inject:** a pipette fills the gap with glowing cells; the puzzle piece clicks in.
  6. **Grow:** a pig in a clean pen; a progress ring fills while the organ inside glows bigger.
  7. **Harvest + pack:** the organ goes into a sealed perfusion pod (a rounded box, a small screen, a clear lid with fluid).
- Beat 21: a small drone lifts the pod, flies to a hospital building at the right end of the window; coins fly back along the belt into a farm piggy bank (pun allowed). This loops while the presenter talks.

### 4.13 Beats 22–25: The Job
- Beat 22: reverse monitor dive: glitch → the 3D lab, the camera pulls back from the monitor past the scientist (who is now gone; the lab is empty). A holographic ID badge (a transparent teal plane with scanlines) rises in the middle of the floor: **ORGAN FARMER · est. 2040s**, with a pitchfork-and-DNA logo.
- Beat 23 · **Daily tasks:** the badge flips; four holo icons appear around it with labels: monitor organ growth (a pulse line), keep it sterile (a shield with a droplet), care for the animals (a pig head), hospital orders (a clipboard).
- Beat 24 · **Skills:** five icons orbit the badge: biology, genetics/CRISPR, vet care, data & AI, ethics.
- Beat 25 · **Education + closest jobs:** a graduation cap with "Biotech / vet-science degree + lab cert", then three small job cards slide out: Animal Technician (**~$45–51k**), Research Veterinarian, Barrier Technician.

### 4.14 Beat 26: The big question
- The holo icons dissolve. Two stone pedestals rise: **DRUG** (left, a teal glow, a pill icon) and **HUMAN ORGAN** (right, a red glow, a "NOTA 1984" plaque).
- A farmed heart floats between them, wobbling toward one then the other. A rubber stamp drops from above with a thud: **UNDECIDED**. The scene's color drains to grey (desaturate in the grain pass) and holds.

### 4.15 Beats 27–28: The Callback
- Color returns. Door hiss: the farmer walks in wearing a lab coat **over** the overalls (still in the straw hat, still with the pitchfork and wheat). He stops center, gives a big thumbs up, and a cartoon sparkle glints off a "CERTIFIED" badge on his coat.
- The scientist (who walks in from the desk side with him, or is already standing by the desk) stares.
- Beat 28: the scientist slowly raises a hand and facepalms. A 1 s hold.

### 4.16 Beat 29: Final shot (`field.js`)
- The camera cranes straight up through the lab ceiling (a short fade through white light), keeps rising and tilts down: the lab is a small white building in the middle of **farmland at sunset**.
- Rows and rows of "crops" stretch to the horizon: stalks with **beating hearts, kidneys and lungs** where the cobs would be, swaying in the wind (instanced, a vertex-shader sway, staggered beat phase). A warm orange sky, low sun, long shadows, light haze, wind sound, soft heartbeats.
- No text on screen. The presenter delivers the final line here.

### 4.17 Beat 30: Sources
- Credits roll up over the dimmed field, movie style: the title, the group members' names (placeholder list to fill in), then the sources from the script's sources slide. End on black after the last line.

---

## 5. Build order (milestones)
Each milestone ends with the checks in §6 passing before moving on.

| # | Milestone | Contains | Beats playable |
|---|---|---|---|
| M0 | Shell | index.html, main.js, post.js, director, input keys, start screen, audio engine with 2 test sounds | 0 |
| M1 | Lab set | lab.js, props, materials, textures, rats, all organs, flicker, hum, heartbeat | 0–1 |
| M2 | Title | glitch pass, title overlay, heartbeat swell | 2 |
| M3 | Characters | humans.js rig, all outfits, pose library, walk/march/kick cycles | — |
| M4 | The skit | beats 3–7 including door, button, siren, carry-out, sit-down | 3–7 |
| M5 | Desktop + dive | monitor render target, dive transition, desktop.js window manager, scissor viewports | 8, 22 (dive only) |
| M6 | Waitlist | 100k instanced figures, counters | 9–10 |
| M7 | Timeline | helix, five dioramas, rat→pig morph, MAVS switch | 11–15 |
| M8 | Benefits | four windows | 16–19 |
| M9 | Pipeline | conveyor, 7 stations, drone, coins | 20–21 |
| M10 | Job + big question | holo badge, icons, pedestals, stamp, desaturate | 22–26 |
| M11 | Ending | callback beats, field, crane shot, credits | 27–30 |
| M12 | Polish | sound mix vs. voices, timing pass with the presenter script, back-navigation test, backup recording | all |

---

## 6. Checks (every milestone)
1. Serve with `python -m http.server 8123`; every file returns HTTP 200.
2. `node --check` on each JS file.
3. Playwright: open the page, press through to the new beats, screenshot at 1920×1080 and 1280×720, **zero console errors**.
4. Back-navigation: from the last built beat, press ← to beat 0 and → back again; every state matches.
5. Double-click spam on each beat does not break anything (animations finish instantly).
6. FPS stays at or above 55 on the busiest beat (log `renderer.info` and frame times).
7. No external URLs except the unpkg Three.js import.

---

## 7. Show day checklist
- Use Chrome. Open the page from the local server, press `F` for fullscreen, check the projector resolution.
- Laptop plugged in, sleep/screen saver off, notifications off (Do Not Disturb).
- Audio: laptop → room speakers, test volume at beat 5 (the loudest) so it's loud but not painful.
- Clicker tested (it sends PageDown/PageUp or arrows; all work).
- Keep `B` (black screen) in mind for questions and `number + Enter` to recover to a beat.
- **Backup:** a screen recording of the full click-through (one video per beat or one long one) on a USB stick, in case the laptop or browser fails.
- Rehearse with `PRESENTER-SCRIPT.md` at least twice with the real clicker. Whoever clicks should have the script.

---

## 8. Risks and fallbacks
| Risk | Fallback |
|---|---|
| Characters look stiff | Stylize harder (bigger heads/hands, snappier poses with overshoot); comedy timing matters more than realism. |
| 100k figures too slow | Drop to 30k figures and show "×3" scale text inside the counter. |
| Monitor-dive switch looks jumpy | Cover the switch with a 6-frame glitch + white flash. |
| A beat runs longer than the speaker | All beats end in a calm idle loop, so the speaker can take as long as they like. |
| Somebody clicks too early | First click finishes the animation; nothing is skipped by accident. |
| Wifi down at school | Copy `three.module.js` + the needed addons into `vendor/` and point the importmap there (10-minute job; do it before the day). |
| Facts questioned | Numbers on screen match the script, the sourced research, and use "reported"/"est."/"sped up" where the research does. |

---

## 9. Still open (fill in later)
- Group member names and who says which part (the presenter script uses **P1–P4** placeholders).
- Final title font choice (default: a bold condensed sans from the system stack; no web fonts are downloaded).
