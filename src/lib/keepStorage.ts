/** Asks the browser not to clear saved data when the device runs low on space. */
export function keepStorage(): void {
  void navigator.storage?.persist?.().catch(() => false);
}
