# Implementation status

Updated 2026-11-29. Source of requirements: [approved plan](approved-plan.md), updated by the [ship-first rules](SHIP-FIRST-RULES.md).

This checkout is a multiplayer development build. The approved complete-release scope is not yet achieved. Catalog counts, automated unit tests and unattended simulation stability are not substitutes for complete systems, finished assets, four-browser acceptance or human campaign balance.

## Current implementation

| Area | Implemented | Remaining release work |
| --- | --- | --- |
| Runtime | npm workspaces; Fastify HTTP; authenticated binary WebSockets; one worker per loaded campaign; strict Zod commands | Mature-campaign worker scheduling, load testing, draining and idle-room eviction |
| Authority | Seat ownership, command sequences, remembered duplicate results, resource reservations, filtered player views | Broader adversarial and cross-campaign acceptance matrix |
| Persistence | PostgreSQL transactional snapshots/journal/financial ledger; fsynced local development checkpoints; accepted commands acknowledged after persistence | Real PostgreSQL crash tests and production backup/restore rehearsal; optimize full-checkpoint writes |
| Campaigns | Four or five seats, explicit solo bots, invitations, readiness, AI-filled seats, cookies, recovery codes, one controlling connection per seat, saved-campaign selection, equal starting-age/supply presets, compatibility labels for old saves | Player faction selection within the lobby and randomized selection order |
| Disconnects | Pause on departure; unanimous defensive-AI continuation; all-offline suspension; pause when a defensive-AI seat returns | Four-browser reload, latency and loss acceptance |
| World | Seven selectable 1,536 × 1,152 maps (three for four nations, four for five); seeded starting locations, resource allocations, navigable founding harbors; retired map definitions retained | Detailed authored terrain, mountains/passes, fairness across all permutations, political/fog overlays |
| Buildings | 83 catalog entries; footprints, ownership, orientation, construction reservations, cancellation, upgrades, demolition, repairs | Distinct complete behavior for every civic/logistics/military structure and all exclusive effects |
| Economy | 32 goods; fixed-point inventories; recipe cycles, seasons, workforce, food/classes, per-home satisfaction, class- and satisfaction-scaled taxes, upgraded housing capacity, population-based army capacity, electricity | Per-class labor allocation; pollution, sickness/fire/unrest; forecast weather; all research modifiers; complete service districts |
| Logistics | Producer buffers, timed local cart jobs, road connections, separate available/reserved/inbound/outbound/collateral accounts | True road-distance freight capacity/congestion; assigned freight trains; berths and harbor queues; configurable repeating routes; warehouse buy/sell thresholds |
| Shipping | One founding ship per nation, port construction and cargo transfer, recruitable caravans, physical merchant ships, contract cargo, return barter, engineer transport and overseas outposts | robust transport planning and rerouting; clear coastal landing/embarkation UI |
| Research | 32 discoveries, prerequisites, one active project plus three queued, age progression | Every discovery must have a documented, applied effect; several currently only advance progression |
| Trade | Offers, revisions/counteroffers, acceptance, reservations, recurring installments, assigned carriers, atomic destination exchange, cancellation/loss and war blocking | Carrier responsibility negotiation, tariffs/fees, diplomatic concessions, complete breach/deadline behavior, contract timeline and route economics |
| NPC trade | Limited stock and buy/sell spread, imports/exports | Rotating purchase objectives, bounded scarcity pricing, prestige restricted to objectives |
| Finance | Three bank products/quotes, player loans, bonded collateral, simple interest, early repayment, installments, grace/default, lender-approved restructuring, physical default claim collection | Broader payment/default/restart matrix; detailed schedule/valuation comparison UI |
| Diplomacy | Independent passage/vision/trade permissions, alliances, nonaggression, ceasefire, embargo, war, basic occupation/liberation | Notice periods and bonds, concessions, negotiated surrender/withdrawal, reparations/tribute agreements, consistent enforcement of all treaty obligations |
| Warfare | 20 shared/faction unit definitions including recruitable civilian caravans; movement, queued orders, basic counters, morale/supply, towers/batteries, capital occupation | Full stance/rally model; sustained escort/garrison/repair behavior; directional naval combat; obstacle-aware hierarchical navigation; occupation recovery acceptance |
| AI | Three profiles, validated commands, food, construction/roads, research, promotion, selected contracts/treaties and military responses; conservative takeover honors reserved shipments | Reliable complete progression on both maps; feasible borrowing, transport-aware deal evaluation, deliberate expansion, ceasefire/surrender strategy, victory campaign tests |
| Victory | Prosperity, timed dominion, six-hour prestige result, continue-world action; finished results survive disconnects | Human verification of both paths and pacing; detailed result comparison |
| Network | Per-socket player-view baseline; incremental entity additions/changes/removals; periodic full refresh; separate movement packets; automatic client resynchronization | Measure late-game bandwidth, 200-ms RTT, packet loss/congestion and recovery |
| Client | Three.js world; HUD, construction, inspections, goods, population, research, trade, diplomacy, finance, armies, notifications, settings, minimap, results | Accessible focus restoration, full overlays and route controls, expanded audio/accessibility/control settings, complete notifications and descriptions |
| Reference | English/Turkish campaign guide and dependency trees for commodity production; links to owned producers and operating reasons | Interactive tutorial and broader encyclopedia, net production history and bottleneck map overlay |
| Renderer | Batched landscape, shoreline water/fog, instanced trees and animated people, shared KayKit building templates with procedural fallbacks, detailed ships, interpolated movement, road-stroke previews, disposal | Unique industrial/cavalry models, shared material budgets, three LODs, instanced building parts, chunk batches, pooled effects and hardware profiling |
| Art | Original generated harbor panorama/style reference, two 1536 × 1024 map-selection illustrations, 32 transparent commodity icons, 18 generated audio assets with opt-in channel controls, and recorded prompts/provenance | All outstanding deliverables in [assets.json](assets.json); current panorama is below final requested resolution |
| Languages | English/Turkish client messages, content names, guide and commodity chains; runtime switching | Automated key completeness and full text-expansion/financial-layout acceptance; remaining gameplay descriptions |
| Legacy | Original single-player game and its save key retained at `?legacy=1` | Browser save-import/export regression acceptance |
| Operations | Docker Compose/Caddy/PostgreSQL configuration, Render Blueprint with private managed database, unprivileged game container, encrypted backup and isolated restore-verification scripts | Hosting account connection, clean container build, actual TLS deployment, scheduled backups, tested disaster recovery |

