.. SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
.. SPDX-FileCopyrightText: 2026 0xMasharipov

Festival parade and town life
============================

Saved festivals now bring a three-piece walking band, animated celebrants, a
flower-and-lantern arch, benches, flower pots, lantern posts and bunting. Parade
routes reuse connected town errands or find open adjacent land; they avoid
building footprints and lakes. Walking clips animate the musicians' legs while
hand targets place their hands on the drum, fiddle and flute. Drumsticks and the
bow follow the same beat. Pausing freezes the actors, and expiry hides the party.

New adults and two children join the ordinary town crowd. Children have shorter
bodies and play errands; their appearance does not create simulation population
or change resident counts. The cosmetic route cap is 96. Festival crowds use the
same animated character system as ordinary residents.

Festival music and crowd ambience follow the player's saved festival state and
crossfade back to ordinary town sound when it ends. Nearby combat takes priority.
Music, ambience and effects respect the existing opt-in, mute, volume, pause and
background-tab controls. Children and parade footsteps are occasional cues with
long cooldowns. No external soundtrack, cloned voice or Anno assets were used.

Graphics and motion
-------------------

Low, medium and high presets keep the same world content, textures and lighting;
only polygon budgets change. Explicit resolution, shadow and texture-filtering
controls remain available separately. The former automatic low/medium graphics
settings migrate to the new presets, while customised controls are retained.
Trees, cover, wildlife, swans, farm animals and snowfall are no longer removed by
the preset. Simplification keeps material groups, UVs, skin indices and weights.
The first-generation ``assets/meshy/v1`` registry is no longer imported or chosen
by the runtime. Its historical files and provenance remain in the source tree.

Ship presentation uses a critically damped position follower and bounded,
shortest-path heading changes. Network positions remain authoritative; the
visual follower does not change navigation, speed or combat. Pausing freezes
travel. Large reconnect corrections reset the follower instead of producing a
long artificial voyage.

Asset records
-------------

Eight new Meshy assets are recorded in ``assets/festival/v1/manifest.json``:
two musician bodies, a boy and girl, drum, fiddle, flute and garland arch. Four
rigs include the provider's walking clips. The completed stages reported 140
credits in total. Original task responses, source models and previews remain in
``.local-authoring/festival``; only prepared GLBs and stable provenance fields
are published. Raw signed URLs and generation briefs are not published.

Four new audio assets use Higgsfield Sonilo Music and Mirelo Text to Audio.
Provider jobs, source fingerprints, mastering and measured levels are retained
in ``docs/audio-assets.json``. Charges were not reported in the job responses.
Raw audio and job responses remain in the same private authoring directory.
``tools/prepare-festival-models.mjs`` and ``tools/prepare-festival-audio.mjs`` are
offline exporters; builds never submit paid operations.

Verification
------------

``npm test`` includes route legality, expiry, ship movement, frame-rate
consistency, polygon/attribute preservation and asset integrity checks.
``node tools/verify-festival-assets.mjs`` renders the eight new assets and the
moving band at all three budgets, using the desktop content-security policy.
``npm run test:town-life-browser`` exercises sponsorship, sound requests,
children, a walking band, pause/resume and expiry in the actual game.
