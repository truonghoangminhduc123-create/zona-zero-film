import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatDownloadStatus,
  formatScenePartsLoaded,
  splitPartBatches,
} from './loadingProgress.ts';

test('formatScenePartsLoaded clamps counts and formats exact label', () => {
  assert.equal(formatScenePartsLoaded(22, 528), '22/528 Parts Loaded');
  assert.equal(formatScenePartsLoaded(-4, 120), '0/120 Parts Loaded');
  assert.equal(formatScenePartsLoaded(999, 120), '120/120 Parts Loaded');
});

test('formatDownloadStatus outputs Downloading Film then Loading Parts xx/xxx', () => {
  assert.equal(formatDownloadStatus('downloading', 0, 100), '< Downloading Film >');
  assert.equal(formatDownloadStatus('loading_parts', 45, 240), '< Loading Parts 45/240 >');
  assert.equal(formatDownloadStatus('loading_parts', 300, 240), '< Loading Parts 240/240 >');
});

test('splitPartBatches slices parts evenly without losing items', () => {
  const items = [1, 2, 3, 4, 5, 6, 7];
  const batches = splitPartBatches(items, 3);
  assert.deepEqual(batches, [[1, 2, 3], [4, 5, 6], [7]]);
  assert.deepEqual(splitPartBatches([], 4), []);
});