## Ship-first update

Every nation now starts with one loaded ship and must found its own port. Starting age and supply presets apply equally to all four nations. Civic district spacing, per-home satisfaction and taxes, upgrade capacity, population-based army limits, four physical islands, recruitable caravans and alliance/war protection are implemented. The renderer uses shared oriented footprints, valid-placement colors, waterline ship placement and construction clearing for trees. The onboarding guide and English/Turkish text explain the new opening. All 32 commodity icons are generated and integrated. The [audio update](AUDIO.md) adds 18 ElevenLabs/Pollinations assets shared by campaign and solo play, with independent volumes, hidden-tab muting, bounded effects and music transitions. Old multiplayer saves are kept but cannot be loaded with the new content version. See [the rules](SHIP-FIRST-RULES.md).

A fresh two-hour unattended run on each map held inventory, cargo, producer-buffer and gold invariants. Verdant Strait reached ages 4/2/1/1; Iron Crescent reached 2/4/1/1. Tick p95 was 1.21 ms / 1.14 ms and sampled peak heap 74.01 MB / 66.07 MB. These are simulation-only measurements. Some AI nations stall at early ages; complete progression and campaign balance remain open.

## Continuation fixes

- Economic packets now send changed entities instead of repeating the whole visible city. A new controlling socket receives a complete view; periodic complete views refresh its baseline. Patches are computed after seat visibility filtering. Enemies leaving vision are removed, and their hidden movement is not included.
- Finished campaigns retain their result when players disconnect or reconnect. A player returning from defensive AI pauses the running campaign for shared resumption.
- A carrier with existing cargo or embarked companies cannot be reassigned to a contract that would overwrite its load.
- Engineers retain existing founding supplies on re-embarkation. National stock cannot be loaded into engineers from a remote shore. Company embarkation requires a transport barge.
- Recruited ships use the same water-clearance placement as initial ships.
- Defensive takeover can dispatch already accepted contracts and defend against visible invaders without starting new wars or loans. AI exports surplus when warehouse room is scarce (including after its trade-prestige cap), pauses producers above reserve targets, resumes them below reserve floors, and scales grain production with population. Ordinary AI food planning scales fisheries with population rather than stopping at six, includes the flour/bread supply chain, and searches the wider settlement when its preferred housing district is full.
- Local road traversal uses a coordinate index, repeated placement scans use a spatial index, and harbor searches cache their results. Command transactions clone the targeted building separately instead of cloning all unchanged building records; successful/rejected commands leave the input state unchanged. Vision uses conservative source bounds before exact circular visibility tests, with equivalence checked against brute-force visibility including shared vision.
- Shutdown stops control requests after closure, disconnects saved seats, and clears pending worker requests on exit.
- The finance panel supports borrower extension requests and lender acceptance of the exact current term. Stale acceptances are rejected without changing loan or collateral balances. Quoted debt and collateral requirements use integer percentages, avoiding a one-thousandth gold floating-point rounding error.
- The campaign guide and production-chain reference are reachable from menus/settings and construction/inventory respectively.

