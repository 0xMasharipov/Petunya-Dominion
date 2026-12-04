Desktop distribution and website
=================================

The public site is an information/download page. ``npm run website:build`` emits
``apps/web/dist-website`` with marketing artwork only, no game GLBs. The page
reads the latest public GitHub Release and selects its Windows x64 Setup.exe and
Linux x64 AppImage and macOS universal DMG assets by filename. The Mac card
uses the prepared generated medallion; until an actual DMG exists in the latest
release it clearly says that the installer is not yet published. On API failure it links to GitHub Releases
without inventing an available version. English and Turkish are supported. The page preserves the Dominion navy/gold
art direction, seal and wordmark with native CSS, self-hosted Manrope/Cinzel and
light/dark themes. Design variance is 7, motion 3 and visual density 4. Responsive
WebP copies keep the full-resolution game art out of the website critical path.

The installed game bundles ``apps/web/dist`` in its resources/game directory.
Three.js models, textures, fonts and sound are served from the local installation
on a loopback-only HTTP listener. No remote website is loaded as the game shell.
Windows, Linux and macOS connect to the same https://petunya.online/api service using
its existing authoritative HTTP campaign transport. Online play requires an
internet connection. Sessions and recovery use the existing multiplayer rules.

The loopback server is bound to 127.0.0.1:43437 so cookies and renderer storage
survive app restarts. Only one application instance runs. It validates Host and
POST Origin, bounds request bodies and static paths, forwards only intended API
headers, and sends the upstream's exact origin to the authority. Remote session
cookies retain HttpOnly/SameSite but lose Secure only on the local HTTP origin.
Browser windows use a sandboxed preload, context isolation and no Node integration.
No API keys or GitHub tokens are shipped. The local service does not host campaign
simulation or expose a LAN multiplayer endpoint.

Build and run
--------------

Use Node 24 or later. Install dependencies with npm ci. Electron 45 uses an
explicit runtime installer when starting from a clean machine::

   node node_modules/electron/install.js
   npm run desktop:build
   npm run desktop:dev
   npm run desktop:linux
   npm run desktop:windows
   npm run desktop:macos    # on macOS

Windows packaging from Linux also needs Wine; CI uses native Windows and Linux
runners. macOS DMGs are built on a native macOS runner as universal apps for
Apple Silicon and Intel. The current Mac target is configured for ad-hoc signing and no notarization,
with Hardened Runtime disabled consistently; it does not enable
automatic Mac updates. A published Mac installer has not been produced or
verified in the Linux workspace. Outputs are ignored under release/. The NSIS wizard uses the existing
Dominion installer art and seal icon. Builds are currently unsigned. AppImage
users need execution permission and either FUSE or --appimage-extract-and-run.
The AppImage must be writable for in-place updates.

Updates and publication
-----------------------

``electron-updater`` uses the public GitHub provider for
https://github.com/0xMasharipov/Petunya-Dominion. Packaged NSIS and AppImage clients
check on startup and every four hours. Updates download automatically, use the
artifact-verified SHA-512 metadata, and install only after the player requests a
restart and confirms. A network failure leaves the current game usable. Unpacked
development builds do not try to update. No production token belongs in an app.

For each new release, bump root and apps/desktop package versions together,
update the release notes, commit and tag vX.Y.Z, then push that tag. The Desktop
release workflow checks version agreement, builds all three native targets, and
publishes only after all builds succeed. It includes latest.yml,
latest-linux.yml, the Windows blockmap and SHA256SUMS.txt with the installers.
The build hook writes updater metadata from the finished binaries, including the
embedded AppImage blockmap size, even when building with --publish never.
The same release supplies the website downloads and Windows/Linux clients' update feed; Mac builds use manual release downloads.
A failed platform build prevents publication. Do not reuse or overwrite a
published version: updates require a higher semantic version.

Multiplayer uses one 9-character room code per room. The host reads it in the
lobby and friends type it on the game's Multiplayer screen, in the browser or in
any desktop client. There are no invitation links and the desktop apps do not
register a URL scheme.

Validation
-----------

``npm run test:desktop`` checks two independent loopback clients against one
real campaign API, authenticated cookies, room-code join/ready/start, authority state,
origin and file traversal rejection, update events, and navigation rules.
``npm run test:website`` checks desktop/mobile, light/dark, English/Turkish,
GitHub asset selection/fallback and absence of 3D model requests.
``npm run test:meshy-browser`` renders the shoreline-facing imported buildings.
Packaged Electron smoke checks read only /api/health and a bundled GLB.

References: https://www.electron.build/auto-update.html and
https://www.electronjs.org/docs/latest/tutorial/security

Website media refresh
----------------------

``tools/capture-website-scenes.mjs`` captures the current rendered game client
from a curated local review campaign. It includes the staged harbor, temple,
expanded bazaar and festival crowds, pirate fortress, military units and current
terrain. No screenshots are generated illustrations. The preparation tool writes
responsive 480/960/1920 WebP copies, current military portraits, and the existing
generated macOS medallion. Hashes and source records are retained in
``assets/website/manifest.json``. No new image generation was used for this refresh.

The military selector supports buttons, direct unit selection, horizontal touch
scrolling and left/right keyboard navigation. It preserves English/Turkish,
light/dark themes and reduced motion. Website browser checks cover real asset
loading and the presence and absence of a Mac release, without fetching game GLBs.

Validation of the website refresh on 2026-12-04: the web/game builds, server
TypeScript check, content validation, three website checks and seven desktop
integration tests passed. The website browser checks decoded every gallery and
unit image, exercised both Mac availability states, English/Turkish, both themes,
keyboard controls and mobile width. No game models were requested or packaged
in the standalone website. The macOS packaging configuration passed the installed
electron-builder schema check and the release workflow YAML parsed successfully.
No Mac DMG, native Mac smoke result, signature or notarization has been produced
in this Linux workspace, and these website changes have not been deployed.
