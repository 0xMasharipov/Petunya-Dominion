#!/bin/sh
set -eu
: "${BACKUP_PASSPHRASE:?Export BACKUP_PASSPHRASE before running}"
: "${1:?Pass the encrypted backup path}"
umask 077
restore_path="$(mktemp)"
restore_database="petunya_restore_$(date -u +%Y%m%d%H%M%S)"
created=false
cleanup() {
 rm -f "$restore_path"
 if [ "$created" = true ]; then docker compose exec -T db dropdb -U petunya "$restore_database"; fi
}
trap cleanup EXIT INT TERM
openssl enc -d -aes-256-cbc -pbkdf2 -pass env:BACKUP_PASSPHRASE -in "$1" -out "$restore_path"
docker compose exec -T db createdb -U petunya "$restore_database"
created=true
docker compose exec -T db pg_restore --exit-on-error -U petunya -d "$restore_database" < "$restore_path"
docker compose exec -T db psql -v ON_ERROR_STOP=1 -U petunya -d "$restore_database" -c 'SELECT count(*) AS campaigns FROM campaigns; SELECT count(*) AS journal_entries FROM command_journal; SELECT count(*) AS ledger_entries FROM financial_ledger;'
