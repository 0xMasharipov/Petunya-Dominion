.. SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
.. SPDX-FileCopyrightText: 2026 0xMasharipov

A working harbor and a town with daily life
===========================================

Trading harbor upgrades now have three distinct stages: a timber landing, a
cargo warehouse and a brick port station, each with a small office and crane.
The outer jetty uses the supplied lanternlit wooden dock at level one and the
lanternlit harbor pier at levels two and three. The brick station and both
pier models came from the owner's ``harbor/`` folder; their source fingerprints
and prepared copies are recorded in the extras manifest.

At level two, the hall is the owner's supplied Dominion model
``open-front-timber-hall.glb`` (original provider filename
``Meshy_AI_Timberhall_20261122_texture.glb``). The crane is the supplied
``Meshy_AI_Medieval_Crane_Construction_20261119_texture.glb``. The office reuses
the prepared half-timbered townhouse. Source hashes and offline preparation are
recorded in ``/assets/dominion-extras/v1/manifest.json`` and the existing Dominion
manifest. Source rights and provider task ownership remain independently
unverified. No new AI generation or paid provider processing was used.

Existing Meshy community harbor candidates were researched, including
https://www.meshy.ai/posts/01a230e6-2c6b-701f-9cf5-24230acad1e7 and
https://www.meshy.ai/fr/posts/hafen-01a212ae-a763-7044-be6d-912e5c414e10 .
These were not downloaded or assigned ownership claims. The CLI's resource
index marks its Enterprise showcase endpoint as billed. After the owner approved
up to two searches, the first search returned HTTP 403: Enterprise access is
required. No second request was submitted. Its credit charge is not reported.
The public gallery returned a browser verification challenge. The owner then
supplied the three local harbor models; no community model download or new
generation was performed. The supplied components were selected for consistency with the
current timber buildings and for a readable working-port silhouette.

Harbor presentation
-------------------

* Each upgrade changes the building silhouette and its construction portrait;
  the timber landing grows into a cargo yard and then a brick station. Stages retain the
  existing timber-to-masonry quay treatment and gameplay footprint.
* The waterfront model faces open water for either placement orientation.
* Dock workers carry cosmetic crates along paths taken from the actual
  rendered jetty decks. Disabled, unfinished or ruined ports have no workforce.
* Small gulls circle above active ports. Workers and birds are instanced and
  bounded; cargo does not create or remove goods from inventory.
* The harbor has a matching construction portrait rendered from the same
  supplied components. The hall keeps a higher geometry budget because heavy
  decimation visibly damages its roof texture. Low settings retain the prepared
  hall geometry while reducing the other components and disabling shadows.

Daily errands and short-term choices
-----------------------------------

Residents walk from their homes to reachable markets, workplaces and social
buildings, wait at their destination, and return. Routes prefer roads, avoid
water and lake shores, and use the open central aisle of the bazaar. People
stand on the paved square, road surface or rendered terrain as appropriate.
These are cosmetic routes; they do not teleport simulation goods or reassign
workers.

Merchant commissions begin after 90 game seconds when an operating port exists,
then recur at four-minute intervals. Requests use goods actually produced in
the current economy, with smaller opening orders and a seven-minute deadline.
Contextual civic requests begin after three minutes and do not ask to house
families without vacancies or warn about exposed ships when none exist.

A compact town dispatch gives the ferryman, innkeeper, lookout and guild factor
short requests with the exact costs and consequences. Orders show local stock
progress and can be fulfilled directly through the existing authoritative
command. The dispatch can be collapsed and is hidden while other panels or
placement tools are active. English and Turkish text is provided.

Festivals
---------

A funded festival costs 120 gold and lasts three game minutes: unrest falls by
20, relief protects against unrest, service prestige rises by 20, and local
residence satisfaction rises by five while the festival is active.

Happy, well-fed settlements with at least 20 residents can also organize a
free two-minute celebration. Automatic celebrations require satisfaction of at
least 80 nationally, low local unrest and a civic or market venue. They begin no earlier than
five game minutes, provide relief and the same temporary satisfaction bonus,
and do not award gold or recurring prestige. The saved cooldown is fifteen game
minutes. Both funded and spontaneous celebrations announce a festival event.

Colored bunting appears around the market aisle or civic gathering place, and a
bounded crowd gathers and dances. A notice shows the remaining celebration time.
Pause freezes the activity; expiry removes the decorations and crowd. Optional
``festivalUntil`` and ``festivalNextAt`` fields preserve old saves and keep
cooldowns across reloads. Festival state is included only in its owner's unrest
view. No Anno assets or code are used.

Checks
------

``npm run test:town-life-browser`` exercises the real game client: the supplied
harbor, dock workers and gulls, resident errands, funding a festival, its visible
crowd and bunting, pause, expiry, commission delivery, mobile layout and Turkish.
The test writes its screenshots and verification report to
``artifacts/harbor-town-life``. Unit coverage is in
``tests/harbor-town-life.test.ts``. High/low model rendering uses
``tools/verify-world-proportions.mjs``; its results are recorded in the runtime
manifest and are not proof of legal authorship.

Verification on 2026-12-04: the production web build and content validation
passed. The main suite passed 220 tests with one sandbox-restricted socket test
skipped; that socket test passed separately outside the sandbox. All 28 high/low
model render checks passed. The final browser run passed with four dock workers,
three gulls, twelve festival participants and thirty decoration objects, with no
client errors or missing assets. It also verified funding, merchant delivery,
pause, expiry, mobile layout and Turkish text.
