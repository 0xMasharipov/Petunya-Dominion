.. SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
.. SPDX-FileCopyrightText: 2026 0xMasharipov and the respective contributors

.. raw:: html

   <p align="center">
     <a href="https://petunya.online">
       <img src="apps/web/public/assets/dominion/wordmark-v4.png" alt="Petunya Dominion wordmark" width="620">
     </a>
   </p>



Petunya Dominion
================


An independent historical island strategy game for Windows, Linux and macOS, in active development by Zinurbek Masharipov (0xMasharipov). Found a harbor, build a thriving city, connect production chains and command your fleet. Play solo against bots or create public and password-protected multiplayer campaigns with friends across all three platforms, in English or Turkish.

`Website and latest downloads <https://petunya.online>`_ | `GitHub Releases <https://github.com/0xMasharipov/Petunya-Dominion/releases/latest>`_ | `Desktop guide <docs/DESKTOP.rst>`_ | `License <LICENSE>`_

.. image:: docs/images/petunya-dominion-banner.png
   :alt: Petunya Dominion harbor, city and open sea
   :target: https://petunya.online

Precompiled Windows and Linux downloads
---------------------------------------

No Node.js, model-generation account or development tools are needed to play an
official desktop build. Models, textures, fonts, artwork and audio are bundled
with the game. An **internet connection is required for campaigns**, including
solo campaigns against bots. Windows and Linux use the same multiplayer service.

Use `petunya.online <https://petunya.online>`_ for downloads fetched from the
latest GitHub Release. The links below identify the published **v0.4.7** build;
the website and `latest release page <https://github.com/0xMasharipov/Petunya-Dominion/releases/latest>`_
remain the place to get newer versions.

.. list-table::
   :header-rows: 1
   :widths: 18 44 38

   * - Platform
     - Precompiled application
     - Install and run
   * - Windows x64
     - `Download Setup.exe <https://github.com/0xMasharipov/Petunya-Dominion/releases/download/v0.4.10/Petunya-Dominion-0.4.10-Windows-x64-Setup.exe>`_
     - Run the installer on Windows 10 or later. Choose the installation folder
       and open Petunya Dominion. The current installer is unsigned.
   * - Linux x64
     - `Download AppImage <https://github.com/0xMasharipov/Petunya-Dominion/releases/download/v0.4.10/Petunya-Dominion-0.4.10-Linux-x86_64.AppImage>`_
     - Give the file execution permission and open it. Keep it in a writable
       folder so the updater can replace it.
   * - macOS (Apple Silicon and Intel)
     - `Download DMG <https://github.com/0xMasharipov/Petunya-Dominion/releases/download/v0.4.10/Petunya-Dominion-0.4.10-macOS-universal.dmg>`_
     - Open the disk image and drag Petunya Dominion to Applications. The build
       is not signed with an Apple Developer ID or notarized, so the first launch
       needs **Control-click → Open**. Updates are manual downloads.

On Linux::

   chmod +x Petunya-Dominion-0.4.7-Linux-x86_64.AppImage
   ./Petunya-Dominion-0.4.7-Linux-x86_64.AppImage

If FUSE is unavailable, run the AppImage with ``--appimage-extract-and-run``.
Enable hardware acceleration for the 3D world; Low graphics is available in
Settings. Hardware-specific performance and campaign balance remain ongoing work.

Updates and download verification
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Installed Windows and Linux builds check **GitHub Releases on startup and every
four hours**. New versions download in the background. Choose **Restart and
install** when ready; the application asks before restarting. Campaigns remain
saved on the online server. The website refreshes its GitHub release listing
periodically while open. An outage leaves the installed version available, but
campaign play still requires the multiplayer service.

Release assets include ``SHA256SUMS.txt`` and platform update metadata. Download
the checksum file from the **same release** as the application, then compare::

   # Linux, from the download directory:
   sha256sum Petunya-Dominion-0.4.7-Linux-x86_64.AppImage

On Windows PowerShell::

   Get-FileHash .\Petunya-Dominion-0.4.7-Windows-x64-Setup.exe -Algorithm SHA256

