Army and fleet artwork
=======================

The military catalog uses the game's existing 20 Meshy unit models. They already
cover infantry, cavalry, artillery, engineers, logistics, merchant vessels and
warships; existing infantry walking rigs and the newer line-infantry model retain
their normal model-library priority. This update creates imagery from those
delivered assets and adds it to the management UI. No new Meshy job was submitted.

New assets
-----------

``apps/web/public/assets/military/v1`` contains:

* ``units/*.webp``: twenty 512 by 512 rendered unit portraits, loaded through the
  actual game model library. Embedded images are decoded and uploaded to the GPU
  under the desktop content-security policy before each portrait is saved.
* ``art/army-header.png`` and ``art/fleet-header.png``: new painterly panoramic
  illustrations generated with the built-in image tool.
* ``art/navigator.png``, ``art/gunner.png`` and ``art/quartermaster.png``: new
  captain-specialization portraits generated with the same tool.
* ``manifest.json``: image hashes, dimensions, source model paths/hashes, links to
  retained model provenance, renderer checks and the zero new-generation charge.

The generated artwork's prompts remain under the ignored authoring directory
``.local-authoring/military/v1``. Original model-provider records and separately
licensed content retain their existing notices. Generated artwork is not claimed
as independently verified human authorship or exclusive copyright.

Integration
------------

Army and fleet recruitment now has separate filters, illustrated cards, unit
roles, health/attack/cargo/age facts, current resource costs, search and an owned
force list. The cards retain the original recruitment command, settlement ID,
faction restrictions and age gates. Selecting a company or ship still selects it
in the world, centers the camera and opens the unit inspector. That inspector
uses the matching new portrait.

Fleet management includes the existing captain appointment controls with the
new specialization artwork. Experience, gold, campaign status and nonempty-name
requirements gate appointments; authoritative game commands still validate them.
English and Turkish labels and narrow layouts are supported.

Regenerate portraits after an intentional model change::

   node tools/render-military-assets.mjs --overwrite

The default command refuses to overwrite an existing portrait. Reports are saved
under ignored ``artifacts/military-assets``. UI verification and screenshots are
under ``artifacts/military-ui``::

   npm run build -w @petunya/web
   npm run test:military-browser
