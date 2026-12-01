Petunya Dominion — Windows installer artwork
===========================================

The desktop release workflow builds the Windows NSIS installer with the artwork
in this directory. Version 0.4 uses a painted working harbor, warm ivory native
wizard pages and dark green text. See docs/RELEASE-0.4.0.rst for provenance.
The preview below is an earlier custom-interface concept, not the shipped wizard.

Open ``preview/index.html`` in a browser. The welcome, destination, installation
and finish screens are interactive; the progress slider is a design control.
No files are installed, removed or launched. This is a proposal for a custom
installer interface. Stock NSIS uses its own native controls and page layout;
the supplied images and icons also work with that standard layout.

Art direction
-------------

Muted sage, weathered limestone, terracotta and calm water; restrained oil painting.
The user-approved round petunia seal and cleaned transparent game wordmark
connect setup to the game's main menu. The wordmark is centered on the full
preview window. Illustrations contain no baked-in text, allowing localization.

Delivered assets
----------------

* ``assets/background.png`` — 1920 x 1080 cinematic installer background.
* ``assets/splash.png`` — 960 x 540 bootstrap/launcher background.
* ``assets/installerSidebar.bmp`` — 164 x 314 welcome/finish bitmap.
* ``assets/uninstallerSidebar.bmp`` — matching uninstall bitmap.
* ``assets/installerHeader.bmp`` — 150 x 57 header bitmap.
* ``@2x`` and ``@3x`` bitmap siblings — larger exports for custom DPI handling;
  the integration snippets use the standard 1x files.
* ``assets/sidebar.png`` and ``assets/header.png`` — larger PNG exports.
* ``assets/icon.ico``, ``installerIcon.ico``, ``uninstallerIcon.ico`` — unchanged
  game identity, each containing 16, 32, 48, 64, 128 and 256 pixel frames.
* ``assets/icon.png`` and ``assets/wordmark.png`` — existing brand artwork reused.
* ``assets/manifest.json`` — dimensions, formats, SHA-256 hashes and provenance.

The three original generated masters are preserved under
``docs/art-source/windows-installer/v1`` in the repository. Original dimensions
are 887 x 1774 (sidebar), 1672 x 941 (background) and 1905 x 825 (header).
Delivered sizes are mechanical crops/resizes; larger exports do not imply
additional generated detail. The portrait keeps its ship and lighthouse; the
header crop keeps the complete approved round seal and ribbons.
The shareable ZIP also includes these originals in its ``masters`` directory.

Integration
-----------

``electron-builder.artwork.json`` is an artwork-only configuration fragment.
Merge it into a future Electron project's complete builder configuration, with
paths resolved from this repository root. It selects an assisted NSIS wizard
and the local icon/sidebar/header files. It does not choose application entry
points, bundle the game, start a local server, configure saves or sign binaries.

For a separately authored NSIS script, include ``branding.nsh`` before including
``MUI2.nsh`` and declaring pages. Override ``PETUNYA_INSTALLER_ART_DIR`` if the
assets are moved. The include sets icons, welcome/finish art, a right-aligned
header and supported Modern UI colors. It does not skin every native control.
Use either the builder fragment or the standalone include; the builder already
generates equivalent image definitions and does not need this include as well.

The native integration has been checked for file references; no Windows package
has been compiled or run. Native appearance, Windows DPI scaling and installation
behavior must be checked once an actual desktop target exists.

Official format references:

* https://www.electron.build/docs/nsis/
* https://www.electron.build/v26/docs/features/icons-and-images/
* https://github.com/NSIS-Dev/nsis/blob/master/Contrib/Modern%20UI%202/Readme.html

Rebuild and inspect
-------------------

From the repository root, using Python with Pillow installed::

   python3 tools/prepare-windows-installer-assets.py
   node tools/validate-installer-assets.mjs
   node tools/capture-installer-preview.mjs
   python3 tools/prepare-windows-installer-assets.py --archive

The exporter reuses the preserved masters and does not request new AI generation.
The capture tool uses installed Chromium and Playwright. It writes screenshots
and an interaction report to ignored ``artifacts/windows-installer``.
The final command creates ``Petunya-Dominion-Windows-Installer-Art.zip`` there,
including the four-screen overview when screenshots have been captured.
