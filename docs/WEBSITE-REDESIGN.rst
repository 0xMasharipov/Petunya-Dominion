Cinematic website redesign
===========================

.. SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
.. SPDX-FileCopyrightText: 2026 0xMasharipov

Design and audit
----------------

The owner requested a game storefront with new action artwork, a single theme,
Support development language, a developer biography and machine-readable project
context, followed by testing and a Git push.

The existing storefront had a centered wordmark over subdued harbor art,
Manrope and Cinzel type, navy/brass tokens, a light/dark preference, nine actual
gameplay images, eight military portraits, bilingual copy, GitHub release
lookup and a coffee support callout. Screenshots, the military selector,
release fallback, platform medallions, original wordmark and support destination
were retained. The theme control and coffee copy were retired. Existing
``#main``, ``#world``, ``#download`` and ``#support`` anchors remain available.
Desktop and mobile before captures are in ignored artifacts/website-before.

The redesign uses native CSS and the existing React/Phosphor stack. The design
settings are DESIGN_VARIANCE 8, MOTION_INTENSITY 5 and VISUAL_DENSITY 4: an
asymmetric illustrated hero, a large actual-gameplay gallery, offset town-life
images, a full-width naval scene, the selectable unit roster, platform rows and
an attributed developer chapter. Cinzel continues the established historical
game identity. Petrol-green surfaces and a single brass accent form one theme;
there are no light/dark variants. Motion is limited to entrances, feedback and
selection changes, with a reduced-motion fallback.

Identity and artwork
---------------------

The developer is Zinurbek Masharipov, known as 0xMasharipov. This is an independent
game development and portfolio project in active development. The developer's
portfolio is https://masharipov.com. The site avoids presenting the project as a
completed commercial product. The same factual identity appears in structured
VideoGame/Person metadata, public /llms.txt, and repository agent guidance.

Three new OpenAI built-in image-generation illustrations are published as six
responsive WebP files in assets/website/cinematic-v2. Public provider records,
source/runtime hashes and dimensions are in that directory's manifest.json.
Private generation briefs and masters remain in ignored .local-authoring files.
Promotional illustrations are distinguished from actual gameplay captures in
the gallery and footer. Existing provenance and third-party credits remain.

Support development links to the owner's existing Buy Me a Coffee destination;
the visible call to action and illustration no longer use the coffee motif.
There are no invented supporter totals, testimonials, awards or developer photos.

Verification
-------------

Website checks cover platform downloads and missing-release fallbacks, screenshot
and unit selection by keyboard, English/Turkish text, single-theme behavior with
old stored preferences and system color changes, support and portfolio links,
agent metadata, narrow layouts, generated asset hashes and the absence of game
model requests. Review captures are saved under ignored artifacts/website.
