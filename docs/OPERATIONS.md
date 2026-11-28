# Private deployment and recovery

The game server is authoritative. The browser and the retained Sites registration are not multiplayer hosting.

## Vercel campaign hosting

Play at https://petunya-wars.vercel.app. Project `petunya-wars` (`prj_LincS2BIP0TReEkrKLjEtvRE1EtQ`) belongs to workspace `0xtabdel0xs-projects`; UBPoint remains separate. Vercel serves the frontend and `/api/*` through `api/game.ts`. The root TypeScript configuration rewrites `.ts` imports when Vercel emits the function's JavaScript.

The private Upstash resource `petunya-campaigns` is linked to production and preview. It uses the **free** plan, `iad1`, no eviction, and no automatic paid upgrade. To reproduce the setup after accepting the provider's marketplace terms:

```sh
npx vercel integration add upstash/upstash-kv --plan free --name petunya-campaigns --metadata primaryRegion=iad1 --metadata autoUpgrade=false --metadata eviction=false --environment production --environment preview
npx vercel --prod
```

The integration supplies `KV_REST_API_URL` and `KV_REST_API_TOKEN` to functions. Never prefix these with `VITE_`, commit them, or put them in browser code. Local `.vercel/project.json` contains only the ignored project link. `.vercelignore` excludes environment files and authoring originals. Use an account authorized for this workspace. Git-triggered deployment is disabled; publish updates between sessions.

The browser uses HTTP polling every 1.5 seconds on Vercel, with immediate command responses. This is suitable for the strategy game's opening, but does not meet a 200-ms multiplayer latency target. Local and Docker hosting retain binary WebSockets. Both transports use the same simulation, command validation, privacy views, shared votes, content version and idempotent command IDs.

Each Redis hash contains a compressed complete campaign document and revision. A Lua compare-and-swap commits state, finances, command results, hashed identities and connection leases atomically; concurrent writers retry from the new revision. Responses are sent only after commit. Campaign keys have no expiry. Disconnects pause/suspend the game; expired 15-second leases limit catch-up and prevent offline growth. Returning players agree to resume. Keep downloaded seat recovery codes; recovery rotates that seat's session credentials.

Check `https://petunya-wars.vercel.app/api/health`: it must return JSON with `ok: true`, the matching content version and `transport: http`. This endpoint actually reads storage. To exercise public HTTP multiplayer, explicitly run the following against a deployment with no live acceptance game:

```sh
PETUNYA_TEST_URL=https://petunya-wars.vercel.app node --import tsx tools/smoke-online.ts
```

The public four-seat check passed on November 28, 2026. A saved port and settlement also survived a subsequent deployment with the same simulation tick (302); the returning seat was paused for shared resumption. See [verification results](online-verification.json).

The smoke tool creates a private four-seat campaign, checks invitations, ownership, port founding, saving, takeover, recovery and disconnect/resume, then disconnects all test seats. It prints no session or recovery secrets. It leaves its acceptance campaign saved. Browser rendering/listening needs separate browser acceptance.

Free provider quotas limit total active play time. Watch Redis commands, bandwidth/storage and Vercel usage in their dashboards. Hitting a quota can make the API unavailable; automatic paid upgrades are disabled. New campaign creation is limited to five per IP per hour and 24 browser memberships. This is an initial hosted game, with mature-world capacity and multi-campaign load testing still pending. Code deployment preserves Redis state, but does not replace an independent backup: configure provider backups/export before relying on irreplaceable worlds. PostgreSQL backup commands below apply only to the Docker deployment.

## Render hosting

The root [render.yaml](../render.yaml) defines one Docker web service and one managed PostgreSQL 17 database in Frankfurt. It serves the client, API and WebSocket endpoint together. The configuration selects paid compute (1 CPU / 2 GB web service and a 256 MB database with 5 GB storage); Render's confirmation screen supplies the current recurring price. No cloud resources are created by committing this file.

1. Connect Render to your GitHub account and grant its GitHub integration access to `0xMasharipov/Petunya_Wars`, which is private.
2. Open [Deploy Petunya](https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2F0xMasharipov%2FPetunya_Wars), choose the intended workspace and review the service/database plans before approving creation.
3. The Blueprint uses `deployment/Dockerfile`, connects `DATABASE_URL` through the database's private connection string, and sets `PUBLIC_ORIGIN` from the service's actual `RENDER_EXTERNAL_URL`. No database password belongs in Git or the browser. Database public access is disabled.
4. Wait for the database and web service to be healthy. Open the exact HTTPS URL Render returns. Check `/api/health`, create a campaign, download its recovery code and invite friends from the lobby. Confirm the invitations use that same HTTPS origin and the browser connects to `/ws` using `wss`.
5. Before treating the deployment as verified, join four independent browser sessions, found ports, disconnect/reconnect a seat, and verify campaign recovery after a controlled service restart. Run the browser suite against the deployment only when it is not hosting a real game: `PETUNYA_TEST_URL=https://<actual-host> npm run test:browser`.

Keep exactly one web instance. A worker is the sole authoritative writer for a campaign; adding replicas or enabling autoscaling can create competing workers. The initial limit is one active campaign with four seats. The service uses paid compute so an idle-sleeping free instance does not interrupt play. This is an initial hosting configuration, not a demonstrated mature-campaign capacity guarantee.

