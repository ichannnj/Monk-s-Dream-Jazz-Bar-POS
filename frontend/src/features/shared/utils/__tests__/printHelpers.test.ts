import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { printHtmlElement } from '../printHelpers';

type ListenerMap = Record<string, Array<() => void>>;

function createMockDom() {
  const listeners: ListenerMap = {};
  const appendedToHead: Array<{ id: string; innerHTML: string; remove: () => void }> = [];

  const createMockElement = (id: string, parentElement: any = null) => {
    const classes = new Set<string>();
    return {
      id,
      parentElement,
      classList: {
        add: (...cls: string[]) => cls.forEach((c) => classes.add(c)),
        remove: (...cls: string[]) => cls.forEach((c) => classes.delete(c)),
        contains: (c: string) => classes.has(c),
      },
      remove: vi.fn(),
    };
  };

  const body = createMockElement('body', null);
  const root = createMockElement('root', body);
  const modal = createMockElement('modal', root);
  const target = createMockElement('monks-reading-print-area', modal);

  const allElements = [body, root, modal, target];

  const mockDocument = {
    title: 'Original Title',
    body,
    head: {
      appendChild: vi.fn((el: any) => {
        appendedToHead.push(el);
      }),
    },
    getElementById: vi.fn((id: string) => {
      const fromHead = appendedToHead.find((el) => el.id === id);
      if (fromHead) return fromHead;
      return allElements.find((el) => el.id === id) ?? null;
    }),
    querySelectorAll: vi.fn((selector: string) => {
      const clsNames = selector
        .split(',')
        .map((s) => s.trim().replace(/^\./, ''))
        .filter(Boolean);
      return allElements.filter((el) => clsNames.some((c) => el.classList.contains(c)));
    }),
    createElement: vi.fn(() => {
      const el = {
        id: '',
        innerHTML: '',
        remove: vi.fn(() => {
          const idx = appendedToHead.indexOf(el);
          if (idx >= 0) appendedToHead.splice(idx, 1);
        }),
      };
      return el;
    }),
  };

  const mockWindow = {
    print: vi.fn(),
    addEventListener: vi.fn((event: string, cb: () => void) => {
      listeners[event] = listeners[event] || [];
      listeners[event].push(cb);
    }),
    removeEventListener: vi.fn((event: string, cb: () => void) => {
      listeners[event] = (listeners[event] || []).filter((fn) => fn !== cb);
    }),
    dispatchAfterPrint: () => {
      for (const cb of [...(listeners['afterprint'] || [])]) {
        cb();
      }
    },
  };

  return { mockDocument, mockWindow, target, modal, root, body, appendedToHead };
}

describe('printHtmlElement (Static-Flow A4 @media print Engine)', () => {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    (globalThis as unknown as { window: unknown }).window = originalWindow;
    (globalThis as unknown as { document: unknown }).document = originalDocument;
  });

  it('injects static-flow print CSS without position:absolute or zoom:0.82', () => {
    const { mockDocument, mockWindow, target, modal, root, appendedToHead } = createMockDom();
    (globalThis as unknown as { window: unknown }).window = mockWindow;
    (globalThis as unknown as { document: unknown }).document = mockDocument;

    const ok = printHtmlElement('monks-reading-print-area', {
      title: 'Z-Reading Report',
      pageSize: 'A4',
    });

    expect(ok).toBe(true);
    expect(mockWindow.print).toHaveBeenCalledTimes(1);
    expect(appendedToHead).toHaveLength(1);

    const css = appendedToHead[0].innerHTML;
    expect(css).not.toContain('position: absolute');
    expect(css).not.toContain('zoom: 0.82');
    expect(css).toContain('position: static !important');
    expect(css).toContain('display: none !important');
    expect(css).toContain('#ffffff !important');
    expect(css).toContain('.no-truncate-print');
    expect(css).toContain('table.monks-print-table');
    expect(css).toContain('table-header-group');
    expect(css).toContain('.print\\:hidden');
    expect(css).toContain('.report-grid-5col');

    expect(target.classList.contains('monks-active-print-target')).toBe(true);
    expect(modal.classList.contains('monks-active-print-ancestor')).toBe(true);
    expect(root.classList.contains('monks-active-print-ancestor')).toBe(true);
  });

  it('does not tear down CSS at 1000ms; cleans up on afterprint or 60s fallback', () => {
    const { mockDocument, mockWindow, target, appendedToHead } = createMockDom();
    (globalThis as unknown as { window: unknown }).window = mockWindow;
    (globalThis as unknown as { document: unknown }).document = mockDocument;

    printHtmlElement('monks-reading-print-area', { title: 'Test Print', pageSize: 'A4' });

    // After 1000ms, stylesheet and classes must STILL be active (no premature teardown)
    vi.advanceTimersByTime(1000);
    expect(appendedToHead).toHaveLength(1);
    expect(target.classList.contains('monks-active-print-target')).toBe(true);

    // Firing afterprint cleans up immediately
    mockWindow.dispatchAfterPrint();
    expect(appendedToHead).toHaveLength(0);
    expect(target.classList.contains('monks-active-print-target')).toBe(false);
    expect(mockDocument.title).toBe('Original Title');
  });

  it('cleans up via 60s safety fallback if afterprint never fires', () => {
    const { mockDocument, mockWindow, target, appendedToHead } = createMockDom();
    (globalThis as unknown as { window: unknown }).window = mockWindow;
    (globalThis as unknown as { document: unknown }).document = mockDocument;

    printHtmlElement('monks-reading-print-area', { pageSize: 'A4' });
    vi.advanceTimersByTime(59_000);
    expect(appendedToHead).toHaveLength(1);

    vi.advanceTimersByTime(1_000);
    expect(appendedToHead).toHaveLength(0);
    expect(target.classList.contains('monks-active-print-target')).toBe(false);
  });
});
