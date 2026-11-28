#!/bin/sh
set -eu
: "${BACKUP_PASSPHRASE:?Export BACKUP_PASSPHRASE before running}"
umask 077
mkdir -p backups
backup_path="backups/petunya-$(date -u +%Y%m%dT%H%M%SZ).dump.enc"
raw_path="$(mktemp)"
trap 'rm -f "$raw_path"' EXIT INT TERM
docker compose exec -T db pg_dump -U petunya -d petunya -Fc > "$raw_path"
openssl enc -aes-256-cbc -salt -pbkdf2 -pass env:BACKUP_PASSPHRASE -in "$raw_path" -out "$backup_path"
printf '%s\n' "$backup_path"
