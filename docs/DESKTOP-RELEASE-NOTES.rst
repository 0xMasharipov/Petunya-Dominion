.. SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
.. SPDX-FileCopyrightText: 2026 0xMasharipov

Petunya Dominion 0.4.8
======================

Harbor and shoreline refinements
--------------------------------

* Harbor buildings have larger, clearer silhouettes at all three levels.
* The brick port station fills the back of its cargo yard.
* Trading harbors stand on a blended sand bank, with supplied textured piers
  replacing the placeholder plank fingers. Other waterfront buildings retain
  their existing quays.
* Construction portraits and website harbor captures match the updated harbor.

Recent improvements included in this release follow below.

A working treasury
------------------

* Business tax and army pay are now policies beside the home tax. Higher levies
  earn more and slow workshops; unpaid companies lose morale.
* Three treasury measures with cooldowns: an emergency levy, public grants and
  debased coinage, which raises prices for a while.
* The treasury panel shows income and spending per minute, and the top bar shows
  the net change under national gold.

Diplomacy you can see
---------------------

* Treaty, trade and loan offers, acceptances, refusals and declarations of war
  arrive as notices centred under the top bar, each with its own medallion.
* Offers can be accepted or declined from the notice. Ordinary news clears
  itself; warnings stay until dismissed.
* Treaties can now be declined.

Rooms with one code
-------------------

* Invitation links are gone. Every room has one nine-character code, shared by
  all of its players, and the multiplayer page lists the rooms that are waiting.

A more natural world
--------------------

* Mountains are broad massifs with wooded foothills, ridges, bare upper rock
  and a snow cap, instead of pale spikes. Meadows vary in colour.
* Buildings stand on worn earth, tilled soil, gravel or cobbles that follow the
  footprint and fade into the grass; the tan rectangles are gone.
* The bazaar has striped awnings, heaped produce, rugs, lantern lines, pennants
  and a cook fire, all moving in the breeze.
* The pirate island is a new fortress model. New models for the granary, coal
  mine, plaza, machine works, freight station, observatory and fire station.
* Three harbour stages with supplied docks and piers.

Easier starts and smoother play
-------------------------------

* A harbour master offers one step of advice at a time. Each tip can be
  dismissed, the advisor can be minimised, and all guides can be switched off or
  brought back in Settings.
* Herd animals are skipped when off screen and draw in far fewer steps. In the
  developed-town test scene, draw calls fell from 3,328 to about 560. This is a
  count from a software-rendered test browser, not a frame-rate benchmark.

macOS
-----

* First macOS build: a universal disk image for Apple Silicon and Intel. It is
  not signed with an Apple Developer ID or notarized, so the first launch needs
  Control-click, then Open. macOS updates are manual downloads.

Windows x64 Setup, Linux x86-64 AppImage and the macOS disk image are built and
tested on their native GitHub Actions runners and published together with
SHA-256 sums and repository workflow attestations.

The catalog remains ``petunya-0.9.0``, rules version 7; 0.4.6 campaigns load
unchanged. Computer-controlled nations do not yet use the new treasury policies
or answer treaty offers. Model and artwork provenance is in
``THIRD-PARTY-NOTICES.rst``, ``IMPORTED-MESHY.rst`` and ``CONTINUATION-POLISH.rst``.
