// Give the browser time for input and paint between build tasks.
export function breathe(): Promise<void> {
  const { scheduler } = globalThis as typeof globalThis & { scheduler?: { yield?(): Promise<void> } };
  return scheduler?.yield?.() ?? new Promise(resolve => setTimeout(resolve, 0));
}
