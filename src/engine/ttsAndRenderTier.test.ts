import assert from 'node:assert/strict';
import test from 'node:test';
import { detectRuntimeCapabilities, selectGraphicsConfig } from './runtimeTier.ts';

test('detectRuntimeCapabilities chooses webgpu only when adapter succeeds', async () => {
  const noGpu = await detectRuntimeCapabilities({});
  assert.equal(noGpu.tier, 'webgl');

  const nullAdapter = await detectRuntimeCapabilities({
    gpu: { requestAdapter: async () => null },
  });
  assert.equal(nullAdapter.tier, 'webgl');

  const validGpu = await detectRuntimeCapabilities({
    gpu: {
      requestAdapter: async () => ({ info: { vendor: 'nvidia', architecture: 'ada' } }),
    },
  });
  assert.equal(validGpu.tier, 'webgpu');
  assert.match(validGpu.adapterLabel, /nvidia/i);
});

test('selectGraphicsConfig enables high quality for WebGPU and basic mode for WebGL', () => {
  const wgpu = selectGraphicsConfig('webgpu', false);
  assert.equal(wgpu.useWebGPU, true);
  assert.equal(wgpu.usePostProcessing, true);
  assert.equal(wgpu.shadowMapSize, 1024);

  const webglBasic = selectGraphicsConfig('webgl', false);
  assert.equal(webglBasic.useWebGPU, false);
  assert.equal(webglBasic.usePostProcessing, false);
  assert.ok(webglBasic.maxDpr <= 1.0);
});
