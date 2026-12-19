// No home screen widgets on web.
export async function renderFillImage(_photoUri: string, _itemId: string, _pct: number): Promise<string | null> {
  return null;
}

export function cleanFillImages(_keep: Set<string>): void {}
