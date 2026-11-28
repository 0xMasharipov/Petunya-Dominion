# Private deployment and recovery

The game server is authoritative. The browser and the retained Sites registration are not multiplayer hosting.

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

No public multiplayer deployment, real PostgreSQL container, TLS endpoint or backup/restore run has been verified. Docker Compose is unavailable here, and the Docker daemon socket denies access. The initial session could not resolve npm registry DNS and reconstructed the lockfile from cached package manifests. `npm ci --dry-run --ignore-scripts` passes; a network-backed clean installation and container build remain required. See [implementation status](IMPLEMENTATION-STATUS.md) for the remaining release gates.
