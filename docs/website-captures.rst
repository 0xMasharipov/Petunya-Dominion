.. SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
.. SPDX-FileCopyrightText: 2026 0xMasharipov

Website capture workflow
========================

The gallery uses actual Three.js client renders, with a staged development town
and cinematic cameras. Promotional illustrations are labelled separately.
The town is an authoring fixture, not a new campaign preset or a claim that a
normal campaign starts with a completed city.

``tools/website-scene.ts`` places the current buildings, roads, public gardens,
ships and companies on the wide Crown Seas map. Footprint checks reject
overlapping buildings, water, lakes and blocked mountain ground. A festival
is active. ``tools/capture-website-scenes.mjs`` opens the built client with that
state, waits for model jobs and all six pirate rigs, then renders clean views.
The captures use high-detail assets, shadows, an adjusted camera and ACES
exposure. They are not AI-painted or retouched gameplay images.

Reproduce from the repository root::

   npm run build
   node --import tsx tools/capture-website-scenes.mjs artifacts/cinematic-polish/final
   python3 tools/prepare-website-captures.py artifacts/cinematic-polish/final
   npm run website:build
   npm run test:website

The browser executable defaults to ``/usr/bin/chromium``; override it with
``PETUNYA_CHROMIUM``. Capture verification records missing resources, browser
errors, camera settings, crew count and approximate rendering costs. An error
or missing asset fails the capture. Runtime WebP variants retain source hashes
and capture metadata in ``assets/website/captures-v4/manifest.json``.

Pirate navigation samples actual fortress triangles, rejects roofs and steep
or disconnected surfaces, and follows validated beach/deck routes. Cannon
bastions extend below the waterline rather than floating over the sea. Tests
also raycast every crew route against the supplied fortress GLB.

Hardware guidance
-----------------

``apps/web/public/requirements.json`` is the canonical public hardware guidance.
These are provisional development targets, not measured minimums or a frame
rate promise. The capture host used software WebGL, so these captures cannot
certify performance on a particular CPU, integrated GPU or discrete GPU.

The dense staged town measured approximately 89 MiB of unique geometry arrays
and 1.25 GiB of estimated RGBA texture storage, plus roughly 300 MiB of JavaScript
heap. Texture storage assumes RGBA8 and generated mipmaps; it is not a driver
allocation measurement. Geometry arrays are counted once even when terrain
sectors share them. Browser processes, render targets, operating-system memory
and driver allocations need additional headroom.

That supports publishing 8 GB system memory and 2 GB available graphics memory
as a starting target, with 16 GB RAM and 4 GB graphics memory suggested for room
to grow. Shared graphics memory competes with system memory. Apple Silicon uses
unified memory. Actual hardware benchmarks are still needed before declaring
verified minimums. The suggested CPU is a modern quad-core, not an unsupported
claim that six cores are mandatory.

The requirements illustrations were generated using OpenAI's built-in image
generation tool. Private masters and briefs remain in ignored local authoring
storage; runtime variants and provider/hash records are public. They are used
only as section artwork, not as evidence of gameplay or hardware performance.
