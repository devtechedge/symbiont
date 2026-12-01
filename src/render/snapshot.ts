let source: (() => string) | null = null;

export function setSnapshotSource(fn: (() => string) | null): void {
  source = fn;
}

export function takeSnapshot(): string {
  return source ? source() : "";
}
