Desktop distribution and website
=================================

The public site is an information/download page. ``npm run website:build`` emits
``apps/web/dist-website`` with marketing artwork only, no game GLBs. The page
reads the latest public GitHub Release and selects its Windows x64 Setup.exe and
Linux x64 AppImage assets by filename. On API failure it links to GitHub Releases
without inventing an available version. English and Turkish are supported. The page preserves the Dominion navy/gold
art direction, seal and wordmark with native CSS, self-hosted Manrope/Cinzel and
light/dark themes. Design variance is 7, motion 3 and visual density 4. Responsive
WebP copies keep the full-resolution game art out of the website critical path.

The installed game bundles ``apps/web/dist`` in its resources/game directory.
Three.js models, textures, fonts and sound are served from the local installation
on a loopback-only HTTP listener. No remote website is loaded as the game shell.
Windows and Linux connect to the same https://petunya.online/api service using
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

Windows packaging from Linux also needs Wine; CI uses native Windows and Linux
runners. Outputs are ignored under release/. The NSIS wizard uses the existing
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
release workflow checks version agreement, builds both native targets, and
publishes only after both builds succeed. It includes latest.yml,
latest-linux.yml, the Windows blockmap and SHA256SUMS.txt with the installers.
The build hook writes updater metadata from the finished binaries, including the
embedded AppImage blockmap size, even when building with --publish never.
The same release supplies the website downloads and both clients' update feed.
A failed platform build prevents publication. Do not reuse or overwrite a
published version: updates require a higher semantic version.

``petunya://join?invite=...`` opens a desktop invitation. The public website
presents Open in game for existing HTTPS invitation links. Players can also paste
those links in the game's Multiplayer screen. The new root website does not
consume an invitation or replace its token.

Validation
-----------

``npm run test:desktop`` checks two independent loopback clients against one
real campaign API, authenticated cookies, invitation/ready/start, authority state,
origin and file traversal rejection, update events, and navigation rules.
``npm run test:website`` checks desktop/mobile, light/dark, English/Turkish,
GitHub asset selection/fallback, invitations and absence of 3D model requests.
``npm run test:meshy-browser`` renders the shoreline-facing imported buildings.
Packaged Electron smoke checks read only /api/health and a bundled GLB.

References: https://www.electron.build/auto-update.html and
https://www.electronjs.org/docs/latest/tutorial/security
