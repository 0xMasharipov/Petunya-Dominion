.. SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
.. SPDX-FileCopyrightText: 2026 0xMasharipov and the respective contributors

Petunya Dominion
================

An experimental island strategy game by **Zinurbek Masharipov**, known online as
**0xMasharipov**. The idea was simple: make a game we could play together, get it
into players' hands, and improve it with the people who actually play it.

This is an independent game development and portfolio project in active
development. The first release is a starting point for shared campaigns,
feedback and iteration. It is not presented as a finished commercial product.

`Play and download <https://petunya.online>`_ |
`Latest releases <https://github.com/0xMasharipov/Petunya-Dominion/releases/latest>`_ |
`Developer portfolio <https://masharipov.com>`_

Architecture
------------

.. image:: docs/images/architecture.svg
   :alt: Electron serves the React and Three.js client; commands go to an authoritative TypeScript API and Redis. Local development uses Fastify, WebSockets and file or PostgreSQL storage. Shared content and protocol definitions connect the layers.
   :target: docs/architecture.dot

The desktop application bundles the interface, models, textures and audio. Its
loopback server serves those local files and forwards campaign requests to the
shared online API. Campaign authority stays on the server, including solo games
against bots. Clients submit commands and receive the view their seat is
allowed to see.

Both backends use the same simulation and command rules. Production runs the
HTTP handler on Vercel and retains campaign state in Redis with versioned,
compare-and-swap updates. Local development uses a Fastify/WebSocket server,
with files or PostgreSQL for persistence. Content definitions and protocol
validation are shared across the client and server.

.. list-table::
   :header-rows: 1
   :widths: 34 66

   * - Area
     - Source
   * - Desktop shell, local assets and updates
     - ``apps/desktop``
   * - React interface and Three.js world
     - ``apps/web/src/campaign``
   * - Hosted and local campaign services
     - ``api`` and ``apps/server``
   * - Authoritative game rules
     - ``packages/simulation``
   * - Buildings, goods, maps and discoveries
     - ``packages/content``
   * - Commands, schemas and network messages
     - ``packages/protocol``

Why TypeScript for the first release?
-------------------------------------

The priority was to build a playable experiment quickly enough to learn from
real campaigns. TypeScript let us share content, command types and simulation
code, reuse browser tooling, and change systems without maintaining separate
client and server implementations in different languages. React made it quick
to build and revise the game's many panels; Three.js provided an existing WebGL
renderer and model-loading ecosystem.

Types help catch mistakes during development; they do not make network input
trustworthy. Commands still pass runtime validation, ownership checks and
authoritative simulation rules before state is committed.

This is a choice about iteration speed for an early release. It is not a claim
that TypeScript is the final answer to every engine or performance problem.
Rendering, asset preparation and simulation have separate boundaries so that
measured bottlenecks can be improved as the project grows.

Why Electron?
-------------

Electron let the same React/Three.js client ship as a Windows installer, Linux
AppImage and universal macOS application. It supplies a desktop window,
platform integration and an update path while the project keeps one renderer
and interface. Bundling game assets also avoids downloading the whole model
library each time a campaign opens.

That convenience has a cost: the download and memory footprint include a
browser runtime. For the first release, a shared desktop client and faster
iteration were useful tradeoffs. The online service is still required;
Electron's local asset server is not a separate campaign authority.

Built to improve with players
------------------------------

The intended loop is straightforward: play together, notice what is enjoyable
or confusing, report concrete examples, make a change, test it and release an
update. Campaign balance, city life, controls, visuals and performance all
benefit from that feedback. Reports are most useful with the game version,
platform, campaign context and a screenshot or reproduction steps.

The game currently includes island cities, physical production and trade,
fleets and armies, festivals, pirate encounters and shared multiplayer
campaigns. New campaigns use wider charts with mountain plateaus; existing
campaigns retain their classic maps. Current behavior and changes are recorded
in the `release notes <https://github.com/0xMasharipov/Petunya-Dominion/releases>`_.

Play
----

Use the `website <https://petunya.online>`_ or
`latest release <https://github.com/0xMasharipov/Petunya-Dominion/releases/latest>`_
for the current Windows x64 Setup, Linux x86-64 AppImage and universal macOS DMG.
The asset names end in ``Windows-x64-Setup.exe``, ``Linux-x86_64.AppImage`` and
``macOS-universal.dmg``. No Node.js or asset-generation account is needed to play.
An internet connection is required for campaigns.

macOS builds require macOS 13 or later and currently use ad-hoc signing without
Apple notarization. The `desktop guide <docs/DESKTOP.rst>`_ explains installation,
updates and packaging. The website's hardware guidance distinguishes supported
platforms from provisional performance targets.

Develop locally
----------------

Use Node.js 24, then run::

   npm ci
   npm run dev

Open http://localhost:5173. The development client forwards requests to the
local campaign server. To build and check the project::

   npm run typecheck
   npm run content:check
   npm test
   npm run build
   npm run website:build
   npm run test:website

Keep local credentials and raw authoring files outside commits. See the
`desktop guide <docs/DESKTOP.rst>`_, `living-world notes <docs/LIVING-WORLD.rst>`_
and `wide-world notes <docs/WIDE-WORLD.rst>`_ for implementation details.

Project rights and credits
---------------------------

Original project material is governed by the proprietary `LICENSE <LICENSE>`_.
The `Intellectual Property and AI Usage Policy <INTELLECTUAL-PROPERTY.rst>`_,
`NOTICE <NOTICE>`_ and `third-party notices <THIRD-PARTY-NOTICES.rst>`_ describe
those boundaries. Third-party components retain their own licenses and credits.
Generated artwork keeps provider and source records without claiming that a
generation result proves exclusive copyright or human authorship.

The project belongs to the work of Zinurbek Masharipov / 0xMasharipov and the
respective contributors within the rights they hold. More about the developer:
https://masharipov.com.
