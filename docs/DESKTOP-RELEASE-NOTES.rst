.. SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
.. SPDX-FileCopyrightText: 2026 0xMasharipov

Petunya Dominion 0.4.11
=======================

Pirate island presentation
--------------------------

* Pirates now walk validated routes on the actual dock surface. Palm canopies,
  roofs and disconnected ledges are excluded from navigation. Foot height
  follows the sampled route instead of interpolating only its endpoints.
* Cannon bastions have foundations that extend below the waterline, with
  stone and timber surface detail to fit the fortress scenery.
* The same six pirate characters, walking/drinking animations and naval
  combat rules are retained. Existing campaigns remain compatible.

Website and project documentation
----------------------------------

* Seven new in-engine gallery views replace the old selection: a designed
  city, harbour, bazaar festival, pirate fortress, dock crew, winter and coast.
  The town is staged for development captures, with cinematic cameras and
  exposure. No generated gameplay images are used.
* The requirements section has new generated illustrations and clearer
  provisional hardware guidance, with no certified performance claim.
* The repository README replaces the promotional banner with an architecture
  diagram and explains TypeScript, Electron and the project's experimental,
  player-led development goals. The owner-requested instruction files are
  removed; licensing and third-party credits are retained.

Platforms
----------

Windows x64 Setup, Linux x86-64 AppImage and universal macOS DMG use the same
release source. The native release workflow validates each packaged client,
checks its high/low-detail textured models and records installer checksums
and workflow-origin attestations.

macOS remains ad-hoc signed and unnotarized, with manual updates. The online
backend is required for campaigns. The content identifier remains
petunya-0.9.0, rules version 7. This is an actively developed experimental
portfolio game by Zinurbek Masharipov / 0xMasharipov.
