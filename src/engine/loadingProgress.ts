export type DownloadPhase = 'downloading' | 'loading_parts' | 'ready';

export function formatScenePartsLoaded(loaded: number, total: number): string {
  const safeTotal = Math.max(0, Math.floor(total));
  const safeLoaded = Math.max(0, Math.min(safeTotal, Math.floor(loaded)));
  return `${safeLoaded}/${safeTotal} Parts Loaded`;
}

export function formatDownloadStatus(
  phase: DownloadPhase,
  loaded = 0,
  total = 0
): string {
  if (phase === 'downloading') {
    return '< Downloading Film >';
  }
  const safeTotal = Math.max(0, Math.floor(total));
  const safeLoaded = Math.max(0, Math.min(safeTotal, Math.floor(loaded)));
  return `< Loading Parts ${safeLoaded}/${safeTotal} >`;
}

export function splitPartBatches<T>(items: readonly T[], batchSize: number): T[][] {
  const size = Math.max(1, Math.floor(batchSize));
  const batches: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    batches.push(items.slice(i, i + size));
  }
  return batches;
}
