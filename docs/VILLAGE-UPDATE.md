# Village scale and warm architecture

The update uses a 0.19 scale for cosmetic villagers and soldiers, including their walk bob: 24% smaller than the previous 0.25 scale. Animated adults leave at least 20% headroom beneath the normalized cottage doorway. Army formations, guns, standards and visible selection rings use the village scale; the transparent selection volume remains large enough to click comfortably. Unit statistics and simulation coordinates are unchanged.

Homes now have pitched gables, roof courses, stone foundations, diagonal timber braces, planked doors and steps, capped chimneys, flower boxes, shutters and framed warm emissive windowpanes. House classes gain floors, dormers and a wing. Civic centers have pitched roofs and glazed windows. Markets, general stores, warehouses, schools, universities, hospitals, banks, parliament buildings, taverns, barracks and watchtowers have native models with level-dependent additions. Harbors, shipyards, customs houses and repair docks gain plank piers, bollards, cargo and cranes; bakeries have chimneys and bread displays, apothecaries have herb beds, and fire stations have lookout towers. Owned static details are merged by material; animated flags retain their live shader and canvas texture.

## References researched

- [Kenney Fantasy Town Kit](https://kenney.nl/assets/fantasy-town-kit): roof silhouettes and modular architectural detail.
- [Quaternius Medieval Village Pack](https://quaternius.com/packs/medievalvillage.html): village proportions, timber buildings and readable forms.
- [KayKit Medieval Hexagon Pack](https://kaylousberg.itch.io/kaykit-medieval-hexagon): consistent low-poly silhouettes and civic variety. Existing imported production buildings continue to use the already licensed KayKit assets.

The new native architecture is authored in TypeScript; no additional reference-pack models were downloaded for this update.

## Generated art

Two new built-in imagegen atlases supply sixteen architectural illustrations and eight transparent navigation symbols. Exact prompts are in `docs/art-source/hearth-prompts.json`; originals are `hearth-construction-atlas-v2.png` and `hearth-navigation-atlas-v2.png` in that folder. Optimized portraits and icons are saved under `apps/web/public/assets/campaign/construction/*-v2.png` and `navigation/*-v2.png`. `docs/art-source/hearth-assets.json` records the dimensions, SHA-256 and extraction coordinates for each file. `tools/prepare-hearth-art.mjs` reproduces the crops. Higgsfield generation was blocked by its account plan; the built-in image generator produced both final atlases.

Construction cards, the placement toolbar and the selected-building inspector show the illustrations. These are illustrative architectural families, not exact screenshots of every one of the 77 structures. Residence details select the cottage or townhouse image by level/class. All eight navigation buttons retain text labels and use the generated symbols, including the handshake and sealed treaty for diplomacy. Failed image loads retain a native icon. Campaign windows use parchment interiors, walnut and brass headers, clear focus rings, softer borders and stronger heading contrast; building windows use emissive amber glass without adding per-window point lights.

## Verification

`npm test`, `npm run build` and `npm run content:check`. Additional checks cover actual animated character bounds versus the normalized cottage doorway; finite, footprint-contained main structures; upgrade shapes; emissive panes; static draw counts; and all construction/navigation asset paths. The game content hash remains `9ccf1e370025db2869ce06d4a225742d1e64b96dc4ce1b3554f7d8143e13b6dd`.

All 109 game tests pass, as do the production build, content validation, and the expanded geometry/artwork checks. `tools/capture-hearth.mjs` verifies the actual WebGL map in Chromium, construction images and selection, the placement image, six major panels, image decoding and mobile overflow. Desktop and mobile screenshots and a browser verification record are in `artifacts/hearth-update/`. The settlement browser regression also passes, covering stock alerts, inspector actions, recovery, construction actions and Turkish language switching. Browser routes use an authorized local fixture and do not modify a live campaign.

## Deployment status

The production target is https://petunya-wars.vercel.app. `docs/village-deployment-verification.json` records the latest publication result. The deployment helper reads the existing ignored `env.local` project credential without printing it or putting it into command arguments.
