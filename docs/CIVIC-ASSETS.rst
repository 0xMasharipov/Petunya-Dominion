Generated civic assets
======================

The owner approved the reference images and requested Meshy generation on
December 1, 2026. Four image-to-3D tasks used Smart Topology ``meshy-t2`` and
``meshy-n1`` 2K base-color textures. Each completed task reports 15 consumed
credits: 60 total, with the balance verified from 1,139 to 1,079 credits.

Delivered files
---------------

The assets are under ``apps/web/public/assets/civic/v1``:

* ``models/town_square_complete.glb``: a 6 by 6 unit square, one statue on a
  column, three fountains, eight hedge beds, four benches, four lamps and four
  nation banners.
* ``models/monument.glb``: standalone bronze civic figure and stone pedestal.
* ``models/fountain.glb``: standalone two-tier stone fountain.
* ``models/planter.glb``: standalone flowering hedge planter.

``images/`` retains the generated references and asset illustrations.
``previews/*-rendered.png`` shows the delivered meshes. The original Meshy
thumbnails are also retained; the square's original thumbnail describes its
initial generation, before the local assembly described below.

The sanitized ``manifest.json`` records each task's resource and ID, actual
charges, reference fingerprints, delivered file hashes, geometry measurements,
preview hashes and renderer verification. Full CLI responses, signed download
metadata, generation sidecars and processing scripts remain in the ignored
``.local-authoring/civic/v1`` directory.

Town-square assembly and limitations
------------------------------------

Meshy's initial complete-square mesh duplicated fountains and poles and had
floor defects. The final square is a local assembly using its generated column
and hedge pieces, the generated monument's figure and three instances of the
generated fountain. Paving, benches, lamps, flag hardware and the deterministic
layout were authored locally. The four cloth images use the existing game
heraldry renderer. No further paid generation was submitted.

Named groups preserve the requested object counts. The square's GLB contains
static banner cloth; the game's live nation-heraldry updates and flag animation
require runtime integration. The planter's foliage is visibly coarser and more
angular than its reference. The original square mesh and every producing task
are retained privately for later refinement without losing the generation trail.

These files are delivered assets. This generation task does not change the
game's model-selection registry or publish another desktop release.

Verification
-------------

GLB headers, buffers, indices, finite positions, UVs, normals, embedded images and
file fingerprints were checked. All four delivered models were loaded under the
desktop content-security policy and rendered on high and low quality; image
decoding and GPU texture upload passed without browser errors. Low uses the
same models and textures while reducing geometry. Square dimensions and named
object counts are checked separately from its rendered appearance.

Generated material retains provider provenance. These records establish the
processing trail and integrity, without asserting independent human authorship,
exclusive copyright or third-party clearance.
