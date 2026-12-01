Petunya Dominion 0.4.4 — Armies, lakes and pirate islands
=======================================================

* Add an illustrated army and fleet catalog with separate filters, unit search,
  recruitment cards, collapsible owned-force lists and matching selection images.
  All 20 unit types have portraits rendered from their existing Meshy models.
* Add army/fleet panoramas and navigator, gunner and quartermaster portraits.
  Captain appointment preserves vessel names and shows its experience and gold
  requirements. English, Turkish and narrow-screen layouts are supported.
* Add four placeable civic decorations: monument, fountain, clipped hedge and
  a 6 by 6 town square. Bundle the generated civic reference/model library.
* Add inland lakes with shoreline terrain, vegetation and wildlife placement;
  improve animated farm-animal walking cycles and movement.
* Add supplied manor and marketplace models and a pirate ship model, with their
  source fingerprints and provider records retained.
* Fortify new pirate islands with eight gun emplacements, patrol routes, visible
  cannon fire and a 10,000-gold bounty. Earlier hideouts keep their saved strength
  and rewards. Improve warnings, health presentation and naval battle effects.

Includes the 0.4.3 texture recovery and 0.4.2 startup recovery:

* Fix missing textures on Meshy boats, buildings and citizens in desktop builds.
  The local security policy now permits the blob fetches used to decode images
  embedded in GLB models. Renderer sandboxing and web security remain enabled.
* Verify actual image decoding and GPU texture upload for the fishing boat,
  frigate, fish shop, harbor, civic center, bank and citizen. High and low graphics
  retain their texture maps; low continues reducing only model polygons.
* Windows and Linux packaged release tests now load and render these models under
  the real desktop security policy, rather than only downloading a GLB file.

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
