#!/usr/bin/env bash
# ==============================================================================
# Monk's Dream Jazz Bar POS — SQL Migration Linter & Safety Guardrail
# Invariants:
# 1. Every CREATE TABLE must have a matching ALTER TABLE ... ENABLE ROW LEVEL SECURITY
# 2. Every SECURITY DEFINER function must explicitly SET search_path
# 3. New migrations (>= 20261209000000):
#    a. SECURITY DEFINER search_path must include pg_temp
#    b. No permissive USING (true) / WITH CHECK (true) policies without -- lint-allow-public-read:
#    c. No GRANT EXECUTE ... TO ... anon without -- lint-allow-anon:
# ==============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
MIGRATIONS_DIR="${ROOT_DIR}/supabase/migrations"

echo "🔍 Running Supabase SQL Migration Linter on: ${MIGRATIONS_DIR}"

if [[ ! -d "$MIGRATIONS_DIR" ]]; then
  echo "❌ Error: Migrations directory not found at $MIGRATIONS_DIR"
  exit 1
fi

FAILURES=0

for sql_file in "$MIGRATIONS_DIR"/*.sql; do
  [[ -f "$sql_file" ]] || continue
  filename=$(basename "$sql_file")
  echo "  Checking ${filename}..."

  # 1. Extract created table names (ignoring temporary/case differences)
  # Looks for: CREATE TABLE [IF NOT EXISTS] [public.]table_name (
  tables=$(grep -iE 'CREATE[[:space:]]+TABLE[[:space:]]+(IF[[:space:]]+NOT[[:space:]]+EXISTS[[:space:]]+)?([a-zA-Z0-9_]+\.)?([a-zA-Z0-9_]+)' "$sql_file" \
    | sed -E 's/.*CREATE[[:space:]]+TABLE[[:space:]]+(IF[[:space:]]+NOT[[:space:]]+EXISTS[[:space:]]+)?([a-zA-Z0-9_]+\.)?([a-zA-Z0-9_]+).*/\3/I' \
    | tr '[:upper:]' '[:lower:]' || true)

  for table in $tables; do
    [[ -z "$table" ]] && continue
    # Verify ALTER TABLE ... ENABLE ROW LEVEL SECURITY exists for this table
    if ! grep -qiE "ALTER[[:space:]]+TABLE[[:space:]]+(public\.)?${table}[[:space:]]+ENABLE[[:space:]]+ROW[[:space:]]+LEVEL[[:space:]]+SECURITY" "$sql_file"; then
      echo "    ❌ [RLS Violation] Table '${table}' does not have Row Level Security enabled in ${filename}!"
      FAILURES=$((FAILURES + 1))
    else
      echo "    ✅ Table '${table}' has RLS enabled."
    fi
  done

  # 2. Check SECURITY DEFINER functions for explicit search_path
  # Functions that define SECURITY DEFINER must have SET search_path to prevent hijacking
  if grep -qi "SECURITY[[:space:]]\+DEFINER" "$sql_file"; then
    if ! grep -qi "search_path" "$sql_file"; then
      echo "    ❌ [Security Definer Violation] File ${filename} contains SECURITY DEFINER function(s) without SET search_path!"
      FAILURES=$((FAILURES + 1))
    else
      echo "    ✅ SECURITY DEFINER functions declare search_path."
    fi
  fi

  # 3. Stricter security guardrails for migrations created on/after 2026-12-09
  migration_ts=$(echo "$filename" | grep -oE '^[0-9]{14}' || echo "0")
  if [[ "$migration_ts" -ge 20261209000000 ]]; then
    # 3a. Enforce pg_temp in search_path on SECURITY DEFINER functions
    if grep -qi "SECURITY[[:space:]]\+DEFINER" "$sql_file"; then
      if ! grep -qiE "search_path[[:space:]]*=[[:space:]]*[^;]*pg_temp" "$sql_file"; then
        echo "    ❌ [Search Path Violation] ${filename} has SECURITY DEFINER without pg_temp in SET search_path!"
        FAILURES=$((FAILURES + 1))
      else
        echo "    ✅ SECURITY DEFINER functions include pg_temp in search_path."
      fi
    fi

    # 3b. Disallow permissive USING (true) / WITH CHECK (true) policies unless explicitly annotated
    if grep -niE "(USING|WITH[[:space:]]+CHECK)[[:space:]]*\([[:space:]]*true[[:space:]]*\)" "$sql_file" \
      | grep -qv "lint-allow-public-read:"; then
      echo "    ❌ [RLS Policy Violation] ${filename} contains permissive USING (true) / WITH CHECK (true) policy without '-- lint-allow-public-read:'!"
      FAILURES=$((FAILURES + 1))
    fi

    # 3c. Disallow GRANT EXECUTE ... TO anon unless explicitly annotated
    if grep -niE "GRANT[[:space:]]+EXECUTE[[:space:]]+ON[[:space:]]+FUNCTION[[:space:]]+.*\bTO\b.*\banon\b" "$sql_file" \
      | grep -qv "lint-allow-anon:"; then
      echo "    ❌ [Anon Grant Violation] ${filename} grants EXECUTE to anon without '-- lint-allow-anon:'!"
      FAILURES=$((FAILURES + 1))
    fi
  fi
done

echo "--------------------------------------------------------"
if [[ $FAILURES -gt 0 ]]; then
  echo "❌ Migration Lint Failed: ${FAILURES} violation(s) found in migrations."
  exit 1
else
  echo "✅ All SQL migrations pass security and RLS guardrails!"
  exit 0
fi
