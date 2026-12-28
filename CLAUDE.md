# Terraria-Style Interactive Portfolio — CLAUDE.md

## Vision
A 2D side-scrolling Terraria-inspired interactive portfolio for **Mohamad Fikri (Fikri)**, deployed via Cloudflare Pages (`fikkkkkkkkkk.site` / `github.fikkkkkkkkkk.site`).
**90% Terraria feel:** pixel art, parallax sky/hills, one cozy multi-room/multi-floor surface house, interactive furniture, grab-and-use tool rack, breakable blocks, and a bottom hotbar that walks the character to each station.
All art is original and generated in code (`src/game/art/`); no assets, names or characters from Terraria itself.

## World Layout (ALL Portfolio Content Lives in One Cozy House)
- **One Terraria-style house** (wood-block frame, wooden back walls, stepped shingle roof, chimney, torches, banners) with three levels (4 blocks of headroom each), a door on each side, and **platform stairs** between levels:
  - **Outside:** two Viking-style banners (raven, wolf-tooth bands; original art) hung from the upper floor's beam line on both outer walls, beside the doors, potted plants by both doors, Signpost ("Fikri — CS Undergrad & Web Dev"; decoration only, not interactive), **Mailbox** by the front door (Contact & CV, no internship line, + a message form → `functions/api/contact.ts` emails it via Resend; needs `RESEND_API_KEY`, `CONTACT_TO`, `CONTACT_FROM` in Cloudflare Pages env vars), campfire, lamppost.
  - **Every room** has one wall **light switch** for all its lamps/chandeliers; the lamps themselves can't be clicked (torches are never switched; they only light the basement and stair landing). **Chairs and the sofa** can be sat on (click; any movement key stands up).
  - **Ground floor — Bedroom:** bed (sleep: lie down + full-screen night/sunrise transition, flips day/night), standing lamp (the room's only light), **tool rack** on the wall right above the window (Pickaxe / Axe / Gold Pickaxe), grandfather clock (click to toggle ticking; louder as you walk closer), **wardrobe** (outfit picker: hair, hair colour, headwear, clothes, pants, shoes; Reset returns to Fikri's default look; saved in localStorage).
  - **Ground floor — Living/dining room:** fireplace (click to light / put out; Home opens from hotbar slot 1) + sofa, **jukebox** (music only), dining table with chairs facing it, chandelier (only light), stairwell up and down on the right.
  - **Upper floor — Study:** centred chandelier, writing desk with an always-lit candle (also Contact), two **bookshelves** (left: Education, right: Experience), **weather station** (clear → windy → rain → storm → snow).
  - **Upper floor — Trophy room:** trophy shelf + medal board (ARC 2026 Humanoid Football Challenge — 2nd Place, First Class Category, Team Yang Tu, UNISEL) and a Booster-K1-style humanoid robot display (original drawing, no logos; clicking it shows only the robotics award, the achievement marked `robot: true`).
  - **Basement (underground), left to right:** crates and a barrel, the **storage chests** (one per project in `projects`, centred between the barrel and the workbench; only projects with a public repo are listed, except FinanceFlow, the final-year project, shown without a repo link), then the workshop round the furnace under the chimney: **workbench** (Skills) on its left, anvil (decoration) on its right; cobwebs in the two ceiling corners.
- **One chimney:** the fireplace, its brick breast, the roof stack (X21–22) and the basement furnace share one column.
- **Windows** are small (2×1 blocks, 2 blocks above the floor) and let daylight in; ground and upper floors share the same wood back wall; the upper floor's side walls and the door/arch headers (incl. the bedroom | living divider) are horizontal planks like the floors; the basement is stone brick.
- **Critters** (`src/game/critters.ts`, art in `art/critters.ts`): chickens and birds in the yard (they roost at night), 22 more birds perched in the trees (`WorldScene.perchBirds`: crown tops, branch tufts, then crown shoulders; 25 birds in all; they fly off when approached, return later, and settle on the ground if their tree is chopped), fireflies after dark, mice and hanging spiders in the basement, geckos on the walls; they shy away from the player.
- **Ambience:** chimney smoke, swinging clock pendulum, door creaks, footsteps that match the floor (wood / stone / grass), landing dust, a blanket over the sleeping player.
- **Underground Layer (Just for Fun):** Dirt, stone, ores, caves. Zero required portfolio content outside the house. House blocks are unbreakable.
- **Trees:** broadleaf only (no pines), in and around the fenced plot; crowns never overlap (`plantTree` spaces them by `CROWN_W`, 4.5 / 5.5 / 6.5 blocks for the three sizes), so about 12 stand in view. Trunks 4–9 blocks with root flares; the trunk tiles run up into the crown (the crown art has no trunk of its own, so the bark is one colour). Terraria-like style (original art): each crown is one rounded, scalloped leaf mass lit from the top-left; trunks get 0–2 short leafy side branches (`treebranch`, seeded by the tree's x). Two crown shapes × three sizes (`canopy{shape}_{size}`); snow settles on the leaves too.
- **Fires:** the fireplace and campfire start lit; click (or E) to put out / light them: flames catch over ~1.4 s (sheet frames 5–7; 4 = burnt out) with the `fire-ignite` recording, and go out with `fire-stop` and smoke (synthesised fallbacks if they fail to load). Rain or a storm puts the campfire out and it can't be lit until the rain stops (snow doesn't); the fireplace's light, glow, sound and chimney smoke follow it.
- **Parallax hills** are drawn once each (not tiled downwards) with solid colour (`HILL_FILL`) below, so low ground never shows the edge of the image.
- **Environment:** day/night starts from the visitor's local time (day 07:00–19:00); weather particles only fall where the sky is open; snow slowly caps every sky-exposed block (ground, roof) and melts after; all sound starts off.
- **Sound files:** world sounds are Pixabay recordings in `public/sounds/` (fire, fire-ignite, fire-stop, rain, thunder, wind, chicken, bird, mouse, clock; Pixabay licence, no credit required). Short clips are decoded once; rain, wind and clock are streamed `<audio>` loops that only play while audible (nothing downloads until sound is on). Music and UI effects stay synthesised; each recording falls back to the old synthesised sound if it fails to load.
- **Sound:** the speaker button in the help panel opens **Sound settings**: a master **Sound** switch (starts off; everything below needs it), then Music (jukebox), Fire, Clock ticking, Weather (rain, wind, thunder) and a Living creatures dropdown (Chickens, Birds, Mice), saved per device (`fikri-sound`). The jukebox toggles Music only (and switches Sound on if it was off); clicking the clock toggles Clock ticking. One-off sounds get a short-lived emitter that is unplugged afterwards (`oneShot`), and the rain recording goes through a compressor to flatten its crackly spikes. World sounds (clock, fireplace, campfire, animal calls, thunder) are positional (`WorldScene.hear`): quieter with distance, halved and muffled by each solid block in between, panned left/right. Rain, wind and thunder are muffled under the roof and more so underground. A thunderstorm is heavier than rain: louder, the rain recording slowed to 0.8× (deeper drops) with the synthesised rain roar underneath. Wind is strongest in Windy weather (trees sway, leaves blow), present in storms.

