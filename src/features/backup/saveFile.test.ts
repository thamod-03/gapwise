import { afterEach, describe, expect, it, vi } from 'vitest';
import { saveFile } from './saveFile';

const file = new File(['{}'], 'backup.json');

function device({ phone, share }: { phone: boolean; share: () => Promise<void> }) {
  vi.stubGlobal('matchMedia', () => ({ matches: phone }));
  vi.stubGlobal('navigator', { canShare: () => true, share });
  const download = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockReturnValue();
  URL.createObjectURL = () => 'blob:test';
  URL.revokeObjectURL = () => {};
  return download;
}

afterEach(() => vi.restoreAllMocks());

describe('saveFile', () => {
  it('opens the share sheet on a phone', async () => {
    const share = vi.fn(() => Promise.resolve());
    const download = device({ phone: true, share });

    expect(await saveFile(file)).toBe(true);
    expect(share).toHaveBeenCalledWith({ files: [file] });
    expect(download).not.toHaveBeenCalled();
  });

  it('reports a closed share sheet, and passes on real failures', async () => {
    device({
      phone: true,
      share: () => Promise.reject(new DOMException('', 'AbortError')),
    });
    expect(await saveFile(file)).toBe(false);

    device({
      phone: true,
      share: () => Promise.reject(new DOMException('', 'NotAllowedError')),
    });
    await expect(saveFile(file)).rejects.toThrow();
  });

  it('downloads on a laptop', async () => {
    const share = vi.fn(() => Promise.resolve());
    const download = device({ phone: false, share });

    expect(await saveFile(file)).toBe(true);
    expect(download).toHaveBeenCalledOnce();
    expect(share).not.toHaveBeenCalled();
  });
});