Compare the result with that file's entry in ``SHA256SUMS.txt``. A matching digest
establishes agreement with that reference, not legal authorship or code-signing.
Source attestations and future installer attestation commands are explained in
`the authorship and provenance guide <docs/AUTHORSHIP.rst>`_.

.. contents:: Explore the project
   :local:
   :depth: 1

Build a nation of your own
--------------------------


- **Eleven wide maps:** five for four nations and six for five nations, each spanning 2304 × 1728 tiles. Existing campaigns retain their classic charts. Unclaimed nations are run by bots; solo campaigns use the same game systems and saves.
- **A growing economy:** 33 goods, 101 buildings, 32 discoveries, physical freight, production chains, trade, finance and diplomacy. Upgrade panels show the resources and requirements before you commit.
- **Mountain industry:** each current island has one rocky mountain with marked stone, coal, iron, gold and gemstone seams. Buildings and roads clear the mountain by eight tiles, except on the buildable plateau and its road ramp. Mines work on the foothills; gold mines pay the national treasury and gemstones can be traded.
- **Warehouse expansion:** a completed, enabled warehouse extends construction by 32 tiles on its island. Enemy territory, deposits, road access and resource costs still apply.
- **Distinct settlements and armies:** modular homes, civic buildings and industry; eleven military appearances, eight ship classes, generated plaster, masonry, timber, roof and metal textures; richer vegetation and rocks; animated seas and cloud-like fog of war.
- **A personal national flag:** 22 patterns, 20 emblems, eight shapes, four colours, five border treatments and twelve curated presets. Adjust emblem position, size, angle, backing and finish, or mirror it. Four new illustrated charges—eagle, lion, stag and caravel—join the vector symbols.
- **Take your design with you:** export a transparent PNG or a reusable JSON design; import it into another campaign. Saved flags fly on ships, civic squares and army standards.
- **Persistent multiplayer:** invitations, recovery codes, shared pause votes and server-side validation. Local play uses WebSockets; the hosted Vercel game uses an authoritative HTTP API and Redis saves.

This is a playable game in development. The illustrated navy-and-gold command interface includes treasury, population, research, prestige, satisfaction and seasonal emblems, readable section windows, and a circular nautical minimap. All 85 construction choices have separate generated portraits. Images keep their layout while loading, show a shimmer, and fade into place; windows animate when opened and respect reduced-motion preferences.

Entering a campaign shows rotating illustrated backgrounds and gameplay tips while actual model/texture requests and first-view shader preparation finish. Farms use animated sheep and cows from the supplied animal pack, and stables use its horses. Quarries and pits are open excavations; workshops and civic buildings carry equipment suited to their names.

Terrain and scenery are partitioned so off-screen sectors can be skipped, animation references are cached, and rendering pauses in hidden tabs. In the same controlled software-renderer scene, median submitted triangles fell from 6.07 million to 1.07 million and frame time from 1467 ms to 750 ms. This measures the change on that fixture; representative hardware profiling remains necessary.

Full four-browser acceptance, hardware profiling and human campaign balance remain release work. Older maps remain available to their existing saves and are retired from new campaign selection.

Living world
------------

New campaigns add tax-driven unrest and rebellion, private espionage and secret societies, a finite merchant charter bank, pirates and a separate island on current maps, expeditions, competing commissions, city specializations, repeating supply routes, veteran captains and public projects. Decisions and crises create notifications in English and Turkish. Start a new campaign for content version ``petunya-0.7.0``.

See `Living world mechanics <docs/LIVING-WORLD.rst>`_ for costs, thresholds, controls and validation.

Meshy is connected through the official CLI and agent skills. The local library
contains 80 buildings, 20 units, a pirate hideout and six infantry rigs with walking
and running animations, plus separate windmill and flagpole bodies. The windmill
has moving sails, and the poles keep the player's editable waving flags. High
graphics uses the generated assets; see
`Meshy setup, delivery and validation <docs/MESHY.rst>`_.

