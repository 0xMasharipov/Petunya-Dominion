# Game assets

## Generated coin image

File: `apps/web/public/assets/compass-coin.png`

Created using the built-in image generation tool, with a transparent background. The delivered PNG is included in this repository and used for gold throughout the interface.

Exact prompt:

> Use case: stylized-concept. Asset type: transparent UI resource coin icon for a low-poly medieval island strategy game Petunya. One single beautiful three-dimensional golden coin, circular gold doubloon with a sculpted eight-pointed nautical compass rose embossed on front, a thick ridged rim, subtle facet-cut polygon surfaces, at a slight isometric perspective, warm golden metal lit from upper left, clear legible silhouette at small UI icon sizes, centered with comfortable transparent padding. No lettering, no background, no additional objects. High-quality polished game asset with actual transparent background.

## Procedural assets

Legacy practice buildings, trees, mountains, ships, citizens, roads, walls, gardens, and flags are created from editable native geometry in `apps/web/src/game/world.ts`. Construction menu images are rendered from those same models on startup. The multiplayer world uses `apps/web/src/campaign/world.ts`. These are functional game objects, not pre-rendered background illustrations.

The ten legacy practice variants in `apps/web/src/game/data.ts` are Terracotta, Sea glass, Harbor blue, Golden ochre, Heather, Olive grove, Wild rose, Slate, Limestone, and Pine. Tree variants change both foliage colors and crown forms. Walls use the selected palette and alternating orientation. Most buildings use the selected color on their roofs or awnings.

Campaign villagers and soldiers are original procedural low-poly geometry in `apps/web/src/campaign/people.ts`: faceted heads, hats/helmets, tunics, aprons/belts, boots, articulated limbs and soldier weapons. Body parts are instanced across each crowd. Cosmetic villagers sample the owned population and walk on land around occupied homes, preferring roads and avoiding building footprints. Infantry companies display eight soldiers, artillery displays four crew plus a cannon, and embarked troops are hidden. Crowds stop during campaign pauses. These visuals do not create additional simulation units or alter population.

Campaign building models in `apps/web/public/assets/campaign/models/` come from Kay Lousberg's **KayKit: Medieval Hexagon Pack (1.0)** under CC0. The original license is retained at `apps/web/public/assets/campaign/models/LICENSE-KayKit.txt`. `models.ts` loads shared templates with procedural fallbacks and releases their GPU resources when the world closes. Campaign terrain, shore water, fog, textured roads, flags, cannons and merchant ships are implemented in the campaign renderer and its `environment.ts` / `models.ts` helpers.

Flags are procedural CanvasTexture assets, with an equivalent CSS and Phosphor preview in the editor. Six presets are included: The Petunya Isles, The Golden Fleet, Crimson Crown, Verdant Republic, The Silver Coast, and Sunward Company. Players can change both colors, nation name, pattern, and emblem.

Interface symbols use the Phosphor icon family. Fonts are self-hosted Manrope and Cinzel. Both game modes use the shared generated soundtrack and effects described below; audio is disabled until the player enables it.

## Soundtrack and effects

Eighteen original audio assets cover harbor and village ambience, troop movement and combat, action notifications, and three music cues. ElevenLabs supplied seven effects directly; Pollinations supplied eight effects using ElevenLabs SFX v3 and three music tracks using Stable Audio Medium. The files are in `apps/web/public/assets/audio/`. Exact prompts, models, durations and hashes are recorded in [the audio manifest](docs/audio-assets.json), with controls, costs and reproduction instructions in [the audio guide](docs/AUDIO.md). The browser loads packaged audio and never calls a generation API.

## Campaign artwork and README banner

The menu panorama, map illustrations and 32 commodity icons are documented with exact prompts, dimensions and hashes in [docs/assets.json](docs/assets.json).

The README banner is original cover illustration generated with the built-in image-generation tool, saved at `docs/images/petunya-banner.png`. It is promotional art rather than a gameplay screenshot. Its exact prompt, original output dimensions and SHA-256 are recorded in [the banner provenance](docs/images/petunya-banner.provenance.json).

## Maritime presentation revision

The generated palace/banner/ship/flower emblem and its optimized menu/favicon/apple variants are recorded in [docs/assets.json](docs/assets.json). The exact prompt and original generated dimensions are retained. New procedural civic plazas, flowers, palaces, residential upgrade silhouettes and construction scaffolding live in `apps/web/src/campaign/architecture.ts`. Flag patterns, emblems and GPU wind animation live in `heraldry.ts`. Eight native ship models have distinct hull, rigging, cargo, armament and funnel arrangements. The [visual update](docs/VISUAL-UPDATE.md) records scope and verification limits. All 18 original audio assets have a measured acoustic remaster in `docs/audio-assets.json`.

## Native terrain previews

The three `*-terrain-v1.png` map images are native shaded raster exports from the playable land masks, elevation and moisture fields, not generated concept images. `tools/render-terrain.mjs` produces them; `docs/assets.json` records their provenance, exact dimensions and hashes. The older illustrated map-selection images remain in the repository.

