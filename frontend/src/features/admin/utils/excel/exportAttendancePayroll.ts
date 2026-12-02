import type { ReadingData, ZReadingRecord, YReadingRecord } from '../../data/readings.api';
import type {
  SalesAnalyticsOverview,
  InventoryItemAdmin,
  ProductAdmin,
} from '../../data/admin.api';
import type { SettledCheckItem } from '@/features/check-history/domain/check.types';
import type { VenueEvent } from '@/features/events/domain/event.types';
import type { SalesTrendsReport } from '../../domain/trends.types';
import { formatMoney, escapeXml, triggerDownload, EXCEL_STYLES } from './excelXmlCore';

export interface AttendanceExportItem {
  name: string;
  username: string;
  role: string;
  jobTitle?: string | null;
  isPosUser: boolean;
  status: string;
  clockIn?: string | null;
  clockOut?: string | null;
  regularHours: number;
  overtimeHours: number;
  hoursWorked: number;
  notes?: string | null;
  dailyHours?: Array<{ date: string; label: string; hoursWorked: number; isPresent: boolean }>;
}

export interface AttendanceExportTotals {
  presentCount: number;
  clockedInCount: number;
  completedCount: number;
  totalHoursLogged: number;
  regularHoursTotal: number;
  overtimeHoursTotal: number;
}

