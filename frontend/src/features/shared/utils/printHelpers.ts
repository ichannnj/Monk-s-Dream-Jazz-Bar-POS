import { Platform } from 'react-native';

export interface PrintOptions {
  title?: string;
  isThermal?: boolean;
  pageSize?: 'A4' | '80mm' | '57mm';
}

const STYLE_TAG_ID = 'monks-pos-active-print-stylesheet';
const PRINT_TARGET_CLASS = 'monks-active-print-target';
const PRINT_ANCESTOR_CLASS = 'monks-active-print-ancestor';
const FALLBACK_CLEANUP_MS = 60_000;

let activeCleanup: (() => void) | null = null;

/**
 * Universal browser print helper for Monk's Dream Jazz Bar POS.
 *
 * Injects a temporary static-flow @media print stylesheet into the main document so:
 * - Non-ancestor siblings are hidden via `display: none !important` (static flow preserved)
 * - Multi-page A4 reports paginate naturally without `position: absolute` or `zoom: 0.82` clipping
 * - Pure `#ffffff` paper background overrides Tailwind's `#F7F5F2` Warm Alabaster `white` token
 * - Semantic `table.monks-print-table` repeats `<thead>` across A4 pages
 * - Cleanup runs on `afterprint` with a 60-second safety fallback
 */
export function printHtmlElement(elementId: string, options?: PrintOptions): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  const targetEl = document.getElementById(elementId);
  if (!targetEl) {
    console.warn(`[printHtmlElement] Target element with ID "${elementId}" not found in DOM.`);
    return false;
  }

  // Clean up any previous print session before starting a new one
  if (activeCleanup) {
    activeCleanup();
  }

  const isThermal = Boolean(
    options?.isThermal || options?.pageSize === '80mm' || options?.pageSize === '57mm'
  );

  targetEl.classList.add(PRINT_TARGET_CLASS);
  let parent = targetEl.parentElement;
  while (parent && parent !== document.body) {
    parent.classList.add(PRINT_ANCESTOR_CLASS);
    parent = parent.parentElement;
  }

  const existing = document.getElementById(STYLE_TAG_ID);
  if (existing) {
    existing.remove();
  }

  const is80mm = options?.pageSize === '80mm';
  const pageSize = isThermal ? (is80mm ? '80mm auto' : '57mm auto') : 'A4 portrait';
  const pageMargin = isThermal ? '2mm' : '10mm 10mm';
  const targetWidth = isThermal ? (is80mm ? '76mm' : '54mm') : '100%';

  const styleEl = document.createElement('style');
  styleEl.id = STYLE_TAG_ID;
  styleEl.innerHTML = `
    @media print {
      @page {
        size: ${pageSize};
        margin: ${pageMargin};
      }

      /* Reset root containers to static flow to avoid React Native Web viewport clipping */
      html, body, #root, #__next, [data-reactroot], [data-radix-portal] {
        overflow: visible !important;
        height: auto !important;
        min-height: 0 !important;
        max-height: none !important;
        background: #ffffff !important;
        color: #111827 !important;
        margin: 0 !important;
        padding: 0 !important;
      }

      /* Static-flow sibling hiding: hide all non-ancestor siblings at every level */
      body > *:not(.${PRINT_ANCESTOR_CLASS}):not(.${PRINT_TARGET_CLASS}),
      .${PRINT_ANCESTOR_CLASS} > *:not(.${PRINT_ANCESTOR_CLASS}):not(.${PRINT_TARGET_CLASS}) {
        display: none !important;
      }

      /* Ancestors remain static, unclipped, and transparent on pure white paper */
      .${PRINT_ANCESTOR_CLASS} {
        display: block !important;
        overflow: visible !important;
        position: static !important;
        transform: none !important;
        background: #ffffff !important;
        box-shadow: none !important;
        border: none !important;
        height: auto !important;
        max-height: none !important;
        width: auto !important;
        max-width: none !important;
        margin: 0 !important;
        padding: 0 !important;
      }

      /* Target flows statically across pages on pure #ffffff paper */
      .${PRINT_TARGET_CLASS} {
        position: static !important;
        width: ${targetWidth} !important;
        max-width: ${targetWidth} !important;
        margin: 0 auto !important;
        padding: ${isThermal ? '2px' : '0px'} !important;
        background: #ffffff !important;
        background-color: #ffffff !important;
        box-shadow: none !important;
        border: none !important;
        height: auto !important;
        max-height: none !important;
        overflow: visible !important;
      }

      /* Neutralize Tailwind white (#F7F5F2) paper tint during print */
      .${PRINT_TARGET_CLASS} .bg-white {
        background-color: #ffffff !important;
      }

      /* Prevent text truncation / ellipsis clipping in printed A4 reports */
      .no-truncate-print,
      .no-truncate-print * {
        white-space: normal !important;
        overflow: visible !important;
        text-overflow: clip !important;
        -webkit-line-clamp: unset !important;
        max-width: none !important;
      }

      /* Semantic multi-page table pagination */
      table.monks-print-table {
        width: 100% !important;
        border-collapse: collapse !important;
      }
      table.monks-print-table thead {
        display: table-header-group !important;
      }
      table.monks-print-table tfoot {
        display: table-footer-group !important;
      }
      table.monks-print-table tr {
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }

      /* Unified print visibility helpers */
      .print-only,
      .print\\:block {
        display: block !important;
      }

      .print-hidden,
      .print\\:hidden,
      .no-print {
        display: none !important;
      }

      .print-avoid-break {
        page-break-inside: avoid !important;
        break-inside: avoid !important;
      }

      /* Grid helpers for printing */
      .report-grid-2col {
        display: grid !important;
        grid-template-columns: 1fr 1fr !important;
        gap: 12px !important;
      }

      .report-grid-3col {
        display: grid !important;
        grid-template-columns: repeat(3, 1fr) !important;
        gap: 10px !important;
      }

      .report-grid-4col {
        display: grid !important;
        grid-template-columns: repeat(4, 1fr) !important;
        gap: 8px !important;
      }

      .report-grid-5col {
        display: grid !important;
        grid-template-columns: repeat(5, 1fr) !important;
        gap: 8px !important;
      }
      .report-grid-5col > * {
        width: auto !important;
        min-width: 0 !important;
      }

      /* Print color fidelity */
      * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
    }
  `;

  document.head.appendChild(styleEl);

  const originalTitle = document.title;
  if (options?.title) {
    document.title = options.title;
  }

  let cleaned = false;
  let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    if (fallbackTimer !== null) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    window.removeEventListener('afterprint', cleanup);
    document.querySelectorAll(`.${PRINT_TARGET_CLASS}, .${PRINT_ANCESTOR_CLASS}`).forEach((el) => {
      el.classList.remove(PRINT_TARGET_CLASS, PRINT_ANCESTOR_CLASS);
    });
    const active = document.getElementById(STYLE_TAG_ID);
    if (active) {
      active.remove();
    }
    if (options?.title) {
      document.title = originalTitle;
    }
    if (activeCleanup === cleanup) {
      activeCleanup = null;
    }
  };

  activeCleanup = cleanup;
  window.addEventListener('afterprint', cleanup);
  fallbackTimer = setTimeout(cleanup, FALLBACK_CLEANUP_MS);

  window.print();

  return true;
}
