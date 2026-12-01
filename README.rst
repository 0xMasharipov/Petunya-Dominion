.. image:: docs/images/petunya-dominion-banner.png
   :alt: Petunya Dominion — build your nation, command the seas
   :target: https://petunya-wars.vercel.app


Petunya Dominion
================


An island strategy game about founding ports, building cities, moving goods and commanding fleets. Play solo against bots or share an authoritative campaign with friends, in English or Turkish.

`Play online → <https://petunya-wars.vercel.app>`_ · `Asset licenses <docs/licenses>`_

Build a nation of your own
--------------------------


- **Seven large maps:** three for four nations and four for five nations, each spanning 1536 × 1152 tiles. Unclaimed nations are run by bots; solo campaigns use the same game systems and saves.
- **A growing economy:** 33 goods, 85 buildings, 32 discoveries, physical freight, production chains, trade, finance and diplomacy. Upgrade panels show the resources and requirements before you commit.
- **Mountain industry:** each current island has one rocky mountain with marked stone, coal, iron, gold and gemstone seams. Buildings and roads must clear the mountain by eight tiles. Mines work on the foothills; gold mines pay the national treasury and gemstones can be traded.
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
interactive four-screen preview. The desktop installer itself is not built yet.

Run locally
-----------


Use Node.js 24 LTS and a modern browser with WebGL. Local play needs no API keys, Docker or database setup.

.. code-block:: sh

   git clone https://github.com/0xMasharipov/Petunya_Wars.git
   cd Petunya_Wars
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


Online, share invitations from your campaign lobby. On one computer, use separate browser profiles so each player has their own seat cookie.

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


**`Production game <https://petunya-wars.vercel.app>`_** is hosted on Vercel. `vercel.json <vercel.json>`_ builds the browser workspace and routes campaign requests to ``api/game.ts``. The private Upstash Redis integration supplies server-only ``KV_REST_API_URL`` and ``KV_REST_API_TOKEN``; its database must be retained across deployments. No generation keys are needed to play.

The hosted client polls every 1.5 seconds and receives committed command results immediately. Redis compare-and-swap transactions coordinate function instances and retain saves, identities, finances and idempotent results. Missed heartbeats pause the campaign. Local play keeps WebSockets.

.. code-block:: sh

   # With the existing project linked and an authenticated deployment account:
   npm run deploy:vercel


The deploy helper keeps credentials in the child environment and redacts them from output. Keep local secrets in ignored environment files. Raw model downloads and art masters are excluded from Vercel uploads; the compiled runtime assets are included. Git-triggered production deploys are disabled; publish explicitly after validation.

For self-hosting, Docker Compose supplies Caddy, the game server and PostgreSQL. The optional `Render Blueprint <render.yaml>`_ uses paid compute and has not been verified as a live deployment. Static hosting alone cannot run the multiplayer authority.

Project layout and artwork
--------------------------


.. list-table::
   :header-rows: 1

   * - Path
     - Purpose
   * - ``apps/web``
     - React client, Three.js world, flag studio and preserved practice client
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
     - Runtime asset metadata, source artwork, licenses and verification


Runtime meshes derived from **Free 3D Modular Game Assets for Prototyping** by Rgsdev and **Ultimate Nature Pack** and **Farm Animals Animated** by Quaternius ship with their `CC0 license texts <docs/licenses>`_. Optional raw downloads belong in ignored ``models/``; running the game or its checks does not require them. Rebuilding those meshes uses ``npm run assets:modular`` and ``npm run assets:nature`` after restoring the source packs.

Generated flag masters are preserved in `docs/art-source/heraldry <docs/art-source/heraldry>`_. ``python3 tools/prepare-heraldry-art.py`` (Pillow required) prepares the transparent charges and composes this banner using the approved Dominion wordmark. The `heraldry manifest <apps/web/public/assets/heraldry/manifest.json>`_ records runtime hashes and provenance. A `1280 × 640 social preview <docs/images/github-social-preview.png>`_ is also provided for repository settings. Asset and audio metadata are recorded in `docs/assets.json <docs/assets.json>`_ and `docs/audio-assets.json <docs/audio-assets.json>`_.

The generated HUD, building portraits and texture files are listed in `the runtime artwork manifest <apps/web/public/assets/realm/v1/manifest.json>`_. Generation briefs, prompts, original authoring records and internal Markdown stay local and are excluded from Git and Vercel uploads. Mountain charts and new goods use content version 0.5; old campaigns stay stored and require their matching earlier rules.

Sound is opt-in and listed in `the audio manifest <docs/audio-assets.json>`_ with hashes, levels and provenance. Each construction action, unit type, campaign event and window has its own effect; open water and nearby fighting have their own ambience, and stings briefly lower the music. ``node --import tsx tools/check-audio-browser.mjs`` decodes every file in Chromium against a built client.

Waterfront buildings (harbour, fishing hut, shipyard, piers, lighthouse, battery) must stand within three tiles of the sea; the client draws their stone quay and timber jetties into the water. Seasons last fifteen campaign minutes each: in winter snow falls, settles in patches on open ground and roofs, and thaws in early spring, while summits keep a cap all year. Ground textures come from ``node tools/generate-terrain-textures.mjs`` (billable, needs ImageMagick and the ignored local key), and ``node --import tsx tools/capture-world.mjs [map]`` frames harbour, town and mountain views of a built client (``TIME=3200`` for winter, ``PLACE=1`` for the placement preview).

Copyright and asset credits
--------------------------

© 2026 0xMasharipov. Game development and original project assets are credited to 0xMasharipov. Third-party assets remain under their respective licenses, including Rgsdev, Kay Lousberg (KayKit), Quaternius, Phosphor Icons, and the Cinzel and Manrope font contributors. Provider notices and license texts remain in ``docs/licenses/`` and the runtime asset packs.

Mobile controls
---------------

Drag one finger to pan; use two fingers to pan, pinch to zoom, or twist to rotate the camera. Tap a company, choose its order and tap a destination or target. Clear the selection to inspect buildings. In construction mode, tap to place a building or drag to lay a road; two fingers still control the camera. The touch toolbar provides zoom, home, a circular minimap, pause and save. New touch devices default to low graphics; the setting remains adjustable.
