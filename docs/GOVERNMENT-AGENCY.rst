.. SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
.. SPDX-FileCopyrightText: 2026 0xMasharipov

Government Agency: medieval secret council progression
=====================================================

Owner request: three attractive medieval government-building levels, generated
from references, with increasing built space and a final-level plot reserved
before the first building is placed. Created 5 December 2026.

Status
------

Three revised reference images have been generated with the built-in image
tool, inspected and saved locally. Revision two follows the owner's request for
a secret-society character and Pentagon-inspired architecture. The owner approved
that design, the twelve multi-view references and the generation route. All
three Meshy model tasks have completed; detailed textured masters and separate
normal-only lightweight copies are delivered locally. Actual model records,
previews and verification are in ``docs/GOVERNMENT-AGENCY-MODELS.rst``.
The earlier chancery images remain superseded references.

Game integration (5 December 2026): the family is registered as the buildable
``government_agency`` civic building; see `Integration record`_ at the end of
this document for what was done, what was measured and what remains open.

References and their SHA-256 fingerprints are in
``artifacts/government-agency/references/v2/manifest.json``. The additional views,
input ordering, review gallery and ZIP bundles are under
``artifacts/government-agency/references/multiview-v1/``; see
``docs/GOVERNMENT-AGENCY-MULTIVIEW.rst``. This review directory
is local and ignored by Git/deployment. Exact generation prompts are retained in
``.local-authoring/government-agency/references/reference-prompts-v2.json``.
Generated images establish a design reference;
they do not establish final mesh dimensions, hidden-side topology or legal
exclusive authorship.

Identity and architecture
-------------------------

Runtime family identifier: ``government_agency``. Construction-menu name:
Government Agency / Hükümet Dairesi. Its medieval expression is an enclosed
council headquarters where clerks keep registers, councils deliberate and
officials administer civic records. The mysterious appearance is an architectural
direction, not a claim about any real organization or a new espionage mechanic.
This distinguishes its appearance from the existing town hall, palace and worship
buildings. Initial integration should use the existing civic-building and
upgrade systems; new tax or government-policy powers are outside this asset
request and should not be silently introduced.

Shared design: a closed five-sided building plan, dark warm-gray limestone,
pale sandstone reveals, selective aged oak, weathered forest-green slate roofs,
patinated copper ridges, amber leaded windows and restrained brass geometric
medallions. A central entrance gable, recessed oak doors and paired wall lanterns
remain recognizable through all levels. The references contain five-pointed
geometric stars; they are not presented as verified emblems of a real society.
Symmetry, enclosed courts and layered access establish the secret-council mood.

The Pentagon reference supplies the five-sided plan and concentric circulation
idea; these designs use original medieval materials and massing. They do not
depict modern offices or the actual Pentagon building. Avoid military clutter,
religious spires, oversized doors and horror motifs. The temple retains its
larger overall plot and skyline role. Architectural references do not establish
the exact number or connectivity of faces in the future generated mesh; verify
the model's plan and open courts after generation.

Level definitions
-----------------

.. list-table:: Physical targets, not measured generated geometry
   :header-rows: 1
   :widths: 9 28 24 39

   * - Level
     - Identity
     - Model envelope target
     - Architectural change
   * - 1
     - Veiled Registry / Gizli Kayıt Dairesi
     - 4 x 3 tiles; 16 x 12 m; 11 m maximum height
     - Compact two-story pentagonal ring, enclosed inner court, recessed
       entrance and a restrained geometric seal.
   * - 2
     - Inner Council / İç Konsey
     - 6 x 5 tiles; 24 x 20 m; 15 m maximum height
     - Wider and deeper archive ring, inner arcades, corner council pavilions
       and an expanded entrance chamber.
   * - 3
     - Grand Veiled Council / Büyük Gizli Konsey
     - 8 x 7 tiles; 32 x 28 m; 20 m maximum height
     - Two concentric pentagonal blocks, linked passages, open garden courts
       and a taller central council building with a small light court.

Targets include the model's snug plinth and attachments. The full axis-aligned
envelope includes open courtyard space; it is not a claim that the courtyard
is covered floor area. Each reference adds rooms and wings. Human elements
remain approximately constant: 1.75 m adult and 2.3 m door height. Final imported
meshes must be checked against those references; image generation cannot enforce
physical measurements by itself.

