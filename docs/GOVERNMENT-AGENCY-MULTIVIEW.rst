.. SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
.. SPDX-FileCopyrightText: 2026 0xMasharipov

Government Agency multi-view reference pack
==========================================

Prepared 5 December 2026 following the owner's approval of the secret-council
direction and request to generate all sides for Meshy. This stage delivers
reference images, not a playable building integration. The owner subsequently
approved generation; the three completed model deliveries and actual charges
are documented in ``docs/GOVERNMENT-AGENCY-MODELS.rst``. Statements in the
original reference ZIPs describe their preparation stage before that approval.

Contents
--------

The local review directory is
``artifacts/government-agency/references/multiview-v1/``. It contains:

* ``index.html``: responsive review gallery with full-size image links.
* ``government-agency-all-levels-views.zip``: all twelve selected PNGs and
  portable image ordering/provenance records.
* ``government-agency-level-1-views.zip``, ``government-agency-level-2-views.zip``
  and ``government-agency-level-3-views.zip``: four images for each building.
* ``mesh-inputs.json``: selected file paths, view labels, hashes and input order.
  Paths are relative to this directory. Model settings remain unset.
* ``manifest.json``: reference source, dimensions, SHA-256 hashes, visual-review
  scope, omitted drafts and submission status.
* ``README.txt``: standalone handoff instructions included with the archives.

Every level has four individually saved PNGs in front, right, rear and left
order. The fronts are unchanged copies of the approved v2 references. Nine
selected additional images were generated using the built-in image tool.
Three intermediate drafts were superseded during review and are excluded from
the input sets and ZIPs. The selected level-three right image is named
``level-3/right-corrected.png``; it is explicitly ordered as the right view.
Do not select the earlier ``level-3/right.png`` by globbing the directory.

Design and review
-----------------

Level one is the two-story Veiled Registry with a small enclosed court. Level
two is the larger Inner Council with inner arcades and corner pavilions. Level
three has two concentric pentagonal blocks, garden/walkway channels, radial
connections and a smaller inner light court. Each set retains the dark stone,
pale carved surrounds, green roofs, amber windows and brass geometric details
of its approved front design.

Side directions use elevated oblique cameras so roofs, courtyards and adjacent
facades remain visible. The rear views expose the far-facing walls and do not
duplicate the main brass-star entrance onto the back. A level-two side draft
was replaced for adding an extra corner pavilion. Level-three drafts were
refined so the inner roof lantern follows its rear vertex when viewed from
different directions.

These are generated architectural references. They are not calibrated camera
captures of an existing mesh, and fine masonry, window spacing and other small
details can vary. Visual review checks overall masses, entrance direction,
open courts and obvious duplicate structures; it does not establish exact
multi-view correspondence. Verify the five-sided plans, connected passages,
roof joins, open courtyard geometry and actual bounds after mesh generation.
The planned 10 x 8 tile reservation is unchanged.

Meshy handoff
-------------

For each building, supply the four separate files in that level's recorded
order to ONE multi-image-to-3D task. Start with the front. Never combine all
twelve images or different levels in one task. The gallery is a review aid,
not an image input. Do not upload a screenshot of its page instead of the PNGs.

The owner-approved direction has moved from single-image to multi-image input.
The original 45-credit single-image estimate therefore no longer describes the
proposed pipeline. Current published prices and model constraints are recorded
in ``docs/GOVERNMENT-AGENCY.rst``. Verify current CLI support, balance, price and
game-usable topology settings before submitting any additional model task.
The reference-preparation stage submitted no Meshy model tasks. The subsequent
approved generation completed three tasks and consumed 120 credits; its model
record is linked above. The built-in image tool did not report image charges.

Provenance and verification
---------------------------

The complete generation prompts, including superseded attempts, are retained
privately in
``.local-authoring/government-agency/references/multiview-prompts-v1.json``.
Do not include that private file or raw provider outputs in release archives.
The review directory is ignored by Git and deployment; prepared models and
sanitized runtime provenance will be separate deliverables after generation.

All twelve selected PNG signatures, dimensions, recorded hashes and file sizes
were checked. The front copies match the approved source hashes. Each ZIP is
checked for integrity and contains only its selected references and handoff
records. Local gallery links and the portable input paths are checked against
the files on disk. These checks verify delivery integrity, not 3D reconstruction
accuracy or gameplay behavior.
