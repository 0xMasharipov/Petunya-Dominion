![Petunya — Isles & Empires: a founding ship approaching an island harbor](docs/images/petunya-banner.png)

# Petunya — Isles & Empires

A private industrial strategy campaign built with React, TypeScript, Three.js, Vite, an authoritative simulation, and durable campaign storage. Local/self-hosted play uses Fastify/WebSockets and files or PostgreSQL; Vercel uses HTTP polling and Redis.

[Play Petunya online](https://petunya-wars.vercel.app). Create a campaign and invite up to three friends from its lobby, or leave those nations to AI. Enable the speaker button to hear the generated soundtrack and effects. [Solo practice](https://petunya-wars.vercel.app/?legacy=1) is also available.

This checkout implements the multiplayer foundation and a playable development client from the [approved plan](docs/approved-plan.md). It is **not the completed release** described by that plan. The exact implemented behavior, remaining systems, and acceptance limits are tracked in [implementation status](docs/IMPLEMENTATION-STATUS.md).

## Run locally

Install Git and Node.js 24 LTS (which includes npm). A modern browser with WebGL is required. You do not need Docker, PostgreSQL or any API keys for local play. This repository is private, so authenticate with a GitHub account that has access before cloning.

```sh
git clone https://github.com/0xMasharipov/Petunya_Wars.git
cd Petunya_Wars
npm ci
npm run dev
```

Open **http://localhost:5173** and leave the terminal running. Press Ctrl+C in that terminal to stop both services. The development launcher runs Vite on port 5173 and Fastify on port 3001; both ports must be free. Vite proxies `/api` and `/ws` to the server. If you already have this checkout, start with `npm ci` in the directory containing this README.

### Your first campaign

1. Select **Create campaign**. Choose your map, faction, starting age and starting supplies.
2. Download the recovery code and keep it; it restores your seat if you lose the browser cookie.
3. For solo play, leave the other three seats assigned to AI. Select **Ready**, then **Begin campaign**. For human opponents, invite them before starting; every human must be connected and ready.
4. Each nation starts with one ship carrying its supplies. Select **Found port here**, or move the ship to a different coast on a large island and choose a site.
5. Wait for the port to finish. Build a civic center, general store and bazaar at least 28 tiles from it, with homes between the harbor and civic district. Homes need services within 40 tiles.
6. Provide food, build a warehouse and connect producers to it with roads. Inspect homes for satisfaction and tax income. Add occupied homes to support a larger army, and use Diplomacy to negotiate alliances or declare war.

The in-game campaign guide explains production, research, trade and expansion. Change English/Turkish in Settings.

### Play with friends locally

On one computer, use separate browser profiles or different browsers for each player so their seat cookies stay separate. Generate each seat's invitation from the host's lobby and open it in that player's browser.

On the same Wi-Fi or LAN, run the game on one computer. Find that computer's local IP address and have **everyone, including the host**, open the same address, for example `http://192.168.1.50:5173`. Create the campaign from that address so invitation links use it too. Vite already listens on all network interfaces. Allow inbound TCP port 5173 through the host computer's firewall if needed. Keep the host terminal running; other players do not need to install the game. Internet play uses the separate [deployment setup](docs/OPERATIONS.md).

### Saving, resuming and troubleshooting

Local campaigns save automatically on the server in `.data/`; keep that directory to preserve your worlds. The browser cookie identifies your seat. Restart `npm run dev` and choose **Resume campaign**, or use **Recover a seat** with your downloaded code. Closing a browser pauses a campaign; connected humans can vote to continue with defensive AI. Older content versions stay stored but require their matching game version.

If installation fails, check `node --version` and use Node 24, then rerun `npm ci`. If a port is occupied, stop the other process before launching the game. If the menu says the game server is unavailable, check the terminal for a server error; `http://localhost:3001/api/health` should return JSON with `ok: true`. For a blank or slow world, enable browser hardware acceleration or lower graphics quality in Settings.

Leave `DATABASE_URL` unset to use local files. Set it only when deliberately connecting PostgreSQL. Production mode requires PostgreSQL; do not enable `NODE_ENV=production` for the file-backed development setup. No `.env` file is needed for the quick start.

### Run a local compiled build

After installing dependencies, you can serve the compiled client and server together:

```sh
npm run build
node dist/server/index.js
```

Open **http://localhost:3001**. With `NODE_ENV` and `DATABASE_URL` unset, this also uses local file saves. This command runs on your computer; public HTTPS hosting is covered in the deployment guide.

Create a campaign, choose a map, faction, starting age and supply preset, and download your recovery code. All four nations start with the same selected age and supplies aboard exactly one founding ship. In the lobby the host can copy invitations for the three remaining seats. Unclaimed seats use AI. All human seats must be connected and ready before the host starts.

Closing a browser pauses the campaign and preserves its seat. Remaining connected humans can unanimously continue with defensive AI. When every human disconnects the campaign suspends. Reconnect with the existing cookie or use the recovery-code screen, then agree to resume. A seat has one controlling connection.

## Controls

- Left click: select a building or company. Choose a construction card, then click owned land to build.
- Drag: pan. Scroll: zoom. H: center the capital. R: rotate a planned footprint.
- Right click: issue the selected order to selected units. Shift queues orders. Shift-drag selects companies.
- Ctrl + 1–9: store a control group. 1–9: recall it. Escape closes panels or cancels placement.
- Space proposes a shared pause or resume. It does not pause other players independently.
- Load an engineer company onto a transport barge near the coast to carry its founding supplies. Unload onto unclaimed land and order an outpost. Cargo can be loaded/unloaded at the selected settlement through unit inspection.

Begin by founding a port near your ship on a large island. Once it is complete, build the civic center, general store and bazaar at least 28 tiles from the harbor, leaving room for homes between them. Homes support population and army capacity; food, services and class goods determine satisfaction and tax income. Both maps have two large islands (each supports four founding claims) and two smaller islands with copper and oil. Alliances, peace agreements and declarations of war are available in Diplomacy. See the [ship-first rules](docs/SHIP-FIRST-RULES.md).

National gold and research are separate from settlement goods. Inventory shows available, reserved, inbound, outbound, and bonded quantities. Production needs a road connection to a warehouse, labor, inputs, and storage; local freight travels between producer buffers and warehouses. A starting harbor includes a small coastal building district for its piers, fisheries, and shipyard.

Barter contracts reserve both parties' goods, money, and receiving capacity. The sender assigns a caravan for land delivery or a merchant ship for cross-island delivery. Money exchanges at the destination; purchased return goods remain physical cargo. A lender's default claim is capped at unpaid debt and must also be collected by a carrier. Player-loan extensions are requested in Finance and take effect only when the lender accepts the current requested term.

The multiplayer interface supports English and Turkish without leaving the campaign. A campaign guide is available from the main menu and Settings; Construction and Inventory open a production-chain reference with links to your producers and their operating reasons. Settings include language, interface scale, graphics quality, tax policy, national identity, saving, shared speed votes, and return to menu. Desktop provides full map controls. On touch screens, use the minimap to move the camera, choose a building and tap land to place it; placement controls provide rotation and cancellation.

Multiplayer saves from earlier content versions are retained and labeled in the resume list. Start a new campaign for the ship-first rules.

## Sound and music

Enable sound with the speaker button. The main menu and Settings provide master, music, ambience and effects volumes. Harbor and village ambience, troop movement and battle sounds, action effects, and three music cues are shared by campaign and solo practice. Hidden tabs are silent; preferences stay in your browser. All 18 assets are shipped with the game, so playback makes no paid API calls. See [the audio guide](docs/AUDIO.md) for the ElevenLabs/Pollinations prompts, recorded generation costs and verification limits.

## Legacy saves

Open `http://localhost:5173/?legacy=1` for the original single-player practice game. Its `petunya-save-v1` local storage key and save/export/import behavior are preserved. Legacy saves never enter multiplayer inventories.

## Checks

```sh
npm test
npm run content:check
npm run build
npm ci --dry-run --ignore-scripts
```

`npm test` runs simulation, view-delta/privacy, API/worker persistence, serverless concurrency and recovery, HTTP transport/error handling, real-WebSocket, audio and legacy regression tests. The socket test explicitly skips if the execution environment prohibits local binding. `content:check` validates catalog counts, translations, references, map starts, resources, harbors, and the asset manifest. `build` type-checks server/shared code and the client, bundles the client into `apps/web/dist`, and bundles the server/worker into `dist/server`.

With the development server running, run browser acceptance separately:

```sh
npm run test:browser
```

Set `PETUNYA_TEST_URL` and optionally `PETUNYA_CHROMIUM` for a different local endpoint or installed Chromium. The four-browser test covers independent seats, invitations, readiness, shared state, hidden data, construction, disconnect voting, Turkish, mobile width, and recovery. Browser tests require an environment that permits Chromium and local sockets.

For accelerated simulation profiling:

```sh
SOAK_HOURS=6 npm run soak
SOAK_HOURS=12 npm run soak
```

Reports go to `artifacts/soak-<hours>h.json`. Stability and CPU measurements do not establish human campaign balance, renderer performance, or network acceptance.

## Play over the internet

### Vercel

The root [vercel.json](vercel.json) builds the browser client from this workspace. Deploy Petunya as a separate project named `petunya-wars`. Sign in with the intended deployment account and choose its workspace when linking. The current requested target is the account associated with Petunya's new Vercel key; the earlier UBPoint project stays separate.

```sh
npx vercel login
npx vercel link --project petunya-wars
npx vercel --prod
```

The Vercel deployment includes the browser client and an authoritative campaign API backed by a private Upstash Redis database. The integration supplies server-only `KV_REST_API_URL` and `KV_REST_API_TOKEN` variables. Connect **Upstash for Redis** to the project for production/preview before deploying; choose the free plan, disable eviction and automatic paid upgrades, and keep the database when updating code. No generation keys are required to play.

The client receives `transport: http` from the API and polls every 1.5 seconds; commands return immediately after their shared state is committed. Redis compare-and-swap transactions coordinate concurrent function instances. Saves, finances, identities and idempotent results survive deployments. A missed 15-second heartbeat pauses a campaign; when everyone leaves, simulation time stops. Local play keeps the WebSocket transport.

See [Vercel operations](docs/OPERATIONS.md#vercel-campaign-hosting) for provisioning, verification and free-plan limits.
### Render

The repository includes a [Render Blueprint](render.yaml) for a public HTTPS game server and a private PostgreSQL database. It uses paid compute; review the current charges before approving creation in Render. The configuration is prepared, but no live deployment URL has been verified yet.

[Deploy Petunya to Render](https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2F0xMasharipov%2FPetunya_Wars)

Authorize Render's GitHub integration for this private repository, open the deployment link, and review the two resources. Render builds the existing Docker image, supplies the database connection and public origin, and gives the game an HTTPS URL. Once the service is live, open that URL, create a campaign and share seat invitations with friends. Players only need a browser. The initial setup runs one active four-player campaign.

Automatic deploys are disabled to avoid interrupting a game when code is pushed. Deploy updates manually between sessions. Keep one server instance; this version does not coordinate campaign workers across multiple replicas. See [Render operations](docs/OPERATIONS.md#render-hosting) for setup and verification.

## Self-hosted deployment

See [deployment and recovery](docs/OPERATIONS.md). Docker Compose runs Caddy, the game server, and a private PostgreSQL service under one HTTPS origin. Static hosting alone cannot run this multiplayer game. The old `.openai/hosting.json` registration is retained separately and has not been used to deploy this server.

## Layout

| Path | Purpose |
| --- | --- |
| `apps/web` | Multiplayer menus, map renderer, English/Turkish UI, preserved legacy practice |
| `apps/server` | Local Fastify/WebSocket workers, Vercel HTTP authority, atomic Redis and PostgreSQL/file persistence |
| `api` | Vercel function entry point for campaign requests |
| `packages/content` | 32 goods, 75 buildings, 32 discoveries, 20 units, factions and authored maps |
| `packages/protocol` | Strict Zod command schemas, MessagePack codec and results |
| `packages/simulation` | State, ownership, production, freight, research, transport, combat, agreements, loans, AI and visibility |
| `tools` | Development launcher, builds, validation, tests and soak profiling |
| `deployment` | Container build, Caddy, encrypted backup and isolated restore verification |
| `docs` | Approved plan, implementation status, art provenance and operations |

Original generated menu artwork, two map illustrations and all 32 transparent resource icons are integrated; their exact prompts and hashes are recorded in [the asset manifest](docs/assets.json). Critical 3D art still uses prototype models; full asset production remains an open release gate.
