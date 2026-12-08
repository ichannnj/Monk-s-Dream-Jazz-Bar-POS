import { describe, expect, it } from 'vitest';
import { escapeLikePattern, isValidUuid, sanitizePhoneForTel } from '../postgrestSanitize';
import { escapeXml } from '@/features/admin/utils/excel/excelXmlCore';
import {
  escapeICS,
  formatDateToICS,
  generateEventIcs,
  sanitizeIcsIdentifier,
} from '@/features/events/utils/eventIcsExport';
import type { VenueEvent } from '@/features/events/domain/event.types';

describe('PostgREST filter sanitization', () => {
  it('validates UUIDs strictly', () => {
    expect(isValidUuid('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
    expect(isValidUuid('not-a-uuid')).toBe(false);
    expect(isValidUuid('550e8400-e29b-41d4-a716-446655440000,id.eq.1')).toBe(false);
    expect(isValidUuid(null)).toBe(false);
    expect(isValidUuid(undefined)).toBe(false);
  });

  it('escapes SQL LIKE/ILIKE wildcards and backslashes', () => {
    expect(escapeLikePattern('100%_test\\path')).toBe('100\\%\\_test\\\\path');
    expect(escapeLikePattern('Bar 1')).toBe('Bar 1');
  });
});

describe('Excel SpreadsheetML sanitization (escapeXml)', () => {
  it('neutralizes leading formula triggers (=, +, -, @, tab, CR)', () => {
    expect(escapeXml('=CMD()')).toBe('&apos;=CMD()');
    expect(escapeXml('+1+1')).toBe('&apos;+1+1');
    expect(escapeXml('-1+1')).toBe('&apos;-1+1');
    expect(escapeXml('@SUM(A1)')).toBe('&apos;@SUM(A1)');
    expect(escapeXml('\t=1+1')).toBe('&apos;\t=1+1');
    expect(escapeXml('\r=1+1')).toBe('&apos;\r=1+1');
  });

  it('strips illegal XML 1.0 control characters and escapes XML entities', () => {
    expect(escapeXml('Hello\u0000\u0007\u001F <World> & "Co"\'s')).toBe(
      'Hello &lt;World&gt; &amp; &quot;Co&quot;&apos;s'
    );
  });
});

describe('.ics calendar export sanitization', () => {
  it('escapes CR, LF, CRLF, backslashes, semicolons, and commas', () => {
    expect(escapeICS('Line1\r\nLine2\rLine3\n;a,b\\c')).toBe(
      'Line1\\nLine2\\nLine3\\n\\;a\\,b\\\\c'
    );
  });

  it('sanitizes identifiers and dates against CRLF injection', () => {
    expect(sanitizeIcsIdentifier('evt-1\r\nSUMMARY:Injected')).toBe('evt-1SUMMARYInjected');
    expect(formatDateToICS('2026-12-09', '20:30:00')).toBe('20261209T203000');
    expect(formatDateToICS('2026-12-09\r\n', '20:30')).toBe('20261209T203000');
  });

  it('generates safe VCALENDAR output without raw injected lines', () => {
    const ics = generateEventIcs({
      id: 'evt-1\r\nX-BAD:1',
      title: 'Jazz Night\r\nATTENDEE:evil@example.com',
      event_date: '2026-12-09',
      start_time: '20:00:00',
      end_time: '23:00:00',
      performer_name: 'Trio',
      genre: 'Jazz',
    } as VenueEvent);

    expect(ics).not.toContain('\r\nATTENDEE:evil@example.com');
    expect(ics).not.toContain('\r\nX-BAD:1');
    expect(ics).toContain('SUMMARY:Jazz Night\\nATTENDEE:evil@example.com');
  });
});

describe('tel: link sanitization', () => {
  it('strips non-dialable characters while preserving digits and +', () => {
    expect(sanitizePhoneForTel('+63 (917) 833-3445;ext=1')).toBe('+6391783334451');
  });
});