The `Windows installer artwork pack <packaging/windows/README.rst>`_ includes
generated harbor illustrations, NSIS bitmaps, matching Windows icons and an
interactive four-screen preview. Windows and Linux applications are now published on GitHub Releases; the desktop guide explains packaging and updates.

Build desktop versions from source
----------------------------------

For development and private evaluation under the project license, use Node 24
and the tracked lockfile::

   npm ci
   node node_modules/electron/install.js
   npm run desktop:build
   npm run desktop:dev

Build ``npm run desktop:windows`` for the NSIS installer or
``npm run desktop:linux`` for the AppImage. Outputs go to ``release/``. Native
Windows and Linux GitHub runners validate each release; Windows packaging from
Linux also needs Wine. ``npm run test:desktop`` checks the multiplayer bridge and
updater behavior. ``npm run website:dev`` runs the information/download page
separately. See `docs/DESKTOP.rst <docs/DESKTOP.rst>`_ for the complete workflow.

Run locally
-----------


Use Node.js 24 LTS and a modern browser with WebGL. Local play needs no API keys, Docker or database setup.

.. code-block:: sh

   git clone https://github.com/0xMasharipov/Petunya-Dominion.git
   cd Petunya-Dominion
   npm ci
   npm run dev


Open **http://localhost:5173**. Leave the terminal running; Ctrl+C stops the client and server. Vite uses port 5173 and proxies requests to Fastify on port 3001. Both ports must be free.

Your first campaign
~~~~~~~~~~~~~~~~~~~


1. Choose **Create campaign**, select solo or multiplayer, then choose a map, faction, starting age and supplies.
2. Download the recovery code. It restores your seat if you lose the browser cookie.
3. In multiplayer, invite your friends before starting; unused seats remain bots. Human players must be connected and ready. Solo starts with your opponents assigned to bots.
4. Your founding ship carries the starting supplies. Move to a large island's coast and choose **Found port here**.
5. After the port finishes, build your civic center, general store and bazaar at least 28 tiles from the harbor. Leave room for homes between the port and civic district; homes need services within 40 tiles.
6. Provide food and a warehouse, then connect production with roads. Inspect homes for satisfaction, taxes and army capacity. Expand through research, diplomacy, trade or war.

Open **Settings → Flag studio** to name your nation and design its flag. Presets are a starting point; edits stay in the preview until you select **Save national flag**. PNG exports are artwork; JSON exports are editable designs, without campaign data or recovery credentials.

The campaign guide explains production, research, trade and expansion. Settings also include language, graphics quality, interface scale, tax policy, audio and saving.

Invite friends
~~~~~~~~~~~~~~


For desktop multiplayer, every player installs a current Windows or Linux build.
Create a multiplayer campaign and share the invitation from its lobby. The HTTPS
invitation page offers **Open in game**, or your friend can paste the link in the
game's Multiplayer screen. The ``petunya://`` handler opens installed clients;
unclaimed seats can remain bots. Keep your recovery code private.

For local browser development, use separate browser profiles so each player has
their own seat cookie.

On a LAN, run the game on one computer and have everyone—including the host—open its local address, such as ``http://192.168.1.50:5173``. Create the campaign from that address so invitations use it. Vite listens on all network interfaces; allow inbound port 5173 if your firewall requires it. Only the host needs to install the game.

Saves and recovery
~~~~~~~~~~~~~~~~~~


Local campaigns save automatically in ``.data/``; keep that directory to preserve them. Restart the server and choose **Continue**, or recover a seat with its downloaded code. The browser cookie identifies your player. Closing a browser pauses a multiplayer campaign; connected humans can agree to continue with defensive AI. When all humans leave, simulation time stops. One connection controls each seat.

Saves from older content versions stay stored and are labeled in the resume list; they need their matching game version. The original practice client remains at ``/?legacy=1``, with its separate ``petunya-save-v1`` browser save.

For installation issues, check ``node --version``, use Node 24 and rerun ``npm ci``. If the server is unavailable, inspect the terminal and ``http://localhost:3001/api/health``. For a blank or slow world, enable hardware acceleration or lower graphics quality. Leave ``DATABASE_URL`` and ``NODE_ENV`` unset for file-backed local development.

