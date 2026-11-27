# Petunya — Isles & Empires

A playable, original island strategy game inspired by the economic progression of Anno and the settlement building of 0 A.D. Built with React, TypeScript, Tailwind CSS 4, Three.js, and Vite.

## Run

```sh
npm install
npm run dev
```

Open `http://localhost:5173`. Use `npm run build` for a production build and `npm run preview` to serve it. The `dist/` folder can be hosted on a static web host. Fonts and art are bundled; the game does not depend on external font or image servers.

## Play

Start with a self-sufficient coastal village. Build or upgrade homesteads to attract settlers. Maintain food, happiness, and available workers as you expand. Advance through four ages, research eight technologies, and complete eight chapter objectives. Your final goal is the Grand Monument, after which the town continues in sandbox mode.

- **24 building types:** town hall, homes, lumber camps, quarries, farms, fisheries, windmills, bakeries, warehouses, markets, weavers, blacksmiths, schools, taverns, chapels, harbors, shipyards, barracks, towers, walls, paths, trees, gardens, and the Grand Monument.
- **Seven resources:** gold, timber, stone, food, tools, cloth, and knowledge. Production uses workers; advanced production also consumes inputs. Roads improve adjacent production. Warehouses expand storage.
- **A changing economy:** population eats food; food and taxes affect happiness and immigration. Summers and autumns improve farm yields. Winter halves farm production, encouraging food reserves, fishing, and bakeries.
- **Trade and exploration:** buy and sell five goods at the harbor. Dispatch exploration, trading, and military voyages. Research navigation for faster expeditions. Shipyards add fleet capacity and double voyage rewards.
- **Defense:** recruit soldiers and build watchtowers and walls. Raiders arrive every 15 game minutes with a 90-second warning. Defense strength determines the battle outcome. Defeats take supplies but leave the town recoverable.
- **Personalization:** ten color variants for buildings and walls, ten tree forms and palettes, six flag presets, and a flag editor with custom colors, patterns, emblems, and nation names. Flags appear on the town hall.
- **Animation:** swaying flags, working windmills, sailing ships, walking settlers, construction scaffolds and growth, animated ocean, and an approaching raider ship.
- **Progress:** browser autosaves every 20 seconds, manual saving, JSON export/import, and a confirmed new-island reset. Game speed supports pause, 1×, 2×, and 4×.
- **Presentation:** responsive full-screen interface, keyboard navigation and dialog focus management, self-hosted fonts, and optional synthesized ambient music.

This release is a **single-player browser game**. It has no multiplayer server, cloud save synchronization, manual troop movement, pathfinding warfare, or playable colonies on discovered islands. Battles and voyages resolve through simulation. The campaign is designed for extended play, but the fun and balance of a five-to-six-hour human session have not been established by automated testing. A six-hour simulated unattended session is tested for economy stability.

## Controls

| Input | Action |
| --- | --- |
| Click a construction card, then land | Build |
| Click an existing building | Inspect, upgrade, pause production, or demolish |
| Drag | Pan the camera |
| Scroll, +, − | Zoom |
| B | Choose a homestead |
| R | Rotate the view |
| H | Center the island |
| Space | Pause / resume |
| Escape | Close a dialog or cancel construction |

Coastal buildings need a shoreline tile. Other buildings need solid ground; mountains and occupied tiles cannot be built on. Demolition refunds half of the original materials. The town hall cannot be demolished.

## Verification

```sh
npm test
npm run build
```

Fourteen simulation tests cover placement, costs, construction, workers and food, research, trade, expeditions, progression, recruitment, raids, upgrades, quest rewards, save validation, and a six-hour unattended session.

With the dev server running, browser integration tests are available with:

```sh
node --test tests/browser.test.mjs
```

Install a Playwright Chromium browser or provide `PETUNYA_CHROMIUM=/path/to/chromium` as needed. `PETUNYA_TEST_URL` can point to another local or deployed instance. Browser tests cover rendering without JavaScript errors, trade, research, flag customization, actual map construction, expeditions, keyboard controls, and a 390px mobile viewport. Screenshots are saved in `artifacts/`.

## Source map

- `src/game/data.ts`: building balance, costs, palettes, flags, research, and objectives.
- `src/game/engine.ts`: deterministic simulation and actions, independent of React and rendering.
- `src/game/world.ts`: procedural low-poly geometry, Three.js renderer, picking, camera controls, animations, and generated construction thumbnails.
- `src/App.tsx`: game interface, dialogs, saving, keyboard input, and optional ambient music.
- `src/styles.css`: Tailwind import and the nautical interface theme.
- `public/assets/compass-coin.png`: generated gold resource icon. Provenance and generation prompt are recorded in `ASSETS.md`.

There are no account credentials or paid runtime API dependencies in the game. Saves belong to each browser and origin. Export before switching browsers, devices, or hosting origins.
