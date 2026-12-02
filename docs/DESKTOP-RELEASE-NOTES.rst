Petunya Dominion 0.4.5
======================

City streets and civic decoration
---------------------------------

* New generated dirt and limestone road textures, with continuous texture
  coordinates across neighboring tiles.
* Concrete roads in age two, including drag-to-build and upgrades from dirt
  or stone roads. Concrete carries freight faster than stone paving.
* Consistent stone foundations under land buildings and a timber apron under
  the first trading harbor, matching its wooden jetty surface.
* A ten-percent larger civic center visual, retaining its six-by-six footprint.
* A new six-by-six Meshy arcade plaza based on the supplied references, and a
  flowering bush in a carved planter.
* Integrated Meshy monument, fountain and complete town square, with portraits
  rendered from the actual models. Low quality reduces their polygons while
  retaining their shapes and textures.
* New bank artwork in construction and finance.
* A refined desktop update card with download progress, clear install status
  and a mobile layout below the menu.

Delivery and validation
-----------------------

Windows x64 Setup and Linux x86-64 AppImage builds are produced by the native
GitHub Actions release workflow. The workflow runs content validation, the
simulation and desktop tests, then packaged application checks before publishing.
It also publishes updater metadata and SHA-256 sums for both installers.

The content catalog is ``petunya-0.8.0`` with rules version 6. The online service
must deploy the matching catalog for concrete roads and the new decorations.
Generated asset sources and task records are documented in ``CITY-POLISH.rst``.

Retains the Linux startup recovery and self-contained GLB texture loading from
0.4.2–0.4.4, with the renderer sandbox enabled.
