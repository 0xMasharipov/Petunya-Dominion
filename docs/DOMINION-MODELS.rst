.. SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
.. SPDX-FileCopyrightText: 2026 0xMasharipov

Supplied Dominion models — 0.4.6
================================

The owner supplied 47 Meshy-labeled GLB exports in the local ``dominion-v2``
directory. Their provider filenames and source SHA-256 hashes are retained in
the runtime manifest. Generation task ownership and license details were not
independently verified; these records document the supplied files and processing,
not legal proof of authorship. Existing third-party notices remain applicable.

The original files remain local, unchanged, with descriptive filenames and a
front/back preview gallery. Numeric preview aliases remain available for all
47 models. Authoring originals are excluded from Git and deployment packages.

Runtime preparation
-------------------

Twenty-four selected models are copied into
``apps/web/public/assets/dominion-models/v2`` after offline meshoptimizer
simplification and embedded texture resizing to 1024 or 1536 pixels. Position
and UV-aware simplification preserves texture seams; normals are rebuilt where
needed. High and low settings use the same supplied models, with fewer polygons
on low. No generation or paid Meshy task was run for this import.

The public manifest records source and runtime hashes, filenames, triangle
counts, processing methods, texture sizes, portrait hashes and verification.
The runtime GLBs total 58,804,888 bytes and 650,258 triangles. All 24 models and
the assembled bazaar pass decoding, GPU texture upload and geometry checks at
both quality settings under the desktop content security policy.

Requested placements
--------------------

* Houses: #26 level one, #20 and #24 level two, #07 level three. Higher tiers
  appear larger within their existing placement footprints.
* University #44; grand cathedral #06; parish church #14; village church #30;
  mosque #27; ancient temple #02; golden pavilion #13.
* Trading harbors use the supplied timber hall #39, crane and townhouse
  assembly described in ``HARBOR-TOWN-LIFE.rst``. Model #10 remains retained
  as a supplied source. Level-two town hall #43; parliament #35; barracks #34.
* Lumber camp #38; cattle and sheep pens #36 with their respective animated
  animals. These are visual replacements for the existing production chains.
* A six-by-six bazaar contains five distinct stalls: #01, #04, #09, #28, #46.
  It supplies marketplace service and has its own construction cost and upkeep.
* Cobblestone paving uses an albedo reference from #47. It is available in age
  one, costs 3 gold and 1 stone per tile, and carries freight faster than stone
  roads but slower than concrete roads.
* Optional roadside lanterns use #16. Every fourth eligible road tile costs an
  additional 8 gold and 1 plank. Retrofitting charges once; road upgrades retain
  lamps without charging again. A stroke is atomic if materials are insufficient.

Worship buildings and landmarks give the strongest nearby active satisfaction
bonus rather than stacking unlimited bonuses. The parish church is cheaper and
smaller than the grand cathedral. Rendered construction portraits use the actual
models, including separate residence tiers and town hall levels.

The catalog is ``petunya-0.9.0``, rules version 7. Campaigns from
``petunya-0.8.0`` / rules 6 upgrade when loaded and are persisted through the
existing revision-controlled save. Older incompatible terrain/rules remain blocked.
