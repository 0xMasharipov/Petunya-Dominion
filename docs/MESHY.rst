Meshy asset workflow
====================

Meshy's official setup uses its CLI and generation skills. This workstation uses
the documented rootless fallback because its system npm directory is not writable.
The CLI is pinned to 0.8.6 and cached by npm; no sudo or project dependency is needed.

Run the CLI through the project launcher::

   node tools/meshy.mjs auth status --format json --no-update-check
   node tools/meshy.mjs balance --format json --no-update-check

The official ``meshy-3d-generation`` and ``meshy-3d-printing`` skills are installed
in the user's Codex skills directory. Device authentication completed and account
verification succeeded on December 1, 2026. Model creation requires a Meshy Pro
plan or above. Account verification and balance checks spend no credits.

Only the Meshy CLI manages its user credentials. Do not add tokens or API keys to
the game, environment files, source control or asset metadata.

Petunya inventory
-----------------

Regenerate the asset inventory without creating paid jobs::

   node --import tsx tools/plan-meshy-assets.ts

The plan is saved privately under ``.local-authoring/meshy/asset-plan.json``. It
includes all 85 building types, all 20 unit types and the pirate hideout. Roads,
bridge/railway surfaces remain procedural. Flag cloth remains dynamic and its
hardware now uses a separate Meshy prop. Existing CC0
scenery and animated farm animals remain available. The current plan contains
101 base generated models, two additional hardware/machinery parts and five
entries whose layout or cloth is still controlled by code.

All 80 building models, all 20 unit models and the pirate hideout are downloaded.
Twenty-one isolated references were generated for units and the hideout; two ship
references were refined to correct their sailing rigs. Six humanoid units have
rigged models plus bundled walking and running animations. Cavalry, artillery,
ships and the caravan use static meshes and the game's existing movement effects.

Use smart topology for game meshes: ``meshy-t2`` for buildings/ships and
``meshy-t2.5`` for characters, with 2K ``meshy-n1`` textures. The inventory records
triangle targets, reference paths and intended GLB destinations. These are targets;
downloaded models must be inspected and their actual face counts measured.

Delivery and integration
------------------------

Runtime files are under ``apps/web/public/assets/meshy/v1``. The four sanitized
manifests record task IDs, resources, actual credits, measured triangles, byte
sizes and SHA-256 fingerprints:

* ``manifest.json``: 80 buildings.
* ``units-manifest.json``: 20 units and the pirate hideout.
* ``rigs-manifest.json``: six rigs, each with rigged, walking and running GLBs.
* ``parts-manifest.json``: a blade-free windmill tower and a flagpole body.

The 121 self-contained GLB files occupy 543,230,808 bytes (about 518 MiB).
Model triangle counts range from 1,300 to 5,774. Every file has embedded
textures and buffers; there is no runtime dependency on Meshy or signed URLs.
Rendered previews were inspected for every base model.

Refresh the renderer's registry after adding or replacing a validated delivery::

   node tools/sync-meshy-models.mjs

High graphics loads the generated base-level buildings and unit models, caches
shared geometry/textures, and gives each infantry instance its own skeleton.
Walking clips play while companies move and pause when they stop; root travel
is removed because simulation coordinates own movement. The pirate island loads
the generated hideout. Low graphics retains the existing optimized renderer.
Housing upgrades, paper mills and oil pumps retain their existing models so that
tiers and machinery animations remain visible. Flour mills now use the generated
tower with four separate lattice sails around its axle; only the sails rotate.
They stop when production stops or the campaign is paused. Wells render at 45%
of the old visual scale while retaining their gameplay footprint.
Generated flagpoles replace only the hardware: each flag keeps its own canvas,
editable heraldry, material and waving animation. Low graphics retains the
original pole hardware and also benefits from the smaller well and new sails.
Infantry companies keep their instanced formation with the generated soldier
as their leader. Generated models fall back to existing art if loading fails.

Credits verified after completion: 3,100 initial, 1,851 consumed, 1,249 remaining.
The cost comprises 1,545 for 103 models, 252 for 21 references, 24 for two corrected
references, and 30 for six rigs. Walking/running files were included with rigging;
no separate paid animation jobs were submitted.
The two new parts cost 30 credits in total. Their clean references were generated
with the built-in image tool and added no Meshy reference-generation charge.
The sanitized batch receipt, reference task IDs and totals are in
``docs/meshy-delivery.json``.

Validate the delivery and renderer::

   npm test
   npm run typecheck
   npm run content:check
   npm run build
   npm run test:meshy-browser

The browser check loads the actual campaign renderer, verifies generated buildings,
units and the cove, and checks that a walking skeleton advances while moving and
pauses when idle. Screenshots and its report are written to ``artifacts/meshy``.

Further generation
------------------

Verify the account and balance, then compare the planned stages with Meshy's
published pricing before paid submissions. Submit each task once with ``--async``
and retain its resource and task ID. Resume that same task after an interrupted
wait; do not regenerate to recover an existing output.

Keep task sidecars, signed download metadata, previews and intermediate files in
the private authoring directory. Only validated runtime models and sanitized
provenance belong under ``apps/web/public/assets/meshy/v1``. Inspect available
rendered previews, check geometry and material budgets, and integrate models with
the renderer before claiming the complete game asset set is delivered.

Official instructions:
https://www.meshy.ai/api/mcp/install?workflow=setup&agent=claude-code&from=hero

Pricing reference: https://docs.meshy.ai/en/api/pricing
