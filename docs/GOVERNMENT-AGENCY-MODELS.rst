.. SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
.. SPDX-FileCopyrightText: 2026 0xMasharipov

Government Agency generated model delivery
==========================================

Generated 5 December 2026 after the owner approved the secret-council designs,
the twelve multi-view references and the 120-credit route. All three model
tasks completed successfully. Actual reported consumption: **120 Meshy credits**,
40 per level. No replacement generation or paid retexture was submitted.

Delivered files
---------------

Local delivery directory: ``artifacts/government-agency/models-v1/``.
``index.html`` provides rendered previews, download links and an interactive
GLB inspector when served over HTTP. ``manifest.json`` contains sanitized
provider lineage, reference hashes, model hashes, sizes, measured triangle
counts, map dimensions and local render results. It contains no signed provider
download URLs. The downloaded GLBs are self-contained.

.. list-table:: Measured source files
   :header-rows: 1
   :widths: 9 31 19 19 22

   * - Level
     - Identity
     - Detailed triangles
     - Low-poly triangles
     - Detailed / low-poly bytes
   * - 1
     - Veiled Registry
     - 4,239,420
     - 65,714
     - 159,719,272 / 10,066,192
   * - 2
     - Inner Council
     - 4,068,356
     - 64,986
     - 152,647,088 / 10,098,944
   * - 3
     - Grand Veiled Council
     - 4,395,892
     - 70,468
     - 163,711,996 / 10,355,588

File names are ``models/level-N-detailed.glb`` and
``models/level-N-low-poly-normal-only.glb``, where N is 1, 2 or 3.
The detailed meshes contain 4096-square base-colour and normal maps and a
2048-square metallic/roughness map. The separate low-poly meshes contain UVs
and a 2048-square normal map, **without base-colour or metallic/roughness maps**.
The generated low-poly copy is not a fully coloured runtime asset.

These are detailed authoring masters and provider low-poly copies, not an
already integrated in-game building family. The source models retain provider
scale/orientation. Physical scale, colour baking or transfer for runtime copies,
offline LOD preparation and the game's reserved-plot behavior remain integration
work. Do not load the multi-million-triangle masters as ordinary campaign
buildings. The intended 10 x 8 tile reservation and progressively larger
occupied envelopes remain specified in ``docs/GOVERNMENT-AGENCY.rst``.

Provider lineage
----------------

All producing tasks use resource ``multi-image-to-3d``, with ``ai_model`` pinned
to ``meshy-7.5``, Meshy-7 textures, 4K texture resolution, PBR enabled,
``add_low_poly:true`` and ``low_poly_detail:high``. Four approved reference
images were supplied to each task, front first. Only GLB output was requested.

.. list-table:: Completed task IDs
   :header-rows: 1
   :widths: 8 46 46

   * - Level
     - Producing task
     - Low-poly child ID
   * - 1
     - ``01a245f8-17e5-742b-8b66-df6898b25ff2``
     - ``076a945f-a7e5-525a-9ab4-aeee3b09632f``
   * - 2
     - ``01a245f9-3150-717f-b3b5-9948ec1432bf``
     - ``7fca38bc-036f-5e4a-ab0c-f3cbf7125281``
   * - 3
     - ``01a245f9-cbe7-767c-89e3-78b669755f02``
     - ``8fb14c9a-1594-505b-883c-5ebd005d00cd``

Full task JSON, CLI sidecars, operation IDs, source downloads and submission
records remain in ``.local-authoring/government-agency/models/v1/level-N/``.
For example, ``master_meta.json`` is the private sidecar for each detailed
download. It can contain signed URLs and must not be published. The delivery
GLBs are immutable hard links to those preserved downloads to avoid duplicating
large files on this nearly full filesystem. Changing one link's contents would
also change the other; make a separate copy before editing either source.

The first sandboxed npm invocation failed DNS resolution before the CLI ran;
it did not submit a Meshy task. The successful retry and every accepted task
were retained. Later status and download retries used the existing task IDs.
The CLI's normalised task summary omits the new low_poly field; its raw task
record was used to locate the child models. Only the Meshy CLI accessed its
credential store; no credentials were copied into project records or delivery.

Preview and verification
-------------------------

Four provider-rendered views per level are under ``previews/``. Additional
front, overhead and lightweight-model captures were rendered locally from the
actual six downloaded GLBs. The overhead views show the open pentagonal courts
and the larger level-three nested blocks. Fine paving/emblem and connecting
passage details vary from the reference illustrations; this is generated
geometry, not an exact architectural reconstruction.

``node tools/verify-government-models.mjs`` checks hashes, loads all six models
through Three.js GLTFLoader under the desktop content security policy, compiles
their materials, checks texture decoding and GPU upload, compares scene triangle
counts and saves actual-model captures and ``verification.json``. All six checks
passed with no page errors or missing assets. One geometry remained registered
after each model switch, confirming that the previous model geometry was
released. This is not a full memory-leak proof. Rendering used headless Chromium
with SwiftShader; it is not a hardware FPS benchmark.

The Meshy CLI's local ``inspect faces`` also passed all six files: a 5-million
face diagnostic cap for detailed masters and a 100,000-face cap for low-poly
copies. Those caps do not establish a campaign runtime budget. Image dimensions,
embedded image data, self-contained GLB structure, material map roles, hashes
and file sizes were checked independently.

For a local interactive review, run:

.. code-block:: sh

   node tools/verify-government-models.mjs --serve

It prints a loopback URL, serves only this delivery directory and closes after
30 minutes. Select a level and model version, then load it; drag to orbit and
scroll to zoom. The large detailed masters load only on request. Alternatively,
Meshy CLI ``view`` can open any delivered GLB in its local model viewer.

No commit, push, website deployment, campaign construction entry or saved-game
placement migration was performed for this model-generation delivery.