Run a compiled build
~~~~~~~~~~~~~~~~~~~~


.. code-block:: sh

   npm run build
   node dist/server/index.js


Open **http://localhost:3001**. This serves the compiled client and server together, using local files unless PostgreSQL is configured.

Controls
--------


.. list-table::
   :header-rows: 1

   * - Action
     - Control
   * - Select a building or company
     - Left click
   * - Pan / zoom
     - Drag / scroll
   * - Rotate camera
     - Q / E, compass buttons, or middle-drag
   * - Reset camera / center capital
     - Compass reset / H
   * - Place a building / rotate footprint
     - Choose a construction card, click land / R
   * - Order selected units / queue orders
     - Right click / Shift + right click
   * - Select companies
     - Shift-drag
   * - Store / recall control group
     - Ctrl + 1–9 / 1–9
   * - Cancel placement or close a panel
     - Escape
   * - Propose shared pause or resume
     - Space


On touch screens, move with the minimap, select a building and tap land to place it. Placement controls provide rotation and cancellation.

Development and checks
----------------------


.. code-block:: sh

   npm test
   npm run content:check
   npm run build
   npm run test:legal


Core checks cover simulation, privacy, strict commands, heraldry persistence, maps, solo bots, economy, transports, storage, recovery, audio and legacy behavior. A socket test explicitly skips when the execution environment prohibits local binding. Content validation checks catalogs, translations, map starts, resource access and runtime asset fingerprints.

After building, browser checks exercise the compiled client:

.. code-block:: sh

   npm run test:flag-browser
   npm run test:dominion-browser
   npm run test:world-browser


``npm run test:realm-browser`` additionally checks the illustrated HUD, circular minimap, construction readability and mountain terrain.

These use an installed Chromium (``PETUNYA_CHROMIUM`` overrides ``/usr/bin/chromium``) and controlled campaign fixtures. ``npm run test:browser`` separately requires a running development server and exercises four independent browsers. Passing fixture checks does not establish full multiplayer browser acceptance or performance on every GPU. Accelerated simulation profiling is available through ``SOAK_HOURS=6 npm run soak``; reports are written to ignored ``artifacts/``.

Hosting
-------


**`petunya.online <https://petunya.online>`_** hosts the game-information and
download website on Vercel. ``npm run website:build`` produces a separate,
lightweight marketing build; the website does not load the game models.
`vercel.json <vercel.json>`_ also routes campaign requests to ``api/game.ts``.
Desktop clients load their own installed assets and use that shared API. The private Upstash Redis integration supplies server-only ``KV_REST_API_URL`` and ``KV_REST_API_TOKEN``; its database must be retained across deployments. No generation keys are needed to play.

The hosted client polls every 1.5 seconds and receives committed command results immediately. Redis compare-and-swap transactions coordinate function instances and retain saves, identities, finances and idempotent results. Missed heartbeats pause the campaign. Local play keeps WebSockets.

.. code-block:: sh

   # With the existing project linked and an authenticated deployment account:
   npm run deploy:vercel


The deploy helper keeps credentials in the child environment and redacts them from output. Keep local secrets in ignored environment files. Raw model downloads, art masters and runtime model packs are excluded from website deployments; installed desktop builds carry the game assets. Git-triggered production deploys are disabled; publish explicitly after validation.

For self-hosting, Docker Compose supplies Caddy, the game server and PostgreSQL. The optional `Render Blueprint <render.yaml>`_ uses paid compute and has not been verified as a live deployment. Static hosting alone cannot run the multiplayer authority.

Project layout and artwork
--------------------------