Village update: sixteen generated building-family portraits and eight transparent navigation icons are recorded in `docs/assets.json`; exact atlas prompts are in `docs/art-source/village-prompts.json`. Crops reside in `apps/web/public/assets/campaign/construction/` and `navigation/`, with original atlases retained alongside those directories. See `docs/VILLAGE-UPDATE.md` for architectural references and verification limits.

The current warm parchment revision uses new `*-v2.png` portraits and navigation symbols in those directories. Both original atlases, exact built-in image-generation prompts, crop coordinates, dimensions and hashes are retained in `docs/art-source/hearth-*`. `tools/prepare-hearth-art.mjs` extracts the atlas cells and preserves icon transparency. The runtime uses only packaged assets.

## Petunya Dominion update (2026-11-29)

The approved masters in `new_assets/` define the Dominion brand. `tools/prepare-dominion-art.py` extracts the original gold wordmark, seal, button surfaces, nine-slice frames and divider into `apps/web/public/assets/dominion/`. It removes connected white backgrounds and saturated sprite fringes while retaining the originals. The runtime `manifest.json` records sources, dimensions, alpha, usage, insets, states and hashes. Labels remain HTML text. The clean harbor environment was produced with built-in image generation using the supplied harbor reference; its baked-in interface was removed. Optimized 1280 and 1920 WebP variants are used by the menu.

`tools/prepare-modular-models.mjs` converts 37 actual FBX pieces from **Free 3D Modular Game Assets For Prototyping**, by Rgsdev, into normalized position data. The supplied `License.txt` identifies these as CC0. Houses, storage, markets, schools, hospitals and military buildings assemble those source walls, doors, windows, roofs, pillars and stairs, recolor them to the nation's palette, and batch geometry by material. Farm fences use the same pack. Their source is `apps/web/src/campaign/assets/modular-pieces.json`.

KayKit Dungeon's `crates_stacked` and `barrel_large` models supply harbor, warehouse, market and tavern props. The runtime model folder includes the pack's CC0 license. Sheep and cows use the supplied **Farm Animals Animated by Quaternius** FBX files with their original idle clips; animations stop when the simulation pauses. Quaternius identifies the pack as CC0 on the [original pack page](https://quaternius.itch.io/lowpoly-animated-animals). Shared mesh templates, textures and animation mixers are released with the game world.

## World and fleet expansion

The full 83-building catalog has an explicit design in `buildingDesigns.ts` and renders through the modular assembly in `modular.ts`. The source preparation script now extracts 37 pieces from the supplied Rgsdev pack, including architectural openings, roof forms, railings, ladders and cylinders. Structures batch their static geometry by material; mill rotors and pumpjacks remain separate animated parts. New buildings retain normal ownership, footprints, construction costs, upgrades and worker requirements.

`tools/prepare-nature-models.mjs` prepares oak/common trees, birch, pine, palm, willow, rocks, berry bushes, grass, plants, stumps and a horse from the supplied Quaternius packs. It preserves material groups, normalizes height, simplifies nature geometry for instancing, and records each original FBX path and SHA-256 in `assets/nature-meshes.json`. Nature colors are adjusted to the game's palette. The nature pack's included `License.txt` identifies CC0. Mounted companies and stables use the horse geometry from the previously credited farm pack.

Soldier figures retain the game's instanced people system with distinct headgear, uniforms, weapons and equipment for all eleven land combat/support classes. Infantry, riflemen, skirmishers, foresters, engineers, cavalry and artillery crew have explicit appearances. Artillery pieces and ship hulls are code-built geometry because the supplied folders contain no historical gun batteries or ships. Ships have type-specific rigs, hull proportions, armament, cargo equipment and funnels; their timber and metal details use the modular assembly system. Water, wakes and cloud fog are shader effects and require no external image service.

## Heraldry studio and repository banner

Four original transparent heraldic cutouts were generated with the built-in imagegen tool: imperial eagle, rampant lion, white stag and royal caravel. Original PNGs are retained in `docs/art-source/heraldry/`; optimized 512 × 512 RGBA runtime assets and SHA-256 provenance live in `apps/web/public/assets/heraldry/manifest.json`. The game tints their alpha silhouette for embroidery or displays their original ivory/gold rendering for metallic finish. Sixteen additional emblems, twenty-two field patterns, eight outlines and all border treatments are drawn in Canvas without external requests.

The generated harbor-and-standards banner background is preserved beside the emblem masters. `tools/prepare-heraldry-art.py` crops and optimizes the charges and composes the supplied Dominion wordmark over that background for `docs/images/petunya-dominion-banner.png` and `github-social-preview.png`. These are illustrative repository artwork, not gameplay screenshots. No paid generation service or key is used at runtime.

Source model downloads in `models/` are optional authoring material and are excluded from Git and Vercel uploads. Baked runtime geometry remains tracked. The supplied CC0 license texts are preserved in `docs/licenses/`.
