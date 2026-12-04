Supplied harbor models
======================

The four GLBs supplied from Downloads were moved, without changing their bytes,
to ``models/imported-meshy/v1``. That source directory is ignored by Git and
Vercel, preserving the large originals without sending them to every deployment.
The original generation charges and task IDs are unknown; no new Meshy tasks
were submitted to use these files.

Runtime assignments
-------------------

* ``Meshy_AI_3D_20261019_texture.glb`` is a dockside fish shop. Its runtime copy,
  ``harbor-fish-shop.glb``, replaces the fishing hut in High graphics.
* ``Meshy_AI_Harbor_Lantern_20260911_texture.glb`` is a fishing rowboat with a
  lantern. ``fishing-boat.glb`` replaces the small moored boat beside fisheries.
  It stays tied to the jetty and gently bobs with the water; it is scenery, not a
  new commanded unit.
* ``Meshy_AI_Harbor_Villa_at_Sunset_20261115_texture.glb`` is the larger waterfront
  complex. ``harbor-villa.glb`` replaces the trading harbor in High graphics.
* ``Meshy_AI_Skull_Island_Fortress_20261129_texture.glb`` is the pirate island's
  stronghold from 0.4.7, as ``skull-island-fortress.glb`` (58,065 triangles from
  4.86 million). It replaces the earlier ``skull-harbor-tavern.glb`` hideout.

Files are under ``apps/web/public/assets/imported-meshy/v1``. Their manifest
records original filenames and source fingerprints, runtime fingerprints,
measured triangle counts and assignments. The renderer reads
``apps/web/src/campaign/assets/imported-meshy.json`` separately from the generated
Meshy catalog, so later generated-catalog refreshes do not erase these choices.

Runtime exports
---------------

The source files total 330,591,380 bytes and 8,079,280 triangles. Runtime copies
total 25,278,732 bytes and 301,080 triangles. Embedded JPEG textures are resized
to at most 2048 pixels for buildings and 1024 pixels for the fishing boat.
All buffers and textures remain embedded in each GLB.

UV seams are retained during simplification. The pirate tavern keeps 248,724
triangles because its many texture seams cannot be collapsed aggressively
without visibly smearing the artwork. It is a single High-graphics landmark;
the other copies contain 33,436, 4,854 and 14,066 triangles respectively.
Low graphics keeps the existing lightweight building and boat renderers.

Model instances share cached geometry and materials. Their placement, scale and
ownership are independent. A new boat is discarded if its building was replaced
or removed while the asset was loading. These visual replacements do not change
building footprints, costs, production or pirate combat rules.

Recreate exports from the preserved sources::

   node tools/prepare-imported-meshy.mjs
   node tools/sync-imported-meshy.mjs
   npm run content:check
   node tools/capture-imported-models.mjs

The exporter requires Python with Pillow and the pinned meshoptimizer development
dependency. Its offline simplification follows the library's documented
seam-preserving mode:
https://github.com/zeux/meshoptimizer/blob/master/js/README.md

Rendered inspections are written to ``artifacts/imported-meshy``. The campaign
renderer browser check also captures the imported harbor and fishery, including
their moored boat.
