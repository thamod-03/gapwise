/**
 * Hands a file to the person: the share sheet on phones, where "Save to Files" is, and a
 * download elsewhere. Resolves to false if they closed the share sheet.
 *
 * Call it straight from a tap, because browsers block sharing otherwise.
 */
export async function saveFile(file: File): Promise<boolean> {
  const onPhone = window.matchMedia('(pointer: coarse)').matches;
  if (onPhone && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false;
      throw error;
    }
  }

  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  // Give the browser time to read the file first.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}