Automatic deploys are disabled. Schedule updates between sessions and request a manual deployment in Render. The 60-second termination window allows the server to checkpoint and disconnect seats; players then reconnect and agree to resume. Keep the managed database when updating or replacing the web service. Configure managed backups in Render and rehearse a restore; the Docker Compose backup commands below apply to self-hosted databases.

If you later add a custom domain, set `PUBLIC_ORIGIN` to that exact HTTPS origin and use it consistently for invitations and browser access. A mismatch causes origin checks to reject commands or WebSocket upgrades.

Hosting contract references: [Blueprint fields](https://render.com/docs/blueprint-spec), [private GitHub access for deployment](https://render.com/docs/deploy-to-render), and [WebSocket hosting](https://render.com/docs/websocket).

Current status: the Blueprint is prepared; account connection, cloud resource creation and live endpoint verification are still pending. The unavailable retained Sites project is not a substitute for this server deployment.

## Start

1. Use a Linux host with Docker Compose v2, a DNS name pointing to it, and ports 80/443 available. The default capacity is one connected campaign; increase it only after load testing.
2. Copy `.env.example` to `.env`. Set `DOMAIN` and a long random URL-safe `DB_PASSWORD`. Keep the file private and outside Git.
3. Run `docker compose up --build -d`.
4. Check `docker compose ps` and `docker compose logs game`. Open `https://<DOMAIN>`.

Caddy serves the HTTPS origin and proxies HTTP and WebSocket requests to Fastify. PostgreSQL has no published host port and resides on the private database network. The game container runs as an unprivileged user on a read-only filesystem. Sessions use HttpOnly, SameSite=Strict, Secure cookies in production. Mutation and WebSocket origins must match `PUBLIC_ORIGIN`.

Health: `/api/health`. Campaign metrics: `/api/metrics`, authenticated as the host. The cumulative byte counter includes both view and movement payloads. View packets use per-connection incremental updates with periodic complete baselines. Rejected commands are logged without command payloads or recovery secrets. Financial transitions are stored in `financial_ledger`. Recovery and invitation codes are stored only as hashes and are not included in game snapshots or views.

## Save and restart

The worker serializes commands and ticks. Accepted commands, results, the current checkpoint, and financial ledger entries commit in one PostgreSQL transaction before success is acknowledged. Economy checkpoints occur every simulation second, exceeding the plan's 30-second snapshot requirement. File-based development uses fsynced temporary files and directory-synced atomic renames instead.

The current implementation persists a complete checkpoint with each transaction and retains an ordered accepted-command journal. Recovery loads the latest committed checkpoint; the journal is an audit/replay source rather than a required replay tail. This trades storage work for a small, testable recovery boundary. Benchmark database write latency under a mature campaign before release.

All seats are marked disconnected on worker restart. A non-lobby campaign is suspended until players reconnect and agree to resume. Content/rules mismatches reject loading rather than silently changing a saved campaign's rules. Retain a matching image tag and database backup for existing campaigns.

Before maintenance, ask players to save and leave, or agree to pause. Stop the game gracefully with `docker compose stop game`; the worker checkpoints on shutdown. Apply updates between sessions. Do not delete the PostgreSQL volume to update the application.

## Daily encrypted backup

Set `BACKUP_PASSPHRASE` through the host's secret manager or protected shell environment; it is never passed as a command-line value. From the checkout run:

```sh
./deployment/backup.sh
```

The script creates a PostgreSQL custom-format dump, encrypts it with AES-256-CBC/PBKDF2, removes the temporary plaintext, and writes an owner-readable encrypted file under `backups/`. Store a copy on another device. Configure a daily host timer for this command using the same protected environment. A schedule has not been installed by this checkout.

Verify a selected encrypted backup without touching the running campaign database:

```sh
./deployment/verify-restore.sh backups/petunya-YYYYMMDDTHHMMSSZ.dump.enc
```

This decrypts temporarily, restores to a newly named verification database, queries campaigns/journals/ledger counts, then drops that verification database and removes plaintext. Review game-load behavior on a separate restored server as well; record the result before treating backups as verified.

For actual disaster recovery, stop the game, restore the selected backup into a separate database using `pg_restore --exit-on-error`, verify it, point `DATABASE_URL` to that database, and start the matching server image. Keep the prior database until verification succeeds.

## Verification limits

Fastify injection, real worker threads, durable file persistence, command validation, view deltas, type checks and production builds have been exercised. The continuation also completed a four-seat real-WebSocket test; socket binding was denied in other execution contexts, which the test records as an explicit skip. Chromium startup remains blocked, so four-browser rendering/layout and 200-ms network acceptance remain unverified.

The public Vercel backend uses Redis; a real PostgreSQL container, self-hosted TLS endpoint and backup/restore run have not been verified. Docker Compose is unavailable here, and the Docker daemon socket denies access. A clean network-backed install and browser build have now completed on Vercel; a clean Docker container build remains required. `npm ci --dry-run --ignore-scripts` passes. See [implementation status](IMPLEMENTATION-STATUS.md) for the remaining release gates.