## Verification

### Settlement visuals and stock advice continuation

The campaign renderer now connects the existing landscape, shoreline water, fog, KayKit building library and detailed ship helpers. Road dragging previews and submits an orthogonal stroke; “Find a site” centers a valid candidate. Low-poly villagers walk around occupied homes on land, preferring roads and avoiding footprints. Instanced soldiers have faceted heads, uniforms, helmets, boots, weapons and walking limbs; artillery has visible crew/cannons. Embarked troops are hidden, animation stops while paused, and low graphics reduces the civilian crowd. These are sampled visual crowds, not individual simulated citizens or complete unit-specific art for every cavalry/engineer type.

English/Turkish stock alerts cover each owned settlement separately. They use available goods, combined fish/bread/meat food value, resident class needs, active producer inputs and recent depletion. Reserved and collateral stock do not count as usable supplies. Alerts distinguish low, critical and empty reserves, show incoming freight, and suggest construction, expansion, road connections, workers, missing inputs, resuming production, upkeep or imports. Buttons inspect the local producer, select a producer to build, or open trade with the relevant good selected. Alerts clear on replenishment; snooze lasts two game minutes and escalation overrides it. The notifications panel keeps every current warning accessible.

Eight focused regressions cover edible substitutes, protected inventory, input/class demand, producer advice, settlement isolation, depletion history/reset, walkable villager routes, finite instanced poses, authoritative road creation, duplicate road charging and complete rollback on insufficient funds. Run them with `node --import tsx tests/settlement.test.ts`; they are also included in `npm test`.

The final continuation run passed **95/96 tests, zero failures and one explicitly skipped local-WebSocket test** because the environment denied socket binding. `npm run build`, `npm run content:check` and `git diff --check` passed. The logs are in `artifacts/settlement-unit-tests.log`, `artifacts/settlement-build.log` and `artifacts/settlement-content-check.log`. This continuation is saved locally; the existing deployment was not updated.

The isolated built-client browser scenario is `npm run test:settlement-browser` (optionally `PETUNYA_CHROMIUM=/usr/bin/chromium`). It supplies an authorized campaign snapshot through a mocked WebSocket and serves packaged assets through Playwright routing without a local HTTP listener. It checks alert actions, snooze, replenishment, escalation, Turkish text and narrow layouts, and writes screenshots under `artifacts/`. This is not multiplayer/backend acceptance. Execution in this session was blocked by Chromium's `setsockopt: Operation not permitted` / `SIGTRAP`; screenshots and browser acceptance are not claimed.

Run from the repository root:

```sh
npm test
npm run content:check
npm run build
npm ci --dry-run --ignore-scripts
```

The hosted-backend suite contains **88 tests** covering the prior ship-first/audio regressions plus serverless concurrency, one-use invitation races, durable command idempotency, lease expiry, offline suspension, recovery/session rotation, API errors and HTTP packet ordering. The final full run passed **88/88, zero failed and zero skipped**, including real local WebSockets. Results are also recorded in the deployment verification report. Content validation and the production build passed.

The public API acceptance passed against **https://petunya-wars.vercel.app** with four independent authenticated seats: campaign creation, one-use invitations, hidden state, shared ticks, four port foundations, foreign ownership rejection, duplicate-save idempotency, seat takeover, recovery, campaign selection, disconnect pause and unanimous resume. This exercised real Vercel functions and shared Redis storage over HTTPS. It does not substitute for four-browser visual or performance acceptance.