## Core Mechanics
1. **Movement:** `WASD` / Arrow keys / Space (coyote time + jump buffering, 1-tile auto step-up). Walk into stairs to go up them (Terraria-style); hold `S`/down while walking to pass them; `S` while standing still drops through platforms or off stairs. Click empty space to walk there.
2. **Tools & Mining:** Grab a tool from the rack. **Hold left-click** on a block in reach to swing, crack and break it. Pickaxes mine dirt/stone/ore (gold/crystal need the Gold Pickaxe); the axe chops trees. `Q` stows the tool.
3. **Interacting:** Click furniture to interact (keys only stand down while a *text* field has focus: `isTyping` in `bus.ts`, so tick boxes and buttons don't block E / Q / 1–5); if out of reach the character walks there first. The usable item next to the player gets a pulsing outline and a hint box (`updateNearby` in WorldScene): press `E` or click the hint on PC; on touch screens a round ✋ action button appears above the jump buttons.
4. **Toggles:** bed (sleep: day/night) and weather station, mirrored by the day/night and weather buttons in the help panel; jukebox (music) and grandfather clock (ticking) in the world; room light switches. All sound is controlled from the speaker button's **Sound settings** panel.
7. **Bounded plot:** the player (and camera) stay between the fences at `BX0`/`BX1` in `world.ts`; the sky and parallax hills keep scrolling beyond.
8. **First-visit tour:** `src/ui/tour.ts` spotlights the hotbar, controls and help panel once per device (`fikri-tour-done` in localStorage); "Replay the tour" is in the help panel.
5. **Phones:** touch buttons (◀ ▶ ▼ ▲) appear on touch screens; in portrait a "turn your phone" screen shows (Android also gets a fullscreen + landscape-lock button; iPhone cannot be locked by a web page).
6. **Hotbar Navigation:** Bottom hotbar slots 1–5 (Home, Skills, Projects, Achievements, Contact) walk the character to the station, highlight it and open its modal. No top navbar.

## Tech Stack
- Phaser 4 + TypeScript + Vite
- HTML + Tailwind CSS v4 overlay (modals, hotbar, tooltips — never canvas text)
- Procedural 16-bit pixel art: 16 art pixels per block, shown on 32px game blocks (each art pixel = 2×2). Drawn in detail, reduced with a pixel-safe downsampler (`pixelSheet`/`pixelCanvas` in `art/util.ts`) and outlined; face features are drawn on the 16px grid so they stay clean; wide Terraria-like view (~24 blocks tall), `pixelArt: true`, integer camera zoom, tile light map with warm glows

## Code Map
- `src/data/portfolio.ts` — ALL portfolio copy, projects, skills, links (edit here)
- `src/game/world.ts` — tile types, world generation, house layout, stations
- `src/game/art/` — procedural textures: `tiles.ts`, `character.ts` (player + robot), `furniture.ts`, `critters.ts`, `sky.ts` (sky, hills, weather, UI icons), `util.ts`, `index.ts` (`buildArt()`)
- `src/game/audio.ts` — music and UI effects (synthesised), positional world sounds from `public/sounds/`
- `src/game/critters.ts` — ambient animals and fireflies
- `src/game/WorldScene.ts` — rendering, player physics, input, mining, lighting
- `src/ui/ui.ts` — hotbar, modals, wardrobe, sleep transition, tooltip, toasts
- `src/ui/tour.ts` — first-visit onboarding tour
- `src/bus.ts` — event bus between game and UI
- `legacy/` — the previous static portfolio (not deployed)

## Deployment (Cloudflare Pages)
- Repo `Fikkkkkkkkkk/portfolio`, build command `npm run build`, output directory `dist`
- Custom domain configured in the Cloudflare dashboard
- Static files go in `public/`; everything else is bundled by Vite

## Coding Rules
- Never put readable portfolio text inside `<canvas>`; always use dark-themed HTML/Tailwind modals.
- Keep world data, projects, skills, and links in `src/data/portfolio.ts`.
- No top navigation bar. The bottom hotbar is the only persistent nav.
- Run `npm run build` after each milestone and make sure it passes.
