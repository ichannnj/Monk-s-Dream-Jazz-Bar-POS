import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { downloadBinaryFile } from '../downloadHelpers';

describe('downloadBinaryFile', () => {
  const originalWindow = globalThis.window;
  const originalDocument = globalThis.document;
  const originalURL = globalThis.URL;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    (globalThis as unknown as { window: unknown }).window = originalWindow;
    (globalThis as unknown as { document: unknown }).document = originalDocument;
    (globalThis as unknown as { URL: unknown }).URL = originalURL;
  });

  it('routes binary bytes through MonksAndroidBridge.saveAndShareBase64File on Android APK', () => {
    const saveAndShareBase64File = vi.fn().mockReturnValue(true);
    (globalThis as unknown as { window: unknown }).window = {
      MonksAndroidBridge: { saveAndShareBase64File },
    };

    const bytes = new Uint8Array([80, 75, 3, 4]); // "PK\x03\x04"
    downloadBinaryFile(
      bytes,
      'report.xlsx',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=utf-8'
    );

    expect(saveAndShareBase64File).toHaveBeenCalledTimes(1);
    expect(saveAndShareBase64File).toHaveBeenCalledWith(
      'report.xlsx',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'UEsDBA=='
    );
  });

  it('falls back to browser Blob download when MonksAndroidBridge is absent', () => {
    const click = vi.fn();
    const setAttribute = vi.fn();
    const appendChild = vi.fn();
    const removeChild = vi.fn();
    const createObjectURL = vi.fn().mockReturnValue('blob:mock-xlsx');
    const revokeObjectURL = vi.fn();

    (globalThis as unknown as { window: unknown }).window = {};
    (globalThis as unknown as { document: unknown }).document = {
      createElement: vi.fn().mockReturnValue({ href: '', setAttribute, click }),
      body: { appendChild, removeChild },
    };
    (globalThis as unknown as { URL: unknown }).URL = {
      createObjectURL,
      revokeObjectURL,
    };

    const bytes = new Uint8Array([1, 2, 3, 4]);
    downloadBinaryFile(bytes, 'sales.xlsx');

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(setAttribute).toHaveBeenCalledWith('download', 'sales.xlsx');
    expect(click).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-xlsx');
  });
});