The normal suite includes simulation, protocol-delta, worker/API persistence, real-WebSocket and preserved legacy regressions. The WebSocket test reports an explicit skip only when local socket binding returns `EPERM` or `EACCES`; other failures remain test failures. This environment has allowed a full socket run and also denied binding in separate runs. Report the actual pass/skip counts of a given run.

The delta regression reconstructs the complete authorized view across ticks and removals, rejects a mismatched baseline/seat, and checks that the sampled encoded patches use less than one quarter of equivalent full snapshots. This is a small automated scenario, not the late-game network acceptance measurement.

Browser acceptance is separate:

```sh
npm run dev
npm run test:browser
```

The test covers four browser seats, invitations/readiness, construction, private state, disconnection voting, Turkish management, narrow width and recovery. Chromium startup is blocked in this execution environment (`setsockopt: Operation not permitted` / `SIGTRAP`). No new multiplayer screenshots or visual acceptance results are claimed. Earlier PNGs in `artifacts/` show the legacy prototype.

Simulation profiling:

```sh
SOAK_HOURS=6 npm run soak
SOAK_HOURS=12 npm run soak
```

Reports are written under `artifacts/`, which Git ignores. Long runs write hourly progress files. Set `SOAK_SAVE_STATE=1` to retain final simulation states for AI diagnosis. Profiling also checks producer buffers and carried goods for nonnegative fixed-point integer values. Each run simulates both maps with four AI seats and no human inputs. Inspect final populations/ages as well as invariant and CPU results. A healthy heap or inventory does not establish a balanced, finishable human campaign. The original half-hour report predates this continuation's indexing/cache improvements. The one-hour reports predate the housing-search fix; a separate continuation of that state reached Age 3 for all four nations and populations of 1,024–1,090 by 1.5 simulated hours. Those findings validate the reported growth fix, not complete AI campaign acceptance.

The following six-hour baseline uses the prior developed-settlement rules, not the ship-first opening. It completed 432,000 ticks on each map and exposed warehouse saturation and AI food collapse. Tick p95 was 6.45 ms / 6.41 ms and sampled peak heap was 125.45 MB / 131.88 MB; these are baseline simulation-only measurements, not renderer, network, worker RSS or final-guard acceptance. Its numeric invariants held, but that run **did not pass campaign-balance acceptance**. It predates the final stock-management guard and integer-debt fix. The separate post-fix recovery check loaded its failed Verdant Strait state and simulated another hour: all four nations recovered from populations of 54/54/0/0 to 1,682/1,774/1,800/1,777 and reached Age 4. See `artifacts/ai-stock-recovery.json`. A fresh six-hour and twelve-hour run with the final guard remains a release gate.

A 1,000-tick comparison of the service-lookup optimization produced identical complete state to the prior lookup method in a mature city (`artifacts/economy-equivalence.json`).

The checked client build before commodity icons was approximately 12 MB on disk before HTTP compression, including fonts and both practice/multiplayer assets. This is not a cold-cache download measurement.

## Next release gates

1. Complete and validate the missing simulation behavior above, starting with research effects, class labor, route logistics and long-campaign AI progression.
2. Expand financial/combat acceptance, including PostgreSQL interruption during settlement, blocked/in-transit deadlines, return-cargo losses and liberation. Basic recurring installments, partial overdue payments and stale restructuring acceptance now have regressions.
3. Finish renderer/assets and UI accessibility; then pass browser and hardware performance acceptance on the production build.
4. Exercise real PostgreSQL transactions, container deployment, TLS, encrypted backups and isolated recovery.
5. Run the approved two full group campaigns per map with rotated seats/factions; revise balance against observed results.

The multiplayer backend is deployed on Vercel with the private free-plan Upstash Redis resource `petunya-campaigns`. The serverless HTTP authority reuses the existing simulation and atomically commits shared state across function instances. Browser updates poll every 1.5 seconds; commands return after commit. Local/self-hosted WebSocket workers and PostgreSQL/file storage remain available. The generated map illustrations are integrated beside exact terrain previews; their paths, prompts, dimensions and hashes are in [the asset manifest](assets.json). The 18 audio assets are integrated and documented in [the audio guide](AUDIO.md). The browser client, audio and campaign API are published at https://petunya-wars.vercel.app in Vercel workspace `0xtabdel0xs-projects`; public HTML and all audio hashes are verified. Solo practice at `/?legacy=1` works without the multiplayer server. Browser listening acceptance remains pending. Zod was updated to 4.6.7 after the clean deployment identified GHSA-mrhx-c7xc-m3w5; the subsequent production dependency audit reports zero vulnerabilities.