Reservation and placement contract
----------------------------------

Use a single **10 x 8 tile plot (40 x 32 m)** at every level. This is smaller
than the current new-placement ancient temple's 12 x 14 tile plot. All future
government-agency construction must reserve the entire 10 x 8 plot immediately,
including empty gardens and court margins at the first two levels. The visual
building occupies progressively more of that reserved land.

* Content definition ``size`` is ``[10,8]``, never the current level's model size.
  New building state should persist the same ``footprint:[10,8]`` so a future
  content adjustment does not silently expand existing saves.
* Orientation zero reserves 10 x 8; a quarter turn reserves 8 x 10. Use the
  existing plot center and rotation from ``buildingTransform``. Do not shift
  the anchor during an upgrade.
* Authoritative placement, client ghost, building collisions, road placement,
  lake/mountain/water rejection, territory checks, AI occupancy and selection
  outlines must all use the reserved plot. The reserved margins cannot host
  another building or a through-road that a later upgrade would cover.
* Fix the external entrance anchor at the midpoint of the front plot boundary.
  Provide a model-entry anchor per level and a connected internal paving path.
  The internal approach adapts to each gatehouse and courtyard layout; external
  road access stays at the same boundary. Rotate both anchors with the plot.
* Center model bounds within the plot with sufficient clearance for level 3:
  its 8 x 7 envelope leaves 1 tile on each side and 0.5 tile at front/back.
  Use a uniform per-model physical scale and then verify width, depth and height;
  do not stretch axes independently to force every asset into the same box.
* Show the full reservation in the placement ghost with the future expansion
  area identifiable. Describe the reserved plot in the construction panel so
  players understand why an early registry occupies a larger lot.
* Fill unbuilt reserved areas with modest paving/landscaping. Courtyard
  decoration must remain subordinate to the building and must not obstruct the
  entrance. Decoration changes must not create new gameplay inventory items.

Integration points and important existing behavior
--------------------------------------------------

``packages/content/src/index.ts`` defines BuildingDef/BUILDINGS and buildingSize.
``packages/simulation/src/planning.ts`` computes transforms and client placement
errors; ``commands.ts`` performs authoritative placement and upgrades;
``visibility.ts`` supplies dimensions; ``ai.ts`` uses building occupancy.
``apps/web/src/campaign/models.ts`` and ``dominionAssets.ts`` select imported
buildings, while ``world.ts`` places visuals and foundations. Every path needs
the same reservation, rather than introducing a second independent collision
rectangle in the renderer.

The current upgrade command increments ``level`` when construction starts;
canceling an upgrade decrements it. Decide the displayed construction-stage
model deliberately: preserve the last completed model while scaffolding is
active, then reveal the next completed model. Test cancellation and reload so
the largest model cannot flash early or survive a canceled upgrade. Upgrades
must never require a second land purchase or move the original plot.

Completed generation and remaining preparation
---------------------------------------------

Each completed Meshy multi-image-to-3D task used four approved views of ONE level,
front first. No task mixed architectural levels. Selected local image paths and
order are recorded in the multi-view pack's ``mesh-inputs.json``. These are three
architectural levels; each still needs appropriate coloured runtime LOD variants.

The earlier single-image plan used ``meshy-t2.5`` with a 30,000-triangle target
and 4K Meshy-7 PBR textures, estimated at 45 credits total. That is a superseded
route and estimate. The current published pricing table does not offer t2.5
for multi-image input. It lists 30 credits per textured 4K multi-image task with
Meshy 7.5/7.1, with an additional 10-credit low-poly option on 7.5/latest. Thus
the published estimates are 90 credits for three base tasks, or 120 with that
direct low-poly option, excluding any Ultra geometry surcharge or extra paid
stage. Recheck supported CLI/API parameters, the connected balance and the
chosen route's price before any additional paid submission. The approved route
used Meshy 7.5 with the direct low-poly option and actually consumed 120 credits
total. See `Meshy pricing`_ (read 5 December 2026) and the completed model record.

The detailed sources have 4K colour and normal maps, with 2K metallic/roughness
maps. Provider low-poly copies have UVs and a 2K normal map but no colour maps;
they need colour preparation before runtime use. All six GLBs were downloaded,
face-counted and rendered locally. References and provider target settings do
not guarantee exact geometric correspondence. These reference images used the
built-in image tool, not Meshy's billed image endpoint. Meshy model tasks
submitted for this building family: three successful tasks, 40 credits each.

