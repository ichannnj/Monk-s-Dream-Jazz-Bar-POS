const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Validates that a string is a well-formed UUID v1-v5.
 * Use before interpolating IDs into PostgREST `.or()` / `.eq()` filter strings.
 */
export function isValidUuid(value: string | null | undefined): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

/**
 * Escapes SQL LIKE/ILIKE wildcards (`\`, `%`, `_`) so user-supplied strings
 * are matched literally rather than acting as pattern wildcards.
 */
export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

/**
 * Strips any characters other than digits and '+' from a phone number
 * before using it in a `tel:` URI.
 */
export function sanitizePhoneForTel(phone: string | null | undefined): string {
  return String(phone || '').replace(/[^\d+]/g, '');
}
