.. SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
.. SPDX-FileCopyrightText: 2026 0xMasharipov

Supplied asset review and world proportions
===========================================

The 38 owner-supplied GLBs in ``dominion-v2/extra-assets`` were rendered from
front and back and checked for texture decoding and GPU upload. The original
files and review gallery remain local and unchanged. Their Meshy filenames are
provider labels, not independently verified task ownership or license grants.
No Meshy generation, paid processing, or community-model downloads were used.

Selection
---------

The historical timber, stone and industrial models fit the existing supplied
Dominion collection. Ten selected runtime models are recorded, with source and
runtime SHA-256 hashes, in ``/assets/dominion-extras/v1/manifest.json``:

* Cobblestone Pathway supplies the bazaar's albedo.
* Antique Cannon on Wooden Wheels supplies field guns; Industrial Era Field
  Cannon supplies the later siege battery.
* Ironstone Outcrop, Mossy Angular Rock and Tall Rock Formation supply mineral
  deposits and ambient rocks.
* The Well of Timber and Stone, Wooden Storage Shack, Old Brick Factory and
  Rustic Merchant Stall replace the well, warehouse, brick kiln and basic bazaar.

The radar and satellite structures are unsuitable for the historical streetscape.
Low Poly Rock Formations contains an arranged sheet of multiple rocks and is
not scattered as one prop. The windmill export separates its blades from its
body and is not substituted for the existing animated mill. The two generically
named exports are not assigned new identities or resource functions.

Preparation
-----------

``tools/dominion-extra-plan.json`` records the reproducible selection and budgets.
Run ``node tools/prepare-dominion-models.mjs --extras`` and then
``node tools/sync-dominion-extras.mjs`` to prepare and copy runtime models.
The two rock surface bakes must exist before preparing those models; the initial
bake uses the locally supplied originals and the already prepared paving model.
``node tools/prepare-extra-paving.mjs`` captures unlit albedo locally, crops and
mirrors its edges, and records the resulting texture fingerprints. The small
rock meshes receive box-projected UVs from those supplied surface captures;
this avoids stretching the original triangle atlases during heavy decimation.
The original texture atlases and full-detail source meshes remain unchanged.

``node tools/verify-world-proportions.mjs`` checks high and low quality texture
uploads, renders the assembled bazaar and a scale comparison, and compiles the
mineral materials. ``python3 tools/prepare-extra-portraits.py`` refreshes the five
changed construction portraits from those renders. The artillery portraits use
``node tools/render-military-assets.mjs --only=field_guns,siege_battery --overwrite``.

Scale and ground treatment
--------------------------

Visual scale uses four metres per tile and a 1.75-metre adult (0.4375 tiles).
Imported citizens, infantry and officers share that height. Mounted troops,
artillery and caravans use corresponding equipment bounds, and fallback people,
horses, guns and carts use compatible dimensions. Cosmetic citizen walking speed
is 1.4 metres per second. People and land units stand on the rendered terrain
triangles and raised road surface rather than the unrendered relief sampler. These are project art decisions, not Anno measurements.

Imported buildings are uniformly scaled within their placement footprints, with
curated upper heights for roofs, towers and spires. The smallest residence has a
larger frontage than before; the taller tiers remain distinct. Supplied wells
and town halls do not receive a second procedural size multiplier.

The bazaar keeps its six-by-six gameplay footprint. Five stalls face an open
central aisle, sit on the paving and stay within its curb. Its supplied stone
texture repeats at a fixed density and has subtle surface relief. The square
bypasses generic building normalization and the duplicate foundation slab.

Stone and ore deposits use supplied rock geometry and surface detail. Gold,
copper, iron, coal and gems appear as seams and inclusions in host rock, with
snow still settling on upward faces. Clay, sand and oil get textured patches
that follow terrain height. Scenery is instanced, respects building clearance,
and retains procedural fallbacks when a supplied model cannot load.

Reference
---------

The Anno developer Q&A explains why its people have deliberately exaggerated
proportions for readability rather than a strict physical scale:
https://www.anno-union.com/set-sail-for-the-next-vote/ (reviewed 2026-12-04).
This project uses that tradeoff as a reference while aiming for consistent
people, doors, stalls and equipment; it does not copy Anno assets or measurements.

Verification
------------

The web production build completes. The full suite reports 213 passes, no
failures and one WebSocket test skipped because of sandbox socket restrictions;
that test passes separately with local socket access. The updated in-game
browser test passes, covering supplied buildings, all five bazaar stalls,
infantry/artillery height, citizen ground height, supplied scenery, animal pens
and paid road lighting, with no missing assets or console errors. All 22 high/low
runtime render checks pass under the desktop content security policy.

Local review images are in ``artifacts/world-proportions`` and the in-game
screenshots and report are in ``artifacts/dominion-ui``. Render checks establish
successful decoding, rendering and texture upload, not legal authorship or an
independent source-rights assessment.

December 4 continuation
------------------------

The expanded selection now contains 24 prepared extras, including the retained
seven building imports, market props and the three supplied harbor models. The
latest curated heights, larger temple and combined market court are described in
``docs/CONTINUATION-POLISH.rst``. The extras manifest records 60 high/low render
checks across individual assets and assembled scenes. Existing saved temple and
bazaar footprints remain 6 by 6; new construction reserves 12 by 14 and 10 by 8
respectively, without changing the common human scale.