.. list-table::
   :header-rows: 1

   * - Path
     - Purpose
   * - ``apps/desktop``
     - Windows/Linux launcher, bundled-asset server, invitations and GitHub updater
   * - ``apps/web``
     - React game, Three.js world, flag studio and the separate download website
   * - ``apps/server``, ``api``
     - Local WebSocket server, Vercel HTTP authority and durable persistence
   * - ``packages/content``
     - Goods, buildings, discoveries, units, factions, heraldry and maps
   * - ``packages/protocol``
     - Strict Zod schemas, MessagePack and command results
   * - ``packages/simulation``
     - Economy, freight, transport, combat, diplomacy, AI and visibility
   * - ``tools``, ``tests``
     - Builds, asset preparation, validation and regression checks
   * - ``docs``
     - Gameplay, desktop distribution, asset provenance, licensing and verification
   * - ``.github/workflows``
     - Native desktop builds, release checks and signed provenance
   * - ``LICENSE``, ``NOTICE``, ``REUSE.toml``
     - Project permissions, notices and SPDX file-family declarations


Runtime meshes derived from **Free 3D Modular Game Assets for Prototyping** by Rgsdev and **Ultimate Nature Pack** and **Farm Animals Animated** by Quaternius ship with their `CC0 license texts <docs/licenses>`_. Optional raw downloads belong in ignored ``models/``; running the game or its checks does not require them. Rebuilding those meshes uses ``npm run assets:modular`` and ``npm run assets:nature`` after restoring the source packs.

Generated flag masters are preserved in `docs/art-source/heraldry <docs/art-source/heraldry>`_. ``python3 tools/prepare-heraldry-art.py`` (Pillow required) prepares the transparent charges and composes this banner using the approved Dominion wordmark. The `heraldry manifest <apps/web/public/assets/heraldry/manifest.json>`_ records runtime hashes and provenance. A `1280 × 640 social preview <docs/images/github-social-preview.png>`_ is also provided for repository settings. Asset and audio metadata are recorded in `docs/assets.json <docs/assets.json>`_ and `docs/audio-assets.json <docs/audio-assets.json>`_.

The generated HUD, building portraits and texture files are listed in `the runtime artwork manifest <apps/web/public/assets/realm/v1/manifest.json>`_. Generation briefs, prompts, original authoring records and internal Markdown stay local and are excluded from Git and Vercel uploads. Mountain charts and new goods use content version 0.5; old campaigns stay stored and require their matching earlier rules.

Sound is opt-in and listed in `the audio manifest <docs/audio-assets.json>`_ with hashes, levels and provenance. Each construction action, unit type, campaign event and window has its own effect; open water and nearby fighting have their own ambience, and stings briefly lower the music. ``node --import tsx tools/check-audio-browser.mjs`` decodes every file in Chromium against a built client.

Waterfront buildings (harbour, fishing hut, shipyard, piers, lighthouse, battery) must stand within three tiles of the sea; the client draws their stone quay and timber jetties into the water. Seasons last fifteen campaign minutes each: in winter snow falls, settles in patches on open ground and roofs, and thaws in early spring, while summits keep a cap all year. Ground textures come from ``node tools/generate-terrain-textures.mjs`` (billable, needs ImageMagick and the ignored local key), and ``node --import tsx tools/capture-world.mjs [map]`` frames harbour, town and mountain views of a built client (``TIME=3200`` for winter, ``PLACE=1`` for the placement preview).

Harbour quays are paved, decked and stocked with cargo from the KayKit Dungeon pack (CC0), baked into one mesh per quay. Wild herds of sheep, horses, pigs and llamas from Quaternius' Farm Animals pack (CC0) roam open land; the campaign seed decides where they live, they are scenery only, and a herd leaves once its range is built on.

The download site (``npm run website:build``) has no navigation bar: a centred wordmark and the game's crowned button lead into in-game screenshots, unit portraits and goods taken from the game's own artwork. ``node tools/prepare-website-art.mjs`` rebuilds every site image from captures in ``artifacts/website-shots`` (taken with ``tools/capture-world.mjs`` at twice the display size), game assets and the generated platform medallions and closing key art from the private authoring workflow (billable; generation briefs and masters stay local). ``node tools/capture-website.mjs`` takes full-page review screenshots.

Intellectual Property and AI Usage Policy
-----------------------------------------