The retained Sites registration and old deployment archives belong to the earlier single-player prototype.

## Maritime presentation revision

See [the visual update](VISUAL-UPDATE.md) for the saved flag editor, buildable flags and palaces, territory privacy, flowered civic squares, level-specific architecture, staged construction, eight ship silhouettes, coast/fog improvements, generated icon and remastered audio. This supersedes the old 75-building catalog count with 77. The update's simulation/audio/protocol suite passed 99 tests with one explicit socket-binding skip; build/content validation passed. Full WebGL rendering and subjective listening remain unverified in this environment.

## Terrain maps revision

Emerald Reach joins the two existing maps with organic bays and headlands. All three maps now have shaded relief, beaches, rocky slopes, ground cover, instanced shore rocks and grounded trees. Buildings level their footprints, roads follow the ground, and picking intersects the actual terrain mesh. Map previews and minimaps derive from the native terrain data. The two existing map coastline masks and versions are preserved. See [the terrain update](TERRAIN-UPDATE.md). Verification passed 104 tests with one socket-binding skip, content validation, production build and Firefox map-selection checks. GPU rendering acceptance remains unavailable in this environment.

## Dominion update

- The menu uses the approved Dominion wordmark, seal and extracted graphical controls over a clean harbor background. Continue, campaign creation, saved campaigns, multiplayer, settings, recovery, guide and credits connect to actual application behavior. Continue requires a compatible save. The component workshop is available only in development with `?ui-showcase=1`.
- New campaigns select seven 1536 × 1152 maps: **Crown Seas**, **Twin Empires**, and **Shattered Coast** for four nations; **Five Sails**, **Emperor's Cross**, **Sunward Keys**, and **Stormbound** for five. Retired charts are absent from selection; their definitions remain for historical data and regression checks. Older incompatible saves remain listed and are not overwritten.
- Map seat counts drive seeded spawns and nation creation. Four faction identities are available; a fifth nation can share a faction but has a separate name, flag color, seat and economy. All homelands permit port founding; copper and oil islands remain expansion targets. Minimap, fog, camera limits, command coordinates, ocean shaders and sea routing use the larger bounds.
- Explicit solo mode starts one human with bots filling all other seats. It automatically readies and starts the host after connection. Multiplayer retains the lobby and invitations for every available seat, including seat five. Solo campaigns reject invitations. Difficulty changes bot decision frequency without granting free resources.
- Age advancement displays population, discoveries, capital-stock costs, current holdings and shortages. Building upgrades, residence promotion, repairs, research and recruitment show their complete resource requirements. Unavailable upgrades show their prerequisites and are disabled. Material values come from the same definitions used by authoritative commands.
- Roads sample actual rendered terrain triangles and rebuild after foundation topology changes. The road orientation no longer rotates world-space slope offsets. The road overlay retains depth testing and receives a small surface offset.
- Modular source meshes replace residences and multiple civic/storage buildings; farms gain source-kit fences and animated Quaternius animals. KayKit props dress harbor and storage areas.

Validation commands: `npm test`, `npm run build`, `npm run content:check`, and `npm run test:dominion-browser`. Browser previews and screenshots are under `artifacts/dominion/`. A local implementation does not change the existing production deployment.

The Dominion regression run passed 116 tests in the sandbox with one network-socket test skipped; that socket test passed separately outside the sandbox. The rendered Dominion settlement test passed with zero page errors and zero missing assets, including animated farm assets, house upgrade costs, research prerequisites and Turkish labels. Production build, TypeScript checking and the content/provenance validator passed.

Verification limit: the full four-browser UI test reached four connected players, four founded ports and speed selection, then exceeded its 150-second limit in headless software WebGL. This run is not counted as passing. The independent real-WebSocket test and both five-player server integration tests passed.

## Buildings, military, fleet and camera expansion

