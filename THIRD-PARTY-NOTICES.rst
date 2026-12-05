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

The extra supplied model review and proportion changes are documented in
``docs/WORLD-PROPORTIONS.rst`` and
``apps/web/public/assets/dominion-extras/v1/manifest.json``. Source and runtime
hashes, offline simplification, derived surface bakes and rendered UI portraits
are retained. The original files remain local. Provider task ownership and
source license details have not been independently verified; no new generation
or community asset downloads were performed.

The working harbor reuses the supplied timber hall, medieval crane and existing
house model, with their hashes and processing in the Dominion manifests. The
assembly, local surface/portrait rendering and code-native town activity are
documented in ``docs/HARBOR-TOWN-LIFE.rst``. No Anno models, artwork or code were
imported. Researching public Meshy listings did not transfer their authorship or
license claims to the supplied files.

The additional harbor stages use the owner-supplied
``Meshy_AI_Lanternlit_Wooden_Dock_20261116_texture.glb``,
``Meshy_AI_Lanternlit_Harbor_Pier_20261021_texture_remesh_tri.glb`` and
``Meshy_AI_Brickworks_Factory_Station_20261115_texture.glb``. Their original
files remain local in ``harbor/``; source/runtime hashes and offline processing
are retained in ``assets/dominion-extras/v1/manifest.json``. Provider task
ownership and source rights remain independently unverified.

Rgsdev/Quaternius geometry baked into project data files retains its source
license even when the containing code also has original project contributions.
File-family SPDX declarations distinguish those mixed files. In uncertain cases,
the SPDX inventory uses ``NOASSERTION`` pending a specific rights assessment.
Do not infer a proprietary asset license solely from its repository location.

The refreshed website uses rendered views of a curated local game campaign,
current military portraits, and the existing generated macOS platform medallion.
The medallion's recorded provider is Pollinations z-image-turbo; its local raw
master and published copy retain fingerprints in ``assets/website/manifest.json``.
That refresh did not generate new images. These records retain provenance without
asserting independently verified source ownership.

The owner-requested coffee support illustration was subsequently generated with
OpenAI's built-in image generation tool. Its transparent WebP variants and source
fingerprints are recorded in ``assets/website/support/manifest.json``. The raw
master and brief remain local. This record does not establish independent human
authorship, exclusive copyright, or third-party clearance.

The pirate island uses the owner-supplied
``Meshy_AI_Skull_Island_Fortress_20261129_texture.glb``. The original stays local;
its source and runtime hashes and offline simplification are recorded in
``assets/imported-meshy/v1/manifest.json``. The earlier hideout model is no longer
registered. Nine further owner-supplied models (market produce, cook fire, barn,
mine entrance, stone patio, factory, steamworks terminal, signal station and
belfry) are recorded in ``assets/dominion-extras/v1/manifest.json``.
Provider task ownership and source rights remain independently unverified.

Twenty-four notice and guide medallions in ``assets/notices/v1`` were generated
through Pollinations (z-image-turbo) for release 0.4.7. Their briefs are in
``tools/generate-notice-art.mjs`` and published fingerprints in the folder's
``manifest.json``; raw masters stay in ignored local files and no credentials are
shipped. The macOS platform medallion was generated the same way. Rights in
generated images are reported as recorded by the provider terms, not as
independently verified authorship.


The festival parade adds eight owner-requested Meshy models: two musicians, two
children, drum, fiddle, flute and garland arch. Four automatic rigs include
walking animations. Provider task IDs, the reported 140-credit total and source
and runtime fingerprints are in ``assets/festival/v1/manifest.json``. Raw models
and signed task responses remain local. No independent determination of human
authorship, exclusive copyright or third-party clearance has been made.

The Government Agency adds three owner-commissioned Meshy 7.5 models, one for
each building level, and three construction portraits made from the provider's
preview renders. Runtime copies were simplified offline with meshoptimizer and
their textures resized; source and runtime fingerprints and triangle counts are
in ``assets/government-agency/v1/manifest.json``. Provider task IDs and the
reported 120-credit total are in ``docs/GOVERNMENT-AGENCY-MODELS.rst``. Detailed
masters and signed task responses remain local. No independent determination of
human authorship, exclusive copyright or third-party clearance has been made.

The festival tune, crowd ambience, children's play and parade footsteps were
generated through Higgsfield using Sonilo Music and Mirelo Text to Audio.
``docs/audio-assets.json`` retains job IDs, source/runtime hashes and measured
levels. Source files and generation briefs remain local. Actual charges were not
reported in the job responses. These are generated recordings, with no imported
soundtrack or cloned voice. See ``docs/FESTIVAL-PARADE.rst`` for integration and
verification details.


The cinematic website redesign adds three owner-requested promotional
illustrations: a harbor arrival, naval battle and shipbuilder's workbench.
They were generated with OpenAI's built-in image generation tool. Responsive
WebP copies, source fingerprints and provider records are retained in
``apps/web/public/assets/website/cinematic-v2/manifest.json``. Generation briefs
and PNG masters remain in ignored local authoring storage. The illustrations
are identified as promotional artwork, separate from actual development-build
gameplay captures. These records do not establish independently verified human
authorship, exclusive copyright or third-party clearance.

The v0.4.10 website update adds an owner-requested brass button frame generated
with OpenAI's built-in image generation tool. Transparent responsive WebP copies
and source fingerprints are in ``assets/website/button-v3/manifest.json``. The
master and generation brief remain in ignored local authoring storage. This
record does not independently verify human authorship or exclusive rights.

The supplied pirate crew update contains six textured Meshy character rigs with
walking and drinking clips. Task IDs, source/runtime hashes, processing records
and provider-reported credits are retained in
``apps/web/public/assets/pirates/v1/manifest.json``. Detailed masters and signed
provider responses remain local. Generated output and its source records are not
independent proof of exclusive copyright or third-party clearance.

Distribution
-------------

Future desktop packages include this notice, the project license/policy and the
retained third-party license directory under ``resources/legal``. Electron's own
license files remain beside the executable. Existing v0.3.0 binaries predate the
new legal-notice bundle; this repository update does not rewrite those binaries.
Dependency metadata is an inventory aid, not a completed legal clearance audit.
