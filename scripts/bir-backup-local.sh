#!/usr/bin/env bash
# ==============================================================================
# Monk's Dream Jazz Bar POS — Automated On-Premise BIR Non-Volatile Backup
# Dumps local PostgreSQL + E-Journal snapshot to local archive, optionally
# encrypts with AES-256-CBC (BIR_BACKUP_PASSPHRASE), and retains 10-year copies.
# ==============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
BACKUP_DIR="${BIR_BACKUP_DIR:-${ROOT_DIR}/backups/bir}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DB_CONTAINER="${BIR_DB_CONTAINER:-supabase_db_Monk-s-Dream-Jazz-Bar-POS}"

mkdir -p "$BACKUP_DIR"

SQL_FILE="${BACKUP_DIR}/monks_bir_db_${TIMESTAMP}.sql.gz"
EJ_FILE="${BACKUP_DIR}/monks_e_journal_${TIMESTAMP}.csv"

echo "💾 Starting BIR non-volatile backup at ${TIMESTAMP}..."

if docker ps --format '{{.Names}}' | grep -q "^${DB_CONTAINER}$"; then
  docker exec "$DB_CONTAINER" pg_dump -U postgres --no-owner --no-privileges postgres | gzip -9 > "$SQL_FILE"
  docker exec "$DB_CONTAINER" psql -U postgres -c "\copy (SELECT seq_no, entry_type, document_number, terminal_id, actor_name, reprint_number, amount, validation_seal, record_hash, created_at FROM public.e_journal_entries ORDER BY seq_no ASC) TO STDOUT WITH CSV HEADER" > "$EJ_FILE"
  echo "✅ Wrote PostgreSQL dump: $SQL_FILE"
  echo "✅ Wrote E-Journal CSV:  $EJ_FILE"
else
  echo "⚠️ Container ${DB_CONTAINER} is not running; skipping local dump."
  exit 1
fi

if [[ -n "${BIR_BACKUP_PASSPHRASE:-}" ]]; then
  openssl enc -aes-256-cbc -salt -pbkdf2 -in "$SQL_FILE" -out "${SQL_FILE}.enc" -pass env:BIR_BACKUP_PASSPHRASE
  rm -f "$SQL_FILE"
  echo "🔒 Encrypted SQL archive: ${SQL_FILE}.enc"
fi

echo "✅ BIR non-volatile backup completed."
