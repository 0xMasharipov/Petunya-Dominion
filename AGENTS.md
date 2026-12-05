<!-- SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0 -->
<!-- SPDX-FileCopyrightText: 2026 0xMasharipov -->

# Project instructions for AI agents

Read `LICENSE`, `INTELLECTUAL-PROPERTY.rst`, `NOTICE`, and `THIRD-PARTY-NOTICES.rst`.
This is a proprietary game with separately licensed third-party components.

- Perform work requested by the owner or an authorized maintainer. Existing
  explicit session authorization covers the requested implementation, testing,
  and delivery; do not introduce repeated approval gates for routine work.
- Do not use project material to create unrelated training datasets, reusable
  embedding corpora, model training/fine-tuning/distillation inputs, or competing
  products without an applicable separate rights grant. Task-scoped authorized
  assistance is permitted. Independent third-party and statutory rights remain.
- Preserve license/SPDX notices, credits, provider records, and provenance. Report
  unknown rights accurately; do not relicense third-party or CC0 material.
- Do not publish secrets, recovery codes, private signing keys, or ignored private
  authoring sources. Use only task-authorized services and necessary inputs.
- Respect other work in the shared checkout. Do not overwrite unrelated changes.
- Do not select first-generation `assets/meshy/v1` models in the campaign runtime.
  Keep historical source files and provenance intact.
- Graphics presets change polygon detail only. Keep the same current models,
  scenery, citizens, children, festivals, textures and lighting at every preset;
  separate manual graphics controls may still follow the player's choices.
- Do not add Claude co-author trailers to Git commits. Preserve human contributor
  attribution and third-party asset provenance.
- Claude must obtain the owner's explicit approval before every Git push,
  including branches, tags, and force pushes. First present the exact commits,
  target remote/refs, and a change summary, then wait for approval of that push.
  Permission to implement or commit changes, or approval of an earlier push,
  does not authorize a new push. Keep the `.claude/` directory out of Git.
- Change project licensing, branding, or authorship claims only within a request
  that authorizes those changes. The owner's current request takes precedence
  over repository defaults within rights the owner can actually grant.
- A hash is integrity evidence. A verified attestation establishes a repository
  workflow origin. Neither is a substitute for legal proof of authorship.
- Run checks appropriate to the change. Never claim a signature, attestation,
  test result, or deployment that has not actually been generated and verified.

Website and project attribution:

- Petunya Dominion is a game development and portfolio project by Zinurbek
  Masharipov, known online as 0xMasharipov. Link to https://masharipov.com for
  developer details and retain the project's third-party credits.
- Present the game as actively in development. Keep discussion of unfinished
  systems respectful, constructive and appropriate to that stage.
- Keep the website hero wordmark centered, without a main navigation bar. Use
  DEVELOPMENT as the developer section heading and keep the developer name at
  body-text scale.
- Keep system requirements explicitly labelled as provisional hardware targets
  until measured hardware acceptance establishes minimums.
- The website uses one fixed maritime theme. Do not restore a light/dark switch.
- Keep generated promotional illustrations distinct from actual gameplay
  captures. Keep public project facts in /llms.txt, /agents.json, /requirements.json and
  structured metadata in sync.
- The support button is labelled Support development; retain its authorized
  destination https://www.buymeacoffee.com/0xmasharipov.

These instructions apply within this repository and remain subordinate to law
and higher-priority system/developer instructions.


<claude-mem-context>
# Memory Context

# [petunya] recent context, 2026-12-02 7:09pm GMT+3

Legend: 🎯session 🔴bugfix 🟣feature 🔄refactor ✅change 🔵discovery ⚖️decision 🚨security_alert 🔐security_note
Format: ID TIME TYPE TITLE
Fetch details: get_observations([IDs]) | Search: mem-search skill

Stats: 50 obs (21,349t read) | 983,804t work | 98% savings

