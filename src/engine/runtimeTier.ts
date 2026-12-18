export type RuntimeTier = 'webgpu' | 'webgl';

export interface RuntimeCapabilities {
  tier: RuntimeTier;
  adapterLabel: string;
}

export interface GpuNavigatorLike {
  gpu?: {
    requestAdapter: (options?: { powerPreference?: 'high-performance' | 'low-power' }) => Promise<unknown | null>;
  };
}

/**
 * Resolves whether the current runtime has an active hardware/browser WebGPU adapter.
 * Falls back cleanly to 'webgl' if WebGPU is unavailable or adapter creation fails.
 */
export async function detectRuntimeCapabilities(
  nav: GpuNavigatorLike | undefined = typeof navigator !== 'undefined' ? (navigator as unknown as GpuNavigatorLike) : undefined
): Promise<RuntimeCapabilities> {
  if (!nav || !nav.gpu || typeof nav.gpu.requestAdapter !== 'function') {
    return { tier: 'webgl', adapterLabel: 'none' };
  }

  try {
    const adapter =
      (await nav.gpu.requestAdapter({ powerPreference: 'high-performance' })) ||
      (await nav.gpu.requestAdapter());
    if (!adapter) {
      return { tier: 'webgl', adapterLabel: 'no-adapter' };
    }
    const info = (adapter as { info?: { vendor?: string; architecture?: string; description?: string } }).info;
    const label = [info?.vendor, info?.architecture, info?.description].filter(Boolean).join(' ') || 'webgpu';
    return { tier: 'webgpu', adapterLabel: label };
  } catch {
    return { tier: 'webgl', adapterLabel: 'error' };
  }
}

export function selectGraphicsConfig(tier: RuntimeTier, isSoftwareGl: boolean) {
  if (tier === 'webgpu') {
    return {
      useWebGPU: true,
      usePostProcessing: true,
      shadowMapSize: 1024,
      maxDpr: 1.25,
    };
  }
  return {
    useWebGPU: false,
    usePostProcessing: false,
    shadowMapSize: isSoftwareGl ? 384 : 768,
    maxDpr: isSoftwareGl ? 0.5 : 1.0,
  };
}
