Petunya Dominion 0.4.2 — Desktop startup recovery
================================================

* Recover local-page navigation after Electron's Network Service crashes instead
  of immediately closing the game. Stalled navigation also has a bounded timeout.
* On Linux, repeated network-helper failures trigger one restart in compatibility
  mode. Renderer sandboxing, context isolation and web security remain enabled.
* Fix the desktop content policy blocking WebAssembly used for model polygon
  reduction and embedded fonts. JavaScript unsafe-eval remains disallowed.
* Test normal sandboxed startup, a deliberately terminated network helper, Linux
  compatibility mode, and the actual AppImage launcher before publication.
* Update the GitHub updater and release links to Petunya-Dominion. Existing links
  to the old repository continue to redirect to the same releases.

Includes the Harbor Update's graphics controls, public/password rooms, flag setup,
new harbor and civic-center models, purchasable courtyards and animated citizens.

Windows x64: run the Setup.exe. This build is not code-signed.
Linux x64: give the AppImage execution permission and open it. If FUSE is missing,
use --appimage-extract-and-run. Keep the AppImage in a writable folder for updates.

If diagnosing a persistent Linux networking problem, the compatibility mode can
also be selected explicitly with --petunya-network-compatibility.

Windows and Linux share the online campaign service at https://petunya.online.
Internet is required for campaigns, including solo play. Bundled artwork and
models load locally. Keep campaign recovery codes private.
