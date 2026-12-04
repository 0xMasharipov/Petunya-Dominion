.. SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
.. SPDX-FileCopyrightText: 2026 0xMasharipov

Harbor stages, landmark proportions and rendering continuation
==============================================================

This continues the existing mountain reshaping, starter advisor and notification
medallion changes in the shared checkout. The two previously rejected grey
building conversions remain excluded. No new artwork or models were generated
for this continuation.

Harbor sources and placement
-----------------------------

The owner supplied three models in ``harbor/`` after public Meshy downloads were
blocked by browser verification and the authorized showcase lookup returned an
Enterprise-only HTTP 403. No second billed search was attempted; the response
reported no consumed-credit amount. The raw GLBs and their local review gallery
remain ignored authoring inputs. Source hashes, runtime hashes, polygon counts
and processing are in ``/assets/dominion-extras/v1/manifest.json``.

* Level 1: small timber cargo sheds and the Lanternlit Wooden Dock.
* Level 2: the larger timber cargo hall and Lanternlit Harbor Pier.
* Level 3: Brickworks Factory Station repurposed as the brick port station,
  together with the Lanternlit Harbor Pier.

All levels retain their saved 6 by 4 placement area, crane, dock workers and gulls.
The supplied pier replaces the cross jetty only after loading succeeds. A deck
plane is measured from the source geometry's broad upward-facing surfaces, so
posts extend below water and the boards meet the existing walkway. Shoreline
orientation and worker paths use the actual quay geometry. Every level has a
locally rendered construction portrait; previews include the complete harbor.

The new prepared files total about 15.9 MB, compared with about 164.7 MB of raw
sources. They contain 44,998, 29,804 and 59,980 triangles respectively. Offline
simplification and texture resizing cost no provider processing credits. Source
rights and provider task ownership have not been independently verified.

Building proportions
---------------------

The ancient temple now reserves 12 by 14 tiles, the largest building grounds.
Its original proportions and courtyards remain intact. The larger mass is the
landmark; cathedral spires can still rise higher. The combined bazaar reserves
10 by 8 tiles and includes the existing market-square model, five individual
stalls, clear aisles, awnings, produce, rugs and a cook fire. Homes, storage,
workshops, stations and civic towers have curated height caps at four metres
per tile. Citizens and troops keep the shared human scale.

New temple and bazaar placements store an optional ``footprint`` pair. Existing
saved placements without it keep their original 6 by 6 ground and scaled model;
they must be rebuilt to use the enlarged grounds. Collision checks, roads,
foundations, selection, scenery clearance, errands and celebrations use the saved
size. Previews and new construction use the new defaults. A rotated market's
walkable aisle rotates with its artwork.

Rendering evidence
-------------------

The unfinished profiling work traced most town draw calls to wildlife rather
than the terrain. Individual FBX mesh culling was disabled because source skin
bounds were wrong, leaving every off-screen animal rendered. Wildlife now culls
placed roots against the camera with a conservative sphere. This runs while
paused too, independently of animation, and preserves building-cleared herds.

The same developed-town fixture at high geometry detail measured 3,328 calls
before and 562 after, a reduction of about 83 percent. These are draw submission
counts from a software-rendered browser at reduced screen resolution, not a
hardware frame-rate benchmark. Scene totals include the other visual changes in
this continuation. Reports are in ``artifacts/continuation-before`` and
``artifacts/continuation-after``. Reproduce a bounded capture with
``node --import tsx tools/profile-world.mjs artifacts/render-profile high town``.
Use ``tools/capture-world-polish.mjs`` for named map captures after building the
web client.

Validation
-----------

``npm test`` covers footprints, harbor stage silhouettes, deck alignment, animal
culling and the existing simulation. ``npm run test:town-life-browser`` covers
advisor minimise/reopen/off/settings controls, notification artwork, all three
harbor stages, festivals, pause, expiry, deliveries, mobile and Turkish. Model
rendering uses ``tools/verify-world-proportions.mjs``; no renderer report is proof
of legal authorship. Game and terrain captures are local review artifacts.

Final checks on 2026-12-04: the production web build, server typecheck and content
validation passed. The main test suite passed 230 tests with the socket test
skipped by the sandbox; that test passed separately outside the sandbox. All
60 high/low model checks passed with no renderer errors. The extended browser
flow passed with no client errors or missing assets, including three harbor
stages, advisor controls, notification artwork, English/Turkish mobile layouts
and festival behavior. Mountain, island and landmark captures also completed
without client errors. Diff whitespace checks passed for the files in this
continuation; unrelated existing website whitespace was left unchanged.
