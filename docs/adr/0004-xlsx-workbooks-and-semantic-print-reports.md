# Genuine OpenXML (.xlsx) Workbooks and Semantic @media print Reports

Status: accepted

## Context

The POS back-office exports financial summaries, X/Y/Z fiscal readings, Daily Time Records (DTR), and sales trend reports to spreadsheets and A4 printable documents. Previously, spreadsheet exports relied on legacy SpreadsheetML 2003 `.xls` XML files, which trigger security/format-mismatch warnings in modern Microsoft Excel, lack native multi-sheet styling, and fail to open cleanly on Android/iOS share sheets. Meanwhile, A4 printable reports must render crisp, paginated accounting tables across desktop browsers and mobile print/PDF dialogs without bundling heavy client-side PDF generation libraries.

## Decision

We will migrate all spreadsheet exports from SpreadsheetML 2003 `.xls` XML to genuine OpenXML `.xlsx` workbooks generated via `exceljs`, paired with an Android Capacitor base64 file-write and share bridge (`@capacitor/filesystem` + `@capacitor/share`) for tablet/mobile exports. For A4 printable reports, we will retain static-flow `@media print` semantic HTML tables (`<table>`, `<thead>`, `<tbody>`, `<tfoot>`) with explicit CSS print rules rather than introducing a separate client-side PDF library.

## Considered Options

- **Keep SpreadsheetML 2003 `.xls` XML**: Rejected because modern Excel displays "file format and extension don't match" warnings, mobile spreadsheet viewers often fail to parse it, and multi-sheet column/number formatting is brittle.
- **Adopt Client-Side PDF Library (e.g., `jspdf` / `pdfmake` / `react-pdf`)**: Rejected because it duplicates layout logic already maintained in React/HTML report views, increases frontend bundle size, and struggles with dynamic multi-page table headers compared to native browser `@media print` pagination.

## Consequences

- All exported workbooks are standards-compliant `.xlsx` files with proper currency (`₱#,##0.00`), percentage, and date formatting, opening cleanly in Excel, Google Sheets, and mobile office apps.
- Mobile/tablet APK builds require base64 serialization through Capacitor's filesystem and share plugins instead of browser `<a download>` blob links.
- Printable A4 reports remain lightweight and declarative in HTML/CSS, relying on browser print-to-PDF and `@media print` rules for page breaks and header repetition.
