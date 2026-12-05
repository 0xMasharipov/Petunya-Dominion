.. SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
.. SPDX-FileCopyrightText: 2026 0xMasharipov

Wide world, taller mountains and plateaus
=========================================

New campaigns are founded on wide charts. Each of the eleven classic charts has
a wide counterpart whose identifier ends in ``_wide``. A wide chart is the
classic chart drawn one and a half times larger on each side: the world is
2304 × 1728 tiles instead of 1536 × 1152, and every island, spawn and sea lane
is scaled with it.

Existing campaigns
------------------

The classic charts keep their identifiers, version, extent, coastlines and
mountains, so campaigns founded on them load and play exactly as before. They
are no longer offered when a campaign is created. ``mapWidth`` and
``mapHeight`` give the extent of a chart; ``MAP_WIDTH`` and ``MAP_HEIGHT`` are
the largest extent of any chart and bound protocol coordinates and the shared
navigation grid.

Mountains
---------

On a wide chart a mountain is at most 60 tiles in radius (34 on a classic
chart), and its summit rises in proportion. The eight-tile safety margin, the
mining aprons and the rule that nothing is built on the rocky mass are
unchanged.

Plateaus
--------

Every homeland mountain of a wide chart carries one plateau: a level shelf 26
tiles across, cut into the open flank of the massif, with a ramp 14 tiles wide
that leads down to the plain just outside the safety margin. Resource islands
have none.

* Any building may be placed when its whole footprint stands on the shelf. The
  usual territory and road rules still apply.
* Roads may also be laid on the ramp. Other buildings may not stand on it.
* Land companies and citizens may cross the shelf and the ramp; the rest of the
  mountain stays closed to them.
* Computer players do not build on plateaus.
* Trees and boulders are kept off the shelf and the ramp.

The ground is levelled in the client's terrain profile from the plateau
geometry in ``packages/content/src/mountains.ts``; the rules use the same
geometry, so the drawn shelf and the buildable shelf always agree.

Summit Builder
--------------

The first building a nation completes on a plateau earns the Summit Builder
achievement: 2,000 gold is paid to the treasury once, and the nation receives a
notification. Roads do not count. Earned achievements are stored on the nation
and listed, with a button that locates the nearest plateau, under Decisions &
discoveries.

Verification
------------

``tests/mountain-plateau.test.ts`` covers the extent of classic and wide
charts, the level shelf, the placement rules, walking up every ramp and the
single award. A wide chart with buildings and a road on a plateau was rendered
in the built client without page errors.

Open items
----------

* The plateau is not marked on the minimap.
* A plateau far from the first town needs a warehouse or outpost nearby before
  it lies inside buildable territory.
* Frame rate on the wide charts was not measured on low-end hardware.