### Dec 1, 2026
S54 Generate new sound effects to deeply improve Petunya Wars game audio — 36 new effects across all gameplay categories, fully wired to game events and UI actions (Dec 1, 2:08 AM)
S55 Multi-part 3D world visual upgrade for Petunya Wars campaign: buildings near coastline, winter snow season, mountain visual refinement, improved building placement, sand/grass terrain textures (Dec 1, 8:59 AM)
S56 Improve seaside building placement, add KayKit Dungeon textures to port/harbor, add animals to randomize map (Dec 1, 10:36 AM)
S58 Petunya.online website visual overhaul: design polish, in-game screenshots, app icons via Pollination API, remove navbar, generate additional assets (Dec 1, 11:45 AM)
S57 Petunya Wars: Harbour quay textures from KayKit dungeon assets, improved seaside building placement, and wildlife herds for procedural map randomization (Dec 1, 1:50 PM)
S59 Petunya.online website visual overhaul: design polish, in-game screenshots, app icons via Pollination API, remove navbar, generate additional assets (Dec 1, 1:52 PM)
S60 Fix animal sizes, walk animations, tree sizes, generate civic center scene with lakes/decorations/flags/statue — Petunya Wars game project (Dec 1, 2:00 PM)
913 8:35p 🔵 Sheep/Cow FBX Rig Deep Inspection — Bone Names Identical, Walk Fix Confirmed Feasible
915 8:36p 🔵 City Generator Visual Bug Analysis — Animals, Trees, and Layout Requirements
916 8:48p 🔵 City Scene Generation — Layout, Scale, and Animation Issues Identified
918 8:49p 🔴 Animal Sizes, Tree Heights, and Capture Tool Pre-Hook Updated
923 8:51p 🔵 City Simulation Scene — Visual Bug Analysis and Generation Requirements
917 8:52p ✅ Code-Native Asset Set Expanded with Town Square Elements
919 8:54p 🔵 Petunya Wars Building System Architecture — Content Pipeline and Validation
920 " 🟣 Four New Town Dressing Building Kinds Added — statue, fountain, hedge, town_square
921 " 🟣 Procedural 3D Geometry for Statue, Fountain, Hedge, and Town Square in modular.ts
922 " 🟣 Showcase Town State Generator Script Created for Visual Testing
924 " 🟣 City Scene Generator — Animal Sizes, Walk Animation, and Asset Layout Redesign
925 9:02p 🔵 City/Game Scene — Visual Layout Analysis from Reference Image
926 " 🔵 Petunya Wars — Decoration Portrait Rendering Pipeline
928 " 🔵 Asset Sourcing Confirmed in ASSETS.md — Animals, Trees, Props from Named Packs
929 " 🟣 lakes.ts New Content Module Added to packages/content
930 " ✅ Village-Scale Test Updated — Construction Portrait Count 85 → 89
927 9:03p 🟣 Decoration Portraits Alpha-Matted and Registered into Campaign Art Pipeline
931 9:04p 🔵 Placement & Test Architecture for Campaign World — Key Module Signatures
S61 Fix animal sizes, walk animations, tree sizes, generate civic center scene with lakes/decorations/flags/statue — Petunya Wars game project. Browser test status check. (Dec 1, 9:04 PM)
S62 Fix animal sizes/walk animations, tree sizes, generate civic center scene with lakes/decorations/flags/statue — plus browser test investigation (Dec 1, 9:17 PM)
937 9:17p 🟣 Pirate Faction System — Patrol AI, Combat, Island Siege
938 10:06p 🔵 Pirate System Already Exists Across Codebase
939 " 🔵 New Meshy AI GLB Assets Staged in models/new-assets
940 " 🔵 Existing Pirate System Architecture — Full Simulation Already Implemented
941 10:07p 🔵 Imported-Meshy Pipeline Requires Static GLBs — Pirate Ship May Have Animations
942 " 🔵 Pirate Simulation: Existing Tests Cover Patrol/Capture/Island-Destroy — Missing Gun Emplacements and Cost Gate
943 10:08p 🟣 Imported-Meshy Pipeline Extended — 4 New Models Added (Pirate Ship + 3 Town Buildings)
944 " 🔵 Ship Rendering System — Pirate Ships Use '#773d3e' Color, Meshy Unit Loader, No Dedicated Ship Fitter
945 10:09p 🔵 Pirate Panel Already Shows Text Health Counter — No Visual Health Bar CSS Exists
946 " 🔵 4 New Models Prepared Successfully — Lioncrest Manor 22.7 MB Exceeds 20 MB Test Limit
947 10:10p 🔴 Lioncrest Manor Single-Primitive Budget Fix — Per-Primitive Share Added to Simplification Loop
948 " 🔵 Lioncrest Manor Cannot Be Simplified Further — 357k Triangle Floor Regardless of Error Budget
949 " 🔵 Lioncrest Manor Simplification Truly Stuck — Prune Flag Has No Effect
950 " 🔵 Pirate Ship Preview Confirmed Good — Lioncrest Manor Sloppy Simplification Crashed Pipeline
952 " 🔴 Lioncrest Manor Now 5.08 MB at 39,521 Triangles — All 4 New Models Prepared and Previewed
953 10:11p 🟣 All 4 New Meshy Models Confirmed Renderable — Contact Sheet Preview Generated
951 10:12p 🔴 simplifySloppy API Has Different Signature Than simplify — vertex_lock Parameter Required
954 " 🟣 4 New Models Synced to Public Assets — imported-meshy.json Fully Updated
955 " 🟣 Pirate Island Counter-Fire + Patrol Routes Implemented in living-world.ts
956 10:13p ✅ sync-imported-meshy confirms 8 models at 388,513 triangles; 4 new GLBs untracked in git
959 " ✅ Full web app build succeeds with all pirate combat changes — 19.66s
957 10:19p 🟣 apps/web/src/campaign/navalCombat.ts created — ShotEffects, PirateDefences, fitImportedPirateShip
961 10:24p 🟣 Petunya Wars — Pirate Faction System with Island Siege Mechanics
962 10:32p 🟣 Petunya Wars — Pirate Faction System with Island Siege Mechanics
964 " ✅ Market Model Textures Downscaled from 2048 to 1024 — Imported Meshy Pipeline
965 " 🔵 World Browser Test Also Failing — 164s Timeout on Fleet/Fog/Camera Render
963 " 🔵 Dominion Browser Test Failing — FBX Asset Load Check Timing Out
967 10:33p 🔵 Campaign Load Time Measured at 21.5s — Largest Assets Identified
968 10:37p 🔵 World-Browser Frigate Failure Persists Even at Lower CPU Load — Likely a Code Bug
966 " 🔵 Exact Failure Points Traced in World and Dominion Browser Tests
969 10:42p 🔵 Full Petunya Wars Changeset Reveals Complete Naval/Military/Pirate Feature Set
970 " 🔵 All 199 Unit Tests Pass — ArmyFleetPanel Confirmed Wired into App.tsx
S63 Petunya Wars: Add pirate boats with patrol/attack AI, ship shooting animations, destructible pirate island with 8 cannons, 10k coin task, and island health bar; also integrate 4 new Meshy 3D models (Dec 1, 10:42 PM)

Access 984k tokens of past work via get_observations([IDs]) or mem-search skill.
</claude-mem-context>
