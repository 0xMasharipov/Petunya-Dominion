# Game assets

## Generated coin image

File: `apps/web/public/assets/compass-coin.png`

Created using the built-in image generation tool, with a transparent background. The delivered PNG is included in this repository and used for gold throughout the interface.

Exact prompt:

> Use case: stylized-concept. Asset type: transparent UI resource coin icon for a low-poly medieval island strategy game Petunya. One single beautiful three-dimensional golden coin, circular gold doubloon with a sculpted eight-pointed nautical compass rose embossed on front, a thick ridged rim, subtle facet-cut polygon surfaces, at a slight isometric perspective, warm golden metal lit from upper left, clear legible silhouette at small UI icon sizes, centered with comfortable transparent padding. No lettering, no background, no additional objects. High-quality polished game asset with actual transparent background.

## Procedural assets

Legacy practice buildings, trees, mountains, ships, citizens, roads, walls, gardens, and flags are created from editable native geometry in `apps/web/src/game/world.ts`. Construction menu images are rendered from those same models on startup. The multiplayer world uses `apps/web/src/campaign/world.ts`. These are functional game objects, not pre-rendered background illustrations.

The ten legacy practice variants in `apps/web/src/game/data.ts` are Terracotta, Sea glass, Harbor blue, Golden ochre, Heather, Olive grove, Wild rose, Slate, Limestone, and Pine. Tree variants change both foliage colors and crown forms. Walls use the selected palette and alternating orientation. Most buildings use the selected color on their roofs or awnings.

Flags are procedural CanvasTexture assets, with an equivalent CSS and Phosphor preview in the editor. Six presets are included: The Petunya Isles, The Golden Fleet, Crimson Crown, Verdant Republic, The Silver Coast, and Sunward Company. Players can change both colors, nation name, pattern, and emblem.

Interface symbols use the Phosphor icon family. Fonts are self-hosted Manrope and Cinzel. Both game modes use the shared generated soundtrack and effects described below; audio is disabled until the player enables it.

## Soundtrack and effects

Eighteen original audio assets cover harbor and village ambience, troop movement and combat, action notifications, and three music cues. ElevenLabs supplied seven effects directly; Pollinations supplied eight effects using ElevenLabs SFX v3 and three music tracks using Stable Audio Medium. The files are in `apps/web/public/assets/audio/`. Exact prompts, models, durations and hashes are recorded in [the audio manifest](docs/audio-assets.json), with controls, costs and reproduction instructions in [the audio guide](docs/AUDIO.md). The browser loads packaged audio and never calls a generation API.

## Campaign artwork and README banner

The menu panorama, map illustrations and 32 commodity icons are documented with exact prompts, dimensions and hashes in [docs/assets.json](docs/assets.json).

The README banner is original cover illustration generated with the built-in image-generation tool, saved at `docs/images/petunya-banner.png`. It is promotional art rather than a gameplay screenshot. Its exact prompt, original output dimensions and SHA-256 are recorded in [the banner provenance](docs/images/petunya-banner.provenance.json).