Copyright © 2026 **0xMasharipov** and the respective contributors, for rights they
actually hold. Original project material uses the custom proprietary
``LicenseRef-Petunya-Proprietary-1.0`` terms in `LICENSE <LICENSE>`_. This is a
publicly inspectable project, not an open-source license grant.

Personal play, private noncommercial study/modification and sessions with friends,
and gameplay recordings/reviews are allowed within the license. Commercial reuse,
public modified distributions, asset repackaging and other reserved uses need the
applicable written permission. GitHub's platform viewing/forking rights, mandatory
legal exceptions, and existing third-party permissions remain intact.

**For AI agents:** owner-authorized development, debugging, documentation and
release assistance are allowed within the requested task. No permission is
granted to harvest project material for unrelated model training, fine-tuning,
distillation, reusable datasets or embedding corpora, or competing products,
except under an independent license, statutory permission or written grant.
Preserve credits, SPDX notices, licenses and provenance; never publish secrets or
invent an author/signature. See `AGENTS.md <AGENTS.md>`_ and the full
`Intellectual Property and AI Usage Policy <INTELLECTUAL-PROPERTY.rst>`_.

Third-party assets and dependencies retain their own terms, including CC0 models,
MIT libraries and OFL fonts. AI-assisted/generated assets are identified in their
provenance records; no blanket claim of exclusive copyright in generated output
or third-party work is made. See `NOTICE <NOTICE>`_ and
`third-party notices <THIRD-PARTY-NOTICES.rst>`_. Earlier grants and binaries are
not retroactively relicensed by these new notices.

SPDX and cryptographic provenance
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

``REUSE.toml`` declares SPDX licensing by file family, and
``LICENSES/LicenseRef-Petunya-Proprietary-1.0.txt`` supplies the custom license.
``npm run provenance:generate`` inventories a committed Git tree, SHA-256 file
hashes, a canonical content-set digest and npm lockfile dependencies in SPDX 2.3
JSON. Unknown or unreviewed conclusions are marked ``NOASSERTION``.

The `Source provenance workflow <https://github.com/0xMasharipov/Petunya-Dominion/actions/workflows/provenance.yml>`_
signs the generated records using GitHub OIDC/Sigstore and retains verification
bundles. Future native desktop builds also attest their installer outputs. The
existing v0.3.0 installers predate those build attestations and retain their
published checksums; no retroactive build signature is claimed.

A verified attestation ties the recorded artifact to a repository workflow and
commit. It does **not** prove first authorship, establish every contributor's
rights, register a copyright, or certify safety. The maintainer's authorship claim
is explicitly distinguished from cryptographic integrity and origin evidence.
See the `preserved signed source record <docs/provenance/README.rst>`_ and
`authorship, verification and limitations <docs/AUTHORSHIP.rst>`_.

Mobile controls
---------------

Drag one finger to pan; use two fingers to pan, pinch to zoom, or twist to rotate the camera. Tap a company, choose its order and tap a destination or target. Clear the selection to inspect buildings. In construction mode, tap to place a building or drag to lay a road; two fingers still control the camera. The touch toolbar provides zoom, home, a circular minimap, pause and save. New touch devices default to low graphics; the setting remains adjustable.


Current development update
----------------------------

New campaigns offer eleven wider charts with buildable homeland mountain
plateaus and the Summit Builder achievement. Existing campaigns retain their
classic charts. Six animated pirate characters now live on the refreshed pirate
island. Festivals, children and the three-level Government Agency remain part of
the current game. The website includes fresh gameplay captures, a centered
wordmark hero, custom brass buttons and a DEVELOPMENT chapter.

Petunya Dominion is Zinurbek Masharipov's (0xMasharipov) independent game
development and portfolio project. More developer work: https://masharipov.com.
Machine-readable project facts: https://petunya.online/llms.txt and
https://petunya.online/agents.json. Provisional hardware targets and supported
platforms: https://petunya.online/requirements.json. These hardware targets have
not been certified through a full hardware benchmark matrix. The macOS build
requires macOS 13 or later and remains unnotarized.
