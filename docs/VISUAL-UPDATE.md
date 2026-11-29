# Maritime presentation update

This update extends the existing game and retains its campaign IDs, routes, cookies, controls, language switching and save format. The content catalog now has 77 buildings: the original 75 plus the ceremonial flagpole and seaside palace. Old nations without saved heraldry use a complete default design derived from their national colour.

## Art direction and menu audit

The existing menu used self-hosted Cinzel/Manrope, dark maritime teal and warm gold, an original harbor panorama, centered branding and a long action stack. Its campaign creation, join, resume, recovery, guide and opt-in audio flows remain. The new home layout puts the invitation and generated emblem beside a compact action panel on desktop and stacks them on phones. The original game-art background is retained with warmer sunset tones, accessible gold buttons, visible keyboard focus and reduced-motion support. Design variance 5, motion intensity 3, visual density 3: a native CSS evolution of this game's existing visual language, not a third-party design-system replacement.

## Flags, territory and landmarks

- The settings editor supports three colours, six patterns, six emblems, three shapes and four presets with a live canvas preview. Apply the design with **Save national flag**. The server validates it and saves it on the nation. National colours and designs are public; private inventories and finances remain filtered.
- Flags use subdivided cloth with wind displacement and appear on civic squares, palaces, army standards and ships. Ceremonial flags are buildable from Age 1 inside the settlement claim.
- Civic centers include a central tall banner, stepped plaza, colonnade and petunya flower beds. The Age 2 palace has a broader courtyard, wings and a grander skyline. Residential class and building upgrades change height, floors, annexes and roof/tower silhouettes while respecting the authoritative ground footprint.
- Construction now shows foundations, stored timber, scaffolds and staged walls/finishing. It changes at 30% and 72% completion; roads keep their own ground surface instead of receiving building scaffolds.
- Territory tint, borders and labels follow land and appear on the minimap. Enemy claim metadata is sent only when a city/port is actually visible. No settlement inventory or population accompanies it. Fog remains server-filtered, with explored/current visibility and moving cloud layers.

## Coast and fleet

The eight existing ship types now have distinct hull dimensions, mast counts, cargo/deck layouts or armament. Steam freighters and ironclads have funnels and drifting smoke; sailing vessels have separate rigging and sail arrangements. Ships carry the saved national flag, gently rock on the water and show a wake while moving. Shore water has shallows, specular ripples and traveling foam bands. These are visual changes; navigation and combat statistics remain defined by the simulation catalog.

## Sound and generated icon

Eighteen existing original audio recordings were remastered offline with warm EQ, softer high frequencies, controlled dynamics and measured peaks. UI research/diplomacy/select cues now use short sailcloth, coin and timber stems rather than the former chime-like notes. Playback adds small pitch variation and quieter UI levels. Audio still requires a user gesture and remains independently controllable by bus; there is no oscillator fallback. Original authoring prompts/providers and updated hashes, durations, loudness measurements and processing notes are in `audio-assets.json`; `tools/remaster-audio.mjs` reproduces the processing from its retained originals.

The new palace/banner/ship/flower emblem was generated with the built-in imagegen tool. Its exact prompt and SHA-256 are in `assets.json`. The generated PNG is `apps/web/public/assets/campaign/petunya-icon-v2.png`; 256px menu, 64px favicon and 180px home-screen derivatives are included beside it. The previous icon remains available for legacy references.

## Verification and practical limits

`npm test`: 99 passed, zero failed, one explicit local-WebSocket skip because the environment denied binding. The four new regressions cover heraldry validation/persistence/seat ownership, backward-compatible flag defaults, public/private field filtering, undiscovered claim privacy and the two new catalog entries. Production build and content checks passed.

Firefox desktop/mobile menu, campaign creation controls and Turkish switching passed. The actual flag editor passed pattern/emblem/shape submission and narrow-width checks. Five native-geometry/component previews and three menu/form screenshots were captured. High graphics now enables camera-local soft building shadows. Firefox capture tools render native model geometry through Three.js's SVG renderer. Geometry previews are labelled as previews. This execution environment cannot create a Firefox WebGL2 context, so complete in-world raster/shader acceptance and hardware profiling are not claimed. Browser listening acceptance of the remastered audio remains open.

Published to https://petunya-wars.vercel.app as production deployment `dpl_4Ub2LLsB2hXRwdVp6nwKpkxdZ5S7`. The existing project API credential was supplied through the process environment. The remote build passed; live HTML, API health, the 77-building content hash and the generated favicon were verified. See `visual-deployment-verification.json`.