export function exportAttendancePayrollToExcel(params: {
  dateRangeLabel: string;
  isSingleDay: boolean;
  items: AttendanceExportItem[];
  totals: AttendanceExportTotals;
}): void {
  const { dateRangeLabel, isSingleDay, items, totals } = params;
  const dateCols = !isSingleDay && items[0]?.dailyHours ? items[0].dailyHours : [];

  const rows = items
    .map((item) => {
      const dailyCells = dateCols
        .map((_, idx) => {
          const d = item.dailyHours?.[idx];
          return d && d.isPresent
            ? `<Cell ss:StyleID="DataNumber"><Data ss:Type="Number">${d.hoursWorked.toFixed(1)}</Data></Cell>`
            : `<Cell ss:StyleID="DataLabel"><Data ss:Type="String">—</Data></Cell>`;
        })
        .join('');

      return `
      <Row ss:Height="20">
        <Cell ss:StyleID="DataLabel"><Data ss:Type="String">${escapeXml(item.name)}</Data></Cell>
        <Cell ss:StyleID="DataLabel"><Data ss:Type="String">@${escapeXml(item.username)}</Data></Cell>
        <Cell ss:StyleID="DataLabel"><Data ss:Type="String">${escapeXml(item.role)}</Data></Cell>
        <Cell ss:StyleID="DataLabel"><Data ss:Type="String">${item.isPosUser ? 'POS User' : 'Support Staff'}</Data></Cell>
        <Cell ss:StyleID="DataLabel"><Data ss:Type="String">${escapeXml(item.status)}</Data></Cell>
        ${
          isSingleDay
            ? `
        <Cell ss:StyleID="DataLabel"><Data ss:Type="String">${item.clockIn ? escapeXml(item.clockIn) : '—'}</Data></Cell>
        <Cell ss:StyleID="DataLabel"><Data ss:Type="String">${item.clockOut ? escapeXml(item.clockOut) : '—'}</Data></Cell>
        `
            : dailyCells
        }
        <Cell ss:StyleID="DataNumber"><Data ss:Type="Number">${item.regularHours.toFixed(1)}</Data></Cell>
        <Cell ss:StyleID="DataNumber"><Data ss:Type="Number">${item.overtimeHours.toFixed(1)}</Data></Cell>
        <Cell ss:StyleID="DataNumber"><Data ss:Type="Number">${item.hoursWorked.toFixed(1)}</Data></Cell>
        <Cell ss:StyleID="DataLabel"><Data ss:Type="String">${escapeXml(item.notes || '—')}</Data></Cell>
      </Row>`;
    })
    .join('');

  const colCount = (isSingleDay ? 11 : 9) + dateCols.length;

  const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:html="http://www.w3.org/TR/REC-html40">
  ${EXCEL_STYLES}
  <Worksheet ss:Name="Staff Attendance">
    <Table>
      <Column ss:Width="160"/>
      <Column ss:Width="110"/>
      <Column ss:Width="130"/>
      <Column ss:Width="110"/>
      <Column ss:Width="120"/>
      ${isSingleDay ? '<Column ss:Width="90"/><Column ss:Width="90"/>' : dateCols.map(() => '<Column ss:Width="65"/>').join('')}
      <Column ss:Width="90"/>
      <Column ss:Width="90"/>
      <Column ss:Width="90"/>
      <Column ss:Width="180"/>

      <Row ss:Height="30">
        <Cell ss:MergeAcross="${colCount - 1}" ss:StyleID="TitleBanner">
          <Data ss:Type="String">MONK'S DREAM JAZZ BAR &amp; BISTRO — STAFF ATTENDANCE TIMESHEET</Data>
        </Cell>
      </Row>
      <Row ss:Height="22">
        <Cell ss:MergeAcross="${colCount - 1}" ss:StyleID="SubtitleBanner">
          <Data ss:Type="String">Period: ${escapeXml(dateRangeLabel)} • Generated on ${new Date().toLocaleString()} • Present Staff: ${totals.presentCount}</Data>
        </Cell>
      </Row>
      <Row ss:Height="10"/>

      <Row ss:Height="24">
        <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Staff Name</Data></Cell>
        <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Username</Data></Cell>
        <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Role / Job Title</Data></Cell>
        <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Type</Data></Cell>
        <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Shift Status</Data></Cell>
        ${
          isSingleDay
            ? `
        <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Clock In</Data></Cell>
        <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Clock Out</Data></Cell>
        `
            : dateCols
                .map(
                  (d) =>
                    `<Cell ss:StyleID="TableHeader"><Data ss:Type="String">${escapeXml(d.label)}</Data></Cell>`
                )
                .join('')
        }
        <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Regular (h)</Data></Cell>
        <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Overtime (h)</Data></Cell>
        <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Total (h)</Data></Cell>
        <Cell ss:StyleID="TableHeader"><Data ss:Type="String">Notes</Data></Cell>
      </Row>

      ${rows}

      <Row ss:Height="8"/>
      <Row ss:Height="22">
        <Cell ss:MergeAcross="${(isSingleDay ? 6 : 4) + dateCols.length}" ss:StyleID="TotalLabel">
          <Data ss:Type="String">TOTALS (Staff Present: ${totals.presentCount})</Data>
        </Cell>
        <Cell ss:StyleID="TotalNumber"><Data ss:Type="Number">${totals.regularHoursTotal.toFixed(1)}</Data></Cell>
        <Cell ss:StyleID="TotalNumber"><Data ss:Type="Number">${totals.overtimeHoursTotal.toFixed(1)}</Data></Cell>
        <Cell ss:StyleID="TotalNumber"><Data ss:Type="Number">${totals.totalHoursLogged.toFixed(1)}</Data></Cell>
        <Cell ss:StyleID="TotalLabel"><Data ss:Type="String"></Data></Cell>
      </Row>

      <!-- Executive Certification -->
      <Row ss:Height="24"/>
      <Row>
        <Cell ss:StyleID="MetaLabel"><Data ss:Type="String">Executive Payroll Certification:</Data></Cell>
      </Row>
      <Row ss:Height="30">
        <Cell ss:MergeAcross="4" ss:StyleID="SignatureBox"><Data ss:Type="String">Prepared &amp; Audited by (HR / Finance): _____________________________</Data></Cell>
        <Cell ss:MergeAcross="${isSingleDay ? 5 : 3}" ss:StyleID="SignatureBox"><Data ss:Type="String">Certified Correct (General Manager): _____________________________</Data></Cell>
      </Row>
    </Table>
  </Worksheet>
</Workbook>`;

  const cleanDate = dateRangeLabel.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `ATTENDANCE_PAYROLL_${cleanDate}.xls`;
  triggerDownload(xml, filename);
}

/**
 * Company-Grade Inventory Valuation & Stocktake Excel Export
 */
