Third-party notices and asset boundaries
========================================

.. SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
.. SPDX-FileCopyrightText: 2026 0xMasharipov

The project license applies only to original project rights. The following
components keep their own terms. This summary accompanies the original notices;
it does not replace them or narrow permissions such as CC0.

.. list-table::
   :header-rows: 1
   :widths: 30 15 55

   * - Component or source
     - License
     - Retained notice / provenance
   * - Kay Lousberg / KayKit Medieval Hexagon and Dungeon models
     - CC0-1.0
     - ``apps/web/public/assets/campaign/models/LICENSE-KayKit.txt`` and
       ``docs/licenses/kaykit-dungeon.txt``
   * - Rgsdev, Free 3D Modular Game Assets for Prototyping
     - CC0-1.0
     - ``docs/licenses/modular-prototyping.txt``; baked modular geometry records
   * - Quaternius, Ultimate Nature Pack and Farm Animals Animated
     - CC0-1.0
     - ``docs/licenses/ultimate-nature.txt`` and ``docs/licenses/farm-animals.txt``
   * - Manrope and Cinzel fonts
     - OFL-1.1
     - Full copyright and font-license texts in ``docs/licenses/manrope-OFL.txt``
       and ``docs/licenses/cinzel-OFL.txt``
   * - React, React DOM, Three.js and Phosphor Icons
     - MIT
     - Full installed-package notices in ``docs/licenses/software/``
   * - Fastify, node-postgres (pg), ws and Zod
     - MIT
     - Full installed-package notices in ``docs/licenses/software/``
   * - electron-updater
     - MIT
     - ``docs/licenses/software/electron-updater.txt``
   * - Electron and bundled Chromium components
     - Multiple independent licenses
     - ``LICENSE.electron.txt`` and ``LICENSES.chromium.html`` accompany the
       packaged runtime; those component-specific terms control
   * - Other npm packages and build dependencies
     - Per-package terms
     - The SPDX inventory records package-lock metadata, versions, sources and
       integrity values. Their original package licenses remain authoritative.

Generated and supplied project artwork
---------------------------------------

Generated illustrations, models, textures, audio and their transformations are
recorded in ``docs/assets.json``, ``docs/audio-assets.json``, the runtime asset
manifests, ``docs/MESHY.rst`` and ``docs/IMPORTED-MESHY.rst``. Supplied Meshy files
retain source fingerprints and known provenance. Those records are not proof of
exclusive copyright, provider-plan ownership, or third-party clearance.

The December 2026 streetscape additions are documented in
``docs/CITY-POLISH.rst`` and ``assets/city-polish/v1/manifest.json``. The new
plaza was generated from an owner-supplied reference whose source rights have
not been independently verified; its fingerprint and Meshy task are retained.

The owner-supplied Dominion building imports are documented in
``docs/DOMINION-MODELS.rst`` and ``assets/dominion-models/v2/manifest.json``.
Original filenames, source hashes and offline processing records are retained.
Provider task ownership and source license details have not been independently
verified. No new generation was performed for this import.

Rgsdev/Quaternius geometry baked into project data files retains its source
license even when the containing code also has original project contributions.
File-family SPDX declarations distinguish those mixed files. In uncertain cases,
the SPDX inventory uses ``NOASSERTION`` pending a specific rights assessment.
Do not infer a proprietary asset license solely from its repository location.

Distribution
-------------

Future desktop packages include this notice, the project license/policy and the
retained third-party license directory under ``resources/legal``. Electron's own
license files remain beside the executable. Existing v0.3.0 binaries predate the
new legal-notice bundle; this repository update does not rewrite those binaries.
Dependency metadata is an inventory aid, not a completed legal clearance audit.