Keep provider results, signed URLs, full-detail sources and briefs under
``.local-authoring/government-agency/``. Publish only prepared runtime assets and
sanitized provenance. Record resource/task ID, reference hash, source hash,
output hash, generation settings, actual bounds, actual counts and texture maps.
Never publish raw task sidecars containing signed URLs.

Prepare independent high/medium/low polygon variants offline from each completed
level. Compact unused vertices, retain UVs/materials/PBR maps, and preserve the
same building and decoration content across all graphics presets. Keep the
master and approved reference unchanged. No first-generation meshy/v1 runtime
fallback should be introduced. Inspect front/back/side renders, underside,
courtyard depth, arch openings, roof continuity and texture consistency before
registering the assets. If a model fails review, report it before a paid rerun.

Verification before completion
------------------------------

* Build level 1 and verify that another building or road cannot be placed in
  any part of the reserved future plot; verify both orientations and boundary
  adjacency without accidental extra exclusion tiles.
* Reject sites where any part of the final plot crosses water, lakes,
  mountains, existing buildings or disallowed territory. Compare client and
  authoritative results on the same cases.
* Upgrade through all levels without changing plot origin, road access or
  collision bounds. Save/load at each completed and under-construction level;
  cancel upgrades and verify model/state rollback.
* Confirm increasing occupied model width/depth and appropriate heights from
  actual transformed bounds. Render all three together with a citizen, a
  residence, the bazaar and temple at one common world scale.
* Render all nine level/polygon combinations. Check materials and textures,
  final plot containment, entrance paths, building portraits, picking and
  shadows under the desktop content security policy.
* Run content validation, type checks, relevant simulation tests, production
  build and a game-browser fixture exercising construction, upgrade, pause,
  cancellation and reload. Record actual results; this specification does not
  claim those future checks have passed.

Local reference images
----------------------

* ``artifacts/government-agency/references/v2/government-agency-level-1.png``
* ``artifacts/government-agency/references/v2/government-agency-level-2.png``
* ``artifacts/government-agency/references/v2/government-agency-level-3.png``

Integration record
------------------

Done and checked on 5 December 2026:

* ``tools/prepare-government-agency.mjs`` exports one coloured runtime copy per
  level from the detailed masters (45,000, 55,000 and 65,000 triangles; 2048
  pixel textures; about 6 MB each) to ``assets/government-agency/v1/`` with a
  manifest of source and runtime hashes. The normal-only provider low-poly copies
  are not used. Graphics presets reduce polygons at load, as for every model.
* Content: civic building, development level 1, plot ``[10,8]``, cost 900 gold,
  60 stone and 40 planks per level, +4 satisfaction to homes within 40 tiles.
  It adds no tax, policy or espionage power. New agencies persist
  ``footprint:[10,8]``.
* Placement uses the ordinary authoritative and client checks with the full
  plot, so roads and buildings are refused anywhere inside it in both
  orientations (``tests/government-agency.test.ts``). While writing that test a
  defect was found and fixed: a second building ordered in the same tick could
  overlap one just placed.
* Upgrades use the ordinary upgrade command, keep origin and footprint, and
  stop at level 3. While an upgrade is under construction the client keeps the
  last completed level's model standing and shows the next model only when the
  work completes.
* Models are fitted uniformly into square envelopes of 3.8, 5.6 and 7.4 tiles,
  because the delivered models are nearly as deep as they are wide. Measured in
  game (width x height x depth, tiles): 3.28 x 1.69 x 3.57, 4.70 x 1.62 x 5.26
  and 6.62 x 2.69 x 6.96. They are lower than the height targets above; axes
  were not stretched.
* A headless Chromium render (SwiftShader, high preset) showed all three levels
  and an in-progress upgrade with no page errors or missing assets.

Still open: a placement ghost that marks the future expansion area, a fixed
entrance anchor with an internal paving path, landscaping of the unbuilt
margins beyond the standard paved ground, AI use of the building, rendering of
all nine level and preset combinations, the cancel-upgrade and reload browser
fixture, and a common-scale comparison with the temple and bazaar.

.. _Meshy pricing: https://docs.meshy.ai/api/pricing