- All 83 building kinds have explicit visual designs, including the existing 77 and six additions. Source meshes provide doors, windows, roofs, railings, stairs, industrial equipment and fortifications. Farms, mines, mills, factories, logistics, military buildings and civic landmarks have purpose-specific silhouettes and details. Infrastructure retains terrain-aware placement; rail tracks have visible sleepers and rails.
- New buildings: **Lighthouse** (coastal, 120-tile vision); **Granary** (1,500 storage per level and a road-freight hub); **Carpentry workshop** (logs and planks into tools); **Charcoal kiln** (logs into coal); **Observatory** (0.3 research per second and 100-tile vision); **Public bathhouse** (local water/sanitation service equivalent to a well). Their construction cards show costs and effects. Extended vision goes through the authoritative visibility index, including its spatial search radius.
- The nature pack replaces cone trees and generic shrubs with instanced source models. Buildings clear nearby trees and ground cover; decorative nature never changes navigation or land ownership.
- Eleven land combat/support classes have deliberate headgear, clothing and weapons. Engineers carry tools; line infantry has shakos and bayonets; riflemen and foresters have distinct field gear; cavalry uses source horses; field guns, siege batteries and armored howitzers have different artillery models.
- Eight ship classes have distinct hull proportions, rigging, sails, deck equipment, cargo layouts and weapons. Schooners/cutters use fore-and-aft rigs; clippers and frigates use square sails; barges retain broad cargo decks; freighters and ironclads have funnels and different superstructures. Wakes and smoke animate, and hull height follows the same swell function as the sea shader.
- The sea uses swells, wind ripples, depth color, shallow caustics, Fresnel reflection, sun glints and broken shoreline foam. Fog uses a drifting screen-space cloud canopy projected back onto terrain. It follows camera orbit and respects authoritative visibility; its filtering does not alter explored-state memory or disclose hidden enemy state.
- Camera controls: **Q/E**, left/right buttons beside the minimap, or **middle-mouse drag**. The compass resets direction and shows the requested heading. Panning follows camera direction. Camera commands remain local and do not mutate campaign state; **R** still rotates building placement.

Validation includes `tests/world-upgrade.test.ts` and `npm run test:world-browser`. Rendered evidence is in `artifacts/world-upgrade/`.

World-expansion verification: all 125 core tests passed outside the sandbox, with no skips or failures. The final rendered browser test passed for 11 land roles, eight ship classes, new-building selection, button/keyboard/middle-drag camera rotation, sea and cloud fog, with zero page/console errors and zero missing assets. Screenshots are in `artifacts/world-upgrade/`. Publication is tracked in the current heraldry release verification below.


## Heraldry studio release

The flag editor now supports 22 field patterns, 20 emblems, eight shapes, four independently chosen colours, five borders, four placements, optional roundel/shield backing, embroidered or original-gold charges, size, rotation and mirroring. Twelve presets and six palettes provide starting designs. Four generated transparent charges are preserved with provenance. Flags render through one Canvas implementation for the editor, HUD and animated Three.js standards. Artwork loads asynchronously and updates existing textures; unloaded assets retain a vector fallback.

JSON design import uses the shared strict command schema, a 16 KB size limit and fixed registered asset identifiers. Invalid imports remain local and do not issue a command. PNG export produces 1600px-wide transparent artwork; JSON includes the design and nation name only. Save confirmation appears only after the authoritative nation reflects the design. Optional fields preserve older six-field flags.

The README uses a new generated harbor banner composed with the approved wordmark, and documents the actual solo, map, flag and deployment behavior. A separate social-preview image is supplied for GitHub repository settings; the README banner is versioned directly. Raw model downloads remain local authoring material; baked meshes and supplied CC0 licenses are tracked.

Local release verification: all 127 core tests passed with no failures or skips, content validation and the production build passed, and compiled-browser checks passed for upgrade costs and Turkish labels, 11 military roles, eight ships, cloud fog and camera orbit. The flag-studio browser test covers authoritative save confirmation, PNG/JSON export, strict invalid-import rejection, valid import, all 22 pattern renders and eight shapes. Browser logs reported no page/console errors or missing assets. Full four-browser end-to-end acceptance remains a separate release gate. The release is published on GitHub and Vercel. All 17 Dominion/heraldry runtime images matched their local SHA-256 hashes on production; the live Redis-backed API passed four-player save/recovery/ownership/pause checks, extended flag persistence, and five-nation solo with bots. All isolated test seats were disconnected. See [production verification](heraldry-deployment-verification.json).
