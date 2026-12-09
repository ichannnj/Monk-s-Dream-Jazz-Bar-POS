import type { VenueEvent } from '@/features/events/domain/event.types';
import { VENUE_BRAND } from '@monks/shared';
import {
  addBrandBanner,
  addBrandedSheet,
  createBrandedWorkbook,
  downloadWorkbookAsXlsx,
  sanitizeExcelText,
  setColumnWidths,
  styleDataRow,
  styleMetaLabelCell,
  styleStatusCell,
  styleTableHeaderRow,
} from './excelWorkbookCore';

const EVENT_HEADERS = [
  'Date',
  'Event Title',
  'Artist / Performer',
  'Genre',
  'Sound Check',
  'Showtime',
  'Reserved Tables',
  'Audio & Backline',
  'Status',
];

export async function exportEventsScheduleToExcel(
  events: VenueEvent[],
  periodLabel: string = 'Current Month'
): Promise<Uint8Array> {
  const colCount = EVENT_HEADERS.length; // 9
  const wb = createBrandedWorkbook();
  const sheet = addBrandedSheet(wb, 'Event Logistics', {
    freezeRow: 4,
    autoFilter: { from: { row: 4, column: 1 }, to: { row: 4, column: colCount } },
  });
  setColumnWidths(sheet, [14, 26, 22, 16, 15, 18, 20, 26, 14]);

  addBrandBanner(
    sheet,
    `${VENUE_BRAND.venueNameUpper} — EVENT LOGISTICS & RUN-OF-SHOW`,
    `Period: ${periodLabel} • Exported on ${new Date().toLocaleString()} • Gigs Scheduled: ${events.length}`,
    colCount
  );

  const headerRow = sheet.getRow(4);
  headerRow.values = EVENT_HEADERS;
  styleTableHeaderRow(headerRow, colCount);

  let rowIdx = 5;
  events.forEach((ev, idx) => {
    const r = sheet.getRow(rowIdx++);
    const showtime = `${ev.start_time}${ev.end_time ? ` – ${ev.end_time}` : ''}`;
    r.values = [
      sanitizeExcelText(ev.event_date),
      sanitizeExcelText(ev.title),
      sanitizeExcelText(ev.performer_name || 'House Band'),
      sanitizeExcelText(ev.genre || 'Jazz'),
      sanitizeExcelText(ev.sound_check_time || '—'),
      sanitizeExcelText(showtime),
      sanitizeExcelText(ev.reserved_tables || '—'),
      sanitizeExcelText(ev.gear_requirements || '—'),
      sanitizeExcelText(ev.status.toUpperCase()),
    ];
    styleDataRow(r, colCount, idx % 2 === 1);
    styleStatusCell(r.getCell(9), ev.status === 'cancelled');
  });

  rowIdx += 1;
  const sigHeader = sheet.getRow(rowIdx++);
  sigHeader.getCell(1).value = 'Stage Production Sign-off:';
  styleMetaLabelCell(sigHeader.getCell(1));
  const sigRow = sheet.getRow(rowIdx);
  sheet.mergeCells(rowIdx, 1, rowIdx, 4);
  sigRow.getCell(1).value = 'Stage Manager / Sound Engineer: _____________________________';
  sheet.mergeCells(rowIdx, 5, rowIdx, colCount);
  sigRow.getCell(5).value = 'Approved by General Manager: _____________________________';
  sigRow.height = 28;

  const cleanPeriod = periodLabel.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `EVENT_LOGISTICS_${cleanPeriod}.xlsx`;
  return downloadWorkbookAsXlsx(wb, filename);
}
