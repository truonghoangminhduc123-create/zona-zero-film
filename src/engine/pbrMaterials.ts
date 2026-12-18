import * as THREE from 'three';

function hash2D(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise(x: number, y: number, period: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const x0 = ((xi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y0 = ((yi % period) + period) % period;
  const y1 = (y0 + 1) % period;

  const a = hash2D(x0, y0);
  const b = hash2D(x1, y0);
  const c = hash2D(x0, y1);
  const d = hash2D(x1, y1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbmTileable(u: number, v: number, baseFreq = 6, octaves = 4): number {
  let sum = 0;
  let amp = 0.5;
  let freq = baseFreq;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * valueNoise(u * freq, v * freq, freq);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / (norm || 1);
}

/**
 * Structured PBR Material Definition Registry.
 * Defines physically grounded roughness, metalness, clearcoat, sheen, IOR, reflectivity, and envMapIntensity
 * for architectural surfaces, reflective glass, claymation characters, and props.
 */
export type PBRMaterialCategory =
  | 'glass'
  | 'glass_mirror'
  | 'brick'
  | 'concrete'
  | 'asphalt'
  | 'tile'
  | 'metal_brushed'
  | 'painted_steel'
  | 'wood'
  | 'foliage'
  | 'bark'
  | 'emissive_lamp'
  | 'clay_skin'
  | 'clay_fabric'
  | 'clay_hair'
  | 'rubber'
  | 'leather';

export interface PBRDefinition {
  id: PBRMaterialCategory;
  label: string;
  params: THREE.MeshPhysicalMaterialParameters;
}

export const PBR_MATERIAL_DEFS: Record<PBRMaterialCategory, PBRDefinition> = {
  glass: {
    id: 'glass',
    label: 'Architectural Reflective Glass',
    params: {
      color: 0xa5d8ff,
      roughness: 0.04,
      metalness: 0.14,
      transparent: true,
      opacity: 0.36,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 1.0,
      ior: 1.52,
      specularIntensity: 1.0,
      specularColor: new THREE.Color(0xe0f2fe),
      envMapIntensity: 1.9,
    },
  },
  glass_mirror: {
    id: 'glass_mirror',
    label: 'High-Reflection Shopfront & Door Glass',
    params: {
      color: 0xbae6fd,
      roughness: 0.025,
      metalness: 0.24,
      transparent: true,
      opacity: 0.42,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      reflectivity: 1.0,
      ior: 1.54,
      specularIntensity: 1.0,
      specularColor: new THREE.Color(0xffffff),
      envMapIntensity: 2.35,
    },
  },
  brick: {
    id: 'brick',
    label: 'Weathered Alley Brick',
    params: {
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.02,
      bumpScale: 0.035,
      normalScale: new THREE.Vector2(0.24, 0.24),
      envMapIntensity: 0.38,
    },
  },
  concrete: {
    id: 'concrete',
    label: 'Architectural Concrete',
    params: {
      color: 0x6e7e94,
      roughness: 0.84,
      metalness: 0.03,
      bumpScale: 0.02,
      normalScale: new THREE.Vector2(0.14, 0.14),
      envMapIntensity: 0.45,
    },
  },
  asphalt: {
    id: 'asphalt',
    label: 'Damp Night Asphalt',
    params: {
      color: 0x3b4454,
      roughness: 0.62,
      metalness: 0.06,
      clearcoat: 0.16,
      clearcoatRoughness: 0.4,
      normalScale: new THREE.Vector2(0.16, 0.16),
      envMapIntensity: 0.65,
    },
  },
  tile: {
    id: 'tile',
    label: 'Polished Interior Marble Tile',
    params: {
      color: 0xffffff,
      roughness: 0.36,
      metalness: 0.06,
      clearcoat: 0.28,
      clearcoatRoughness: 0.2,
      normalScale: new THREE.Vector2(0.14, 0.14),
      envMapIntensity: 0.72,
    },
  },
  metal_brushed: {
    id: 'metal_brushed',
    label: 'Brushed Steel & Aluminum',
    params: {
      color: 0x8b9bb0,
      roughness: 0.34,
      metalness: 0.78,
      clearcoat: 0.12,
      clearcoatRoughness: 0.28,
      normalScale: new THREE.Vector2(0.08, 0.08),
      envMapIntensity: 1.15,
    },
  },
  painted_steel: {
    id: 'painted_steel',
    label: 'Powder-Coated Industrial Steel',
    params: {
      color: 0x556780,
      roughness: 0.38,
      metalness: 0.48,
      clearcoat: 0.32,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.9,
    },
  },
  wood: {
    id: 'wood',
    label: 'Satin Stained Timber',
    params: {
      color: 0xe6d2bc,
      roughness: 0.56,
      metalness: 0.02,
      clearcoat: 0.12,
      clearcoatRoughness: 0.38,
      normalScale: new THREE.Vector2(0.12, 0.12),
      envMapIntensity: 0.45,
    },
  },
  foliage: {
    id: 'foliage',
    label: 'Matte Leaf Canopy',
    params: {
      color: 0x2f6d34,
      roughness: 0.78,
      metalness: 0.02,
      sheen: 0.22,
      sheenRoughness: 0.72,
      sheenColor: new THREE.Color(0x4ade80),
      envMapIntensity: 0.38,
    },
  },
  bark: {
    id: 'bark',
    label: 'Tree Bark',
    params: {
      color: 0x6e4f3a,
      roughness: 0.9,
      metalness: 0.02,
      bumpScale: 0.05,
      envMapIntensity: 0.35,
    },
  },
  emissive_lamp: {
    id: 'emissive_lamp',
    label: 'Warm Tungsten / Neon Lamp',
    params: {
      color: 0xfef08a,
      roughness: 0.16,
      metalness: 0.08,
      emissive: 0xfde047,
      emissiveIntensity: 1.55,
      envMapIntensity: 0.65,
    },
  },
  clay_skin: {
    id: 'clay_skin',
    label: 'Sculpted Matte Polymer Clay (Skin)',
    params: {
      color: 0xdeb396,
      roughness: 0.72,
      metalness: 0.0,
      sheen: 0.24,
      sheenRoughness: 0.8,
      sheenColor: new THREE.Color(0xfecdd3),
      clearcoat: 0.04,
      clearcoatRoughness: 0.85,
      normalScale: new THREE.Vector2(0.14, 0.14),
      envMapIntensity: 0.35,
    },
  },
  clay_fabric: {
    id: 'clay_fabric',
    label: 'Sculpted Matte Clay (Garment)',
    params: {
      color: 0x475569,
      roughness: 0.84,
      metalness: 0.0,
      sheen: 0.3,
      sheenRoughness: 0.86,
      normalScale: new THREE.Vector2(0.12, 0.12),
      envMapIntensity: 0.32,
    },
  },
  clay_hair: {
    id: 'clay_hair',
    label: 'Sculpted Matte Clay (Hair)',
    params: {
      color: 0x1e222b,
      roughness: 0.72,
      metalness: 0.02,
      sheen: 0.18,
      sheenRoughness: 0.7,
      normalScale: new THREE.Vector2(0.12, 0.12),
      envMapIntensity: 0.36,
    },
  },
  rubber: {
    id: 'rubber',
    label: 'Vulcanized Tire & Sole Rubber',
    params: {
      color: 0x1f2937,
      roughness: 0.84,
      metalness: 0.04,
      envMapIntensity: 0.32,
    },
  },
  leather: {
    id: 'leather',
    label: 'Semi-Aniline Leather',
    params: {
      color: 0x334155,
      roughness: 0.5,
      metalness: 0.03,
      clearcoat: 0.18,
      clearcoatRoughness: 0.42,
      envMapIntensity: 0.55,
    },
  },
};

export const LabPBR: Record<string, THREE.MeshPhysicalMaterialParameters> = Object.fromEntries(
  Object.entries(PBR_MATERIAL_DEFS).map(([k, v]) => [k, v.params])
);

/**
 * Converts a scalar heightfield [0..1] (size x size) into a tangent-space normal DataTexture (linear space + mipmaps).
 */
export function heightDataToNormalTexture(
  heights: Float32Array,
  size: number,
  strength = 1.0,
  repeatX = 1,
  repeatY = 1
): THREE.DataTexture {
  const rgba = new Uint8Array(size * size * 4);
  const idx = (x: number, y: number) => ((y + size) % size) * size + ((x + size) % size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = heights[idx(x - 1, y - 1)];
      const t = heights[idx(x, y - 1)];
      const tr = heights[idx(x + 1, y - 1)];
      const l = heights[idx(x - 1, y)];
      const r = heights[idx(x + 1, y)];
      const bl = heights[idx(x - 1, y + 1)];
      const b = heights[idx(x, y + 1)];
      const br = heights[idx(x + 1, y + 1)];

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dZ = 1.0;
      const invLen = 1 / Math.hypot(dX, dY, dZ);

      const o = (y * size + x) * 4;
      rgba[o] = Math.round((-dX * invLen * 0.5 + 0.5) * 255);
      rgba[o + 1] = Math.round((-dY * invLen * 0.5 + 0.5) * 255);
      rgba[o + 2] = Math.round((dZ * invLen * 0.5 + 0.5) * 255);
      rgba[o + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(rgba, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function makeLinearGrayTexture(
  values: Float32Array,
  size: number,
  repeatX = 1,
  repeatY = 1
): THREE.DataTexture {
  const rgba = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const v = Math.max(0, Math.min(255, Math.round(values[i] * 255)));
    const o = i * 4;
    rgba[o] = v;
    rgba[o + 1] = v;
    rgba[o + 2] = v;
    rgba[o + 3] = 255;
  }
  const tex = new THREE.DataTexture(rgba, size, size, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function applyTextureAnisotropy(root: THREE.Object3D, maxAniso: number) {
  const aniso = Math.max(1, Math.min(8, maxAniso));
  const texKeys = [
    'map',
    'normalMap',
    'roughnessMap',
    'metalnessMap',
    'bumpMap',
    'emissiveMap',
    'clearcoatNormalMap',
  ] as const;

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (let i = 0; i < mats.length; i++) {
      const m = mats[i] as unknown as Record<string, THREE.Texture | undefined>;
      for (let k = 0; k < texKeys.length; k++) {
        const t = m[texKeys[k]];
        if (t && t.anisotropy !== aniso) {
          t.anisotropy = aniso;
          t.needsUpdate = true;
        }
      }
    }
  });
}

export function makeNoiseBump(size = 256, contrast = 48, repeat = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = fbmTileable(x / size, y / size, 8, 3);
      const v = Math.max(0, Math.min(255, 128 + (n - 0.5) * contrast * 1.4));
      const p = (y * size + x) * 4;
      img.data[p] = v;
      img.data[p + 1] = v;
      img.data[p + 2] = v;
      img.data[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  bumpMap: THREE.CanvasTexture;
}

export function makeBrickTextures(
  baseHex = '#3a2624',
  mortarHex = '#1a1414',
  repeatX = 4,
  repeatY = 3,
  seed = Math.random() * 999
): PBRTextureSet {
  const size = 128;
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = size;
  c.height = b.height = size;
  const ctx = c.getContext('2d')!;
  const bctx = b.getContext('2d')!;
  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#202020';
  bctx.fillRect(0, 0, size, size);

  const baseCol = new THREE.Color(baseHex);
  const rows = 8;
  const cols = 4;
  const bh = size / rows;
  const bw = size / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw / 2);
    for (let col = -1; col <= cols; col++) {
      const x = col * bw + off + 3;
      const y = r * bh + 3;
      const shade = 0.86 + hash2D(col + 17 + seed, r + 31 + seed) * 0.28;
      const tint = baseCol.clone().multiplyScalar(shade);
      ctx.fillStyle = `#${tint.getHexString()}`;
      ctx.fillRect(x, y, bw - 6, bh - 6);
      const bVal = 200 + Math.round(hash2D(col + 5 + seed, r + 9 + seed) * 40);
      bctx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bctx.fillRect(x, y, bw - 6, bh - 6);
    }
  }

  const cImg = ctx.getImageData(0, 0, size, size);
  const bImg = bctx.getImageData(0, 0, size, size);
  const heights = new Float32Array(size * size);
  const roughs = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = fbmTileable(x / size + seed * 0.1, y / size + seed * 0.1, 8, 3);
      const i = y * size + x;
      const p = i * 4;
      const grain = (n - 0.5) * 18;
      cImg.data[p] = Math.max(0, Math.min(255, cImg.data[p] + grain));
      cImg.data[p + 1] = Math.max(0, Math.min(255, cImg.data[p + 1] + grain));
      cImg.data[p + 2] = Math.max(0, Math.min(255, cImg.data[p + 2] + grain));
      const baseH = bImg.data[p] / 255;
      heights[i] = Math.max(0, Math.min(1, baseH * 0.85 + n * 0.15));
      roughs[i] = baseH < 0.3 ? 0.96 : 0.82 + n * 0.14;
    }
  }
  ctx.putImageData(cImg, 0, 0);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.colorSpace = THREE.NoColorSpace;
  [map, bumpMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
  });

  const normalMap = heightDataToNormalTexture(heights, size, 0.38, repeatX, repeatY);
  const roughnessMap = makeLinearGrayTexture(roughs, size, repeatX, repeatY);
  return { map, normalMap, roughnessMap, bumpMap };
}

export function makeTileTextures(
  baseHex = '#1e2530',
  groutHex = '#0b0f17',
  repeat = 6,
  seed = Math.random() * 999
): PBRTextureSet {
  const size = 128;
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = size;
  c.height = b.height = size;
  const ctx = c.getContext('2d')!;
  const bctx = b.getContext('2d')!;
  const baseCol = new THREE.Color(baseHex);

  const step = 32;
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const shade = 0.93 + hash2D(tx + 3 + seed, ty + 11 + seed) * 0.14;
      const col = baseCol.clone().multiplyScalar(shade);
      ctx.fillStyle = `#${col.getHexString()}`;
      ctx.fillRect(tx * step, ty * step, step, step);
    }
  }
  bctx.fillStyle = '#ebebeb';
  bctx.fillRect(0, 0, size, size);

  const cImg = ctx.getImageData(0, 0, size, size);
  const heights = new Float32Array(size * size);
  const roughs = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size + seed * 0.05;
      const v = y / size + seed * 0.05;
      const n = fbmTileable(u, v, 4, 3);
      const vein = Math.pow(Math.abs(Math.sin((u * 2.0 + v * 1.5 + n * 1.4) * Math.PI)), 7);
      const i = y * size + x;
      const p = i * 4;
      const highlight = vein * 10 + (n - 0.5) * 6;
      cImg.data[p] = Math.max(0, Math.min(255, cImg.data[p] + highlight));
      cImg.data[p + 1] = Math.max(0, Math.min(255, cImg.data[p + 1] + highlight));
      cImg.data[p + 2] = Math.max(0, Math.min(255, cImg.data[p + 2] + highlight + 2));

      const gx = x % step;
      const gy = y % step;
      const isGrout = gx < 3 || gx >= step - 2 || gy < 3 || gy >= step - 2;
      if (isGrout) {
        heights[i] = 0.2;
        roughs[i] = 0.92;
      } else {
        heights[i] = 0.9 + n * 0.05;
        roughs[i] = 0.28 + n * 0.14;
      }
    }
  }
  ctx.putImageData(cImg, 0, 0);

  ctx.strokeStyle = groutHex;
  ctx.lineWidth = 4;
  bctx.strokeStyle = '#252525';
  bctx.lineWidth = 5;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
    bctx.beginPath();
    bctx.moveTo(i, 0);
    bctx.lineTo(i, size);
    bctx.stroke();
    bctx.beginPath();
    bctx.moveTo(0, i);
    bctx.lineTo(size, i);
    bctx.stroke();
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.colorSpace = THREE.NoColorSpace;
  [map, bumpMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
  });

  const normalMap = heightDataToNormalTexture(heights, size, 0.25, repeat, repeat);
  const roughnessMap = makeLinearGrayTexture(roughs, size, repeat, repeat);
  return { map, normalMap, roughnessMap, bumpMap };
}

export function makeAsphaltTextures(repeat = 8, seed = Math.random() * 999): PBRTextureSet {
  const size = 128;
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = size;
  c.height = b.height = size;
  const ctx = c.getContext('2d')!;
  const bctx = b.getContext('2d')!;
  const cImg = ctx.createImageData(size, size);
  const bImg = bctx.createImageData(size, size);
  const heights = new Float32Array(size * size);
  const roughs = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size + seed * 0.12;
      const v = y / size + seed * 0.15;
      const puddleNoise = fbmTileable(u, v, 3, 3);
      const aggregate = fbmTileable(u, v, 12, 3);
      const isWet = puddleNoise > 0.56;
      const wetFactor = isWet ? Math.min(1, (puddleNoise - 0.56) * 4.2) : 0;

      const i = y * size + x;
      const p = i * 4;
      const baseLum = 58 + aggregate * 26;
      const lum = baseLum * (1 - wetFactor * 0.28);
      cImg.data[p] = Math.round(lum * 0.92);
      cImg.data[p + 1] = Math.round(lum * 0.98);
      cImg.data[p + 2] = Math.round(lum * 1.12);
      cImg.data[p + 3] = 255;

      const h = aggregate * (1 - wetFactor * 0.82);
      heights[i] = h;
      roughs[i] = 0.84 * (1 - wetFactor) + 0.18 * wetFactor;

      const bv = Math.round(80 + h * 150);
      bImg.data[p] = bv;
      bImg.data[p + 1] = bv;
      bImg.data[p + 2] = bv;
      bImg.data[p + 3] = 255;
    }
  }
  ctx.putImageData(cImg, 0, 0);
  bctx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.colorSpace = THREE.NoColorSpace;
  [map, bumpMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
  });
  return {
    map,
    normalMap: heightDataToNormalTexture(heights, size, 0.22, repeat, repeat),
    roughnessMap: makeLinearGrayTexture(roughs, size, repeat, repeat),
    bumpMap,
  };
}

export function makeConcreteTextures(baseHex = '#2b3445', repeat = 4, seed = Math.random() * 999): PBRTextureSet {
  const size = 128;
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = size;
  c.height = b.height = size;
  const ctx = c.getContext('2d')!;
  const bctx = b.getContext('2d')!;
  const baseCol = new THREE.Color(baseHex);
  const cImg = ctx.createImageData(size, size);
  const bImg = bctx.createImageData(size, size);
  const heights = new Float32Array(size * size);
  const roughs = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size + seed * 0.08;
      const v = y / size + seed * 0.09;
      const macro = fbmTileable(u, v, 3, 3);
      const micro = fbmTileable(u, v, 8, 2);
      const shade = 0.88 + macro * 0.2 + (micro - 0.5) * 0.06;
      const i = y * size + x;
      const p = i * 4;
      cImg.data[p] = Math.min(255, Math.round(baseCol.r * 255 * shade));
      cImg.data[p + 1] = Math.min(255, Math.round(baseCol.g * 255 * shade));
      cImg.data[p + 2] = Math.min(255, Math.round(baseCol.b * 255 * shade));
      cImg.data[p + 3] = 255;

      const h = macro * 0.65 + micro * 0.35;
      heights[i] = h;
      roughs[i] = 0.8 + macro * 0.14;
      const bv = Math.round(h * 220);
      bImg.data[p] = bv;
      bImg.data[p + 1] = bv;
      bImg.data[p + 2] = bv;
      bImg.data[p + 3] = 255;
    }
  }
  ctx.putImageData(cImg, 0, 0);
  bctx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.colorSpace = THREE.NoColorSpace;
  [map, bumpMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
  });
  return {
    map,
    normalMap: heightDataToNormalTexture(heights, size, 0.2, repeat, repeat),
    roughnessMap: makeLinearGrayTexture(roughs, size, repeat, repeat),
    bumpMap,
  };
}

export function makeWoodTextures(baseHex = '#6e4a30', repeatX = 2, repeatY = 2, seed = Math.random() * 999): PBRTextureSet {
  const size = 128;
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = size;
  c.height = b.height = size;
  const ctx = c.getContext('2d')!;
  const bctx = b.getContext('2d')!;
  const baseCol = new THREE.Color(baseHex);
  const cImg = ctx.createImageData(size, size);
  const bImg = bctx.createImageData(size, size);
  const heights = new Float32Array(size * size);
  const roughs = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size + seed * 0.07;
      const v = y / size + seed * 0.06;
      const warp = fbmTileable(u, v, 3, 3) * 0.28;
      const grain = fbmTileable(u * 3, v, 4, 2);
      const tone = 0.86 + grain * 0.18 + warp * 0.12;

      const i = y * size + x;
      const p = i * 4;
      cImg.data[p] = Math.min(255, Math.round(baseCol.r * 255 * tone));
      cImg.data[p + 1] = Math.min(255, Math.round(baseCol.g * 255 * tone));
      cImg.data[p + 2] = Math.min(255, Math.round(baseCol.b * 255 * tone));
      cImg.data[p + 3] = 255;

      const h = 0.55 + grain * 0.25 + warp * 0.2;
      heights[i] = h;
      roughs[i] = 0.52 + (1 - grain) * 0.18;
      const bv = Math.round(h * 220);
      bImg.data[p] = bv;
      bImg.data[p + 1] = bv;
      bImg.data[p + 2] = bv;
      bImg.data[p + 3] = 255;
    }
  }
  ctx.putImageData(cImg, 0, 0);
  bctx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.colorSpace = THREE.NoColorSpace;
  [map, bumpMap].forEach((t) => {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
  });
  return {
    map,
    normalMap: heightDataToNormalTexture(heights, size, 0.16, repeatX, repeatY),
    roughnessMap: makeLinearGrayTexture(roughs, size, repeatX, repeatY),
    bumpMap,
  };
}

export function makeFabricTextures(repeatX = 4, repeatY = 4): {
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
} {
  const size = 64;
  const heights = new Float32Array(size * size);
  const roughs = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = fbmTileable(x / size, y / size, 6, 3);
      const i = y * size + x;
      heights[i] = n;
      roughs[i] = 0.86 + (1 - n) * 0.1;
    }
  }
  return {
    normalMap: heightDataToNormalTexture(heights, size, 0.12, repeatX, repeatY),
    roughnessMap: makeLinearGrayTexture(roughs, size, repeatX, repeatY),
  };
}

export function makeBrushedMetalTextures(repeatX = 2, repeatY = 2): {
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
} {
  const size = 64;
  const heights = new Float32Array(size * size);
  const roughs = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = fbmTileable(x / size, y / size, 4, 2);
      const i = y * size + x;
      heights[i] = v;
      roughs[i] = 0.3 + v * 0.14;
    }
  }
  return {
    normalMap: heightDataToNormalTexture(heights, size, 0.08, repeatX, repeatY),
    roughnessMap: makeLinearGrayTexture(roughs, size, repeatX, repeatY),
  };
}

export function makeSkinDetailTextures(): {
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
} {
  const size = 64;
  const heights = new Float32Array(size * size);
  const roughs = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = fbmTileable(x / size, y / size, 5, 3);
      const i = y * size + x;
      heights[i] = n;
      roughs[i] = 0.68 + n * 0.12;
    }
  }
  return {
    normalMap: heightDataToNormalTexture(heights, size, 0.12, 3, 3),
    roughnessMap: makeLinearGrayTexture(roughs, size, 3, 3),
  };
}

export function makeHairStrandTextures(): {
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
} {
  const size = 64;
  const heights = new Float32Array(size * size);
  const roughs = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n = fbmTileable(x / size, y / size, 5, 2);
      const i = y * size + x;
      heights[i] = n;
      roughs[i] = 0.72 + n * 0.12;
    }
  }
  return {
    normalMap: heightDataToNormalTexture(heights, size, 0.12, 2, 1),
    roughnessMap: makeLinearGrayTexture(roughs, size, 2, 1),
  };
}

export function makeWindowGridTexture(wallHex = '#111827', litHex = '#fb923c'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 256, 512);
  for (let y = 14; y < 492; y += 26) {
    for (let x = 14; x < 238; x += 30) {
      const lit = (x * 11 + y * 7) % 9 < 3;
      ctx.fillStyle = lit ? litHex : '#1e293b';
      ctx.fillRect(x, y, 18, 16);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Rich Equirectangular Night-City Reflection Map so reflective glass windows, doors,
 * car windshields & puddles show crisp city horizon, neon & moon specular reflections
 * without blowing out matte concrete or clay characters.
 */
export function makeEnvMap(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#142442');
  g.addColorStop(0.32, '#244270');
  g.addColorStop(0.49, '#4b73a6');
  g.addColorStop(0.52, '#5a4a58');
  g.addColorStop(0.72, '#223047');
  g.addColorStop(1.0, '#101828');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Skyline silhouette & distinct lit neon/window strips for crisp glass reflections
  ctx.fillStyle = '#090e1a';
  for (let bx = 0; bx < w; bx += 14) {
    const bh = 16 + ((bx * 17) % 24);
    ctx.fillRect(bx, 64 - bh, 11, bh);
    ctx.fillStyle = (bx / 14) % 3 === 0 ? 'rgba(56,189,248,0.65)' : 'rgba(251,191,36,0.58)';
    for (let wy = 64 - bh + 4; wy < 60; wy += 6) {
      if ((wy + bx) % 5 < 2) ctx.fillRect(bx + 2, wy, 6, 3);
    }
    ctx.fillStyle = '#090e1a';
  }

  // Distinct streetlamp & moon specular reflection discs
  const hotspots = [
    { x: 48, y: 37, r: 9, c0: 'rgba(226,232,240,0.9)', c1: 'rgba(147,197,253,0)' },
    { x: 90, y: 66, r: 12, c0: 'rgba(251,191,36,0.75)', c1: 'rgba(251,191,36,0)' },
    { x: 160, y: 64, r: 13, c0: 'rgba(56,189,248,0.7)', c1: 'rgba(56,189,248,0)' },
    { x: 215, y: 67, r: 11, c0: 'rgba(249,115,22,0.65)', c1: 'rgba(249,115,22,0)' },
  ];
  hotspots.forEach((spot) => {
    const rg = ctx.createRadialGradient(spot.x, spot.y, 1, spot.x, spot.y, spot.r);
    rg.addColorStop(0, spot.c0);
    rg.addColorStop(1, spot.c1);
    ctx.fillStyle = rg;
    ctx.fillRect(spot.x - spot.r, spot.y - spot.r, spot.r * 2, spot.r * 2);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let _sharedBrushed: { normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture } | null = null;
let _sharedWood: PBRTextureSet | null = null;
let _sharedFabric: { normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture } | null = null;

const _labMatCache = new Map<string, THREE.MeshStandardMaterial>();
const _clayMatCache = new Map<string, THREE.MeshStandardMaterial>();
const _carPaintCache = new Map<string, THREE.MeshStandardMaterial>();
const _fabricMatCache = new Map<string, THREE.MeshStandardMaterial>();
const _leatherMatCache = new Map<number, THREE.MeshStandardMaterial>();

// Physical material categories get clearcoat / sheen / IOR / reflectivity support.
const PHYSICAL_LAB_TYPES = new Set<string>([
  'glass',
  'glass_mirror',
  'asphalt',
  'tile',
  'metal_brushed',
  'painted_steel',
  'wood',
  'foliage',
  'leather',
  'clay_skin',
  'clay_fabric',
  'clay_hair',
]);

function getSharedBrushed() {
  if (!_sharedBrushed) _sharedBrushed = makeBrushedMetalTextures(2, 2);
  return _sharedBrushed;
}
function getSharedWood() {
  if (!_sharedWood) _sharedWood = makeWoodTextures('#a87a56', 2, 2);
  return _sharedWood;
}
function getSharedFabric() {
  if (!_sharedFabric) _sharedFabric = makeFabricTextures(4, 4);
  return _sharedFabric;
}

export function createLabMaterial(
  type: PBRMaterialCategory | string,
  overrides: THREE.MeshPhysicalMaterialParameters = {}
): THREE.MeshStandardMaterial {
  const def = PBR_MATERIAL_DEFS[type as PBRMaterialCategory] || PBR_MATERIAL_DEFS.concrete;
  const spec = def.params;
  const cacheKey = `${type}|${String(overrides.color ?? '')}|${String(overrides.opacity ?? '')}|${String(overrides.side ?? '')}|${String(overrides.emissive ?? '')}|${String(overrides.emissiveIntensity ?? '')}|${overrides.map?.uuid ?? ''}|${overrides.normalMap?.uuid ?? ''}`;
  const cached = _labMatCache.get(cacheKey);
  if (cached) return cached;

  const extra: THREE.MeshPhysicalMaterialParameters = {};
  if (type === 'metal_brushed' && !overrides.normalMap) {
    const b = getSharedBrushed();
    extra.normalMap = b.normalMap;
    extra.roughnessMap = b.roughnessMap;
  } else if (type === 'wood' && !overrides.map) {
    const w = getSharedWood();
    extra.map = w.map;
    extra.normalMap = w.normalMap;
    extra.roughnessMap = w.roughnessMap;
  }

  let mat: THREE.MeshStandardMaterial;
  if (PHYSICAL_LAB_TYPES.has(type)) {
    mat = new THREE.MeshPhysicalMaterial({ ...spec, ...extra, ...overrides });
  } else {
    const merged = { ...spec, ...extra, ...overrides };
    const {
      clearcoat: _cc,
      clearcoatRoughness: _ccr,
      reflectivity: _ref,
      ior: _ior,
      specularIntensity: _si,
      specularColor: _sc,
      sheen: _sh,
      sheenRoughness: _shr,
      sheenColor: _shc,
      ...stdParams
    } = merged;
    mat = new THREE.MeshStandardMaterial(stdParams);
  }
  _labMatCache.set(cacheKey, mat);
  return mat;
}

export function makeClayMaterial(
  kind: 'skin' | 'fabric' | 'hair',
  colorHex: number,
  maps?: { normalMap?: THREE.DataTexture; roughnessMap?: THREE.DataTexture }
): THREE.MeshStandardMaterial {
  const key = `${kind}|${colorHex}|${maps?.normalMap?.uuid ?? ''}|${maps?.roughnessMap?.uuid ?? ''}`;
  const cached = _clayMatCache.get(key);
  if (cached) return cached;
  const baseDef =
    kind === 'skin'
      ? PBR_MATERIAL_DEFS.clay_skin.params
      : kind === 'hair'
        ? PBR_MATERIAL_DEFS.clay_hair.params
        : PBR_MATERIAL_DEFS.clay_fabric.params;

  // Physical material unlocks soft cloth/skin sheen and a subtle polymer clearcoat for filmic highlights.
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: baseDef.roughness,
    metalness: baseDef.metalness,
    envMapIntensity: (baseDef.envMapIntensity ?? 0.35) * 1.35,
    normalScale: baseDef.normalScale,
    sheen: kind === 'skin' ? 0.55 : kind === 'fabric' ? 0.7 : 0.4,
    sheenRoughness: baseDef.sheenRoughness ?? 0.75,
    sheenColor: new THREE.Color(kind === 'skin' ? 0xffd7c2 : kind === 'fabric' ? 0xbfd4ff : 0x8fa3c8),
    clearcoat: kind === 'skin' ? 0.12 : kind === 'hair' ? 0.22 : 0.05,
    clearcoatRoughness: kind === 'hair' ? 0.42 : 0.72,
    ior: kind === 'skin' ? 1.4 : 1.45,
    ...(maps?.normalMap ? { normalMap: maps.normalMap } : {}),
    ...(maps?.roughnessMap ? { roughnessMap: maps.roughnessMap } : {}),
  });
  _clayMatCache.set(key, mat as unknown as THREE.MeshStandardMaterial);
  return mat as unknown as THREE.MeshStandardMaterial;
}

export function makeCarPaintMaterial(
  colorHex: number,
  roughness = 0.24,
  metalness = 0.62
): THREE.MeshStandardMaterial {
  const key = `${colorHex}|${roughness}|${metalness}`;
  const cached = _carPaintCache.get(key);
  if (cached) return cached;
  // Glossy automotive clearcoat over metallic base paint.
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: Math.max(0.14, roughness * 0.85),
    metalness,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.35,
  });
  _carPaintCache.set(key, mat as unknown as THREE.MeshStandardMaterial);
  return mat as unknown as THREE.MeshStandardMaterial;
}

export function makeFabricPhysicalMaterial(
  colorHex: number,
  roughness = 0.86,
  extra: THREE.MeshStandardMaterialParameters = {}
): THREE.MeshStandardMaterial {
  const key = `${colorHex}|${roughness}|${String(extra.polygonOffset ?? '')}|${String(extra.polygonOffsetFactor ?? '')}`;
  const cached = _fabricMatCache.get(key);
  if (cached) return cached;
  const f = getSharedFabric();
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness,
    metalness: 0.0,
    envMapIntensity: 0.44,
    normalScale: PBR_MATERIAL_DEFS.clay_fabric.params.normalScale,
    normalMap: f.normalMap,
    roughnessMap: f.roughnessMap,
    sheen: 0.65,
    sheenRoughness: 0.82,
    sheenColor: new THREE.Color(0xc7d7ff),
    ...extra,
  });
  _fabricMatCache.set(key, mat as unknown as THREE.MeshStandardMaterial);
  return mat as unknown as THREE.MeshStandardMaterial;
}

export function makeLeatherPhysicalMaterial(colorHex: number): THREE.MeshStandardMaterial {
  const cached = _leatherMatCache.get(colorHex);
  if (cached) return cached;
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.44,
    metalness: 0.06,
    envMapIntensity: 0.75,
    clearcoat: 0.25,
    clearcoatRoughness: 0.4,
    sheen: 0.3,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0xd6c4a8),
  });
  _leatherMatCache.set(colorHex, mat as unknown as THREE.MeshStandardMaterial);
  return mat as unknown as THREE.MeshStandardMaterial;
}

export function makeSkyDome(topHex: string, midHex: string, botHex: string): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0.0, topHex);
  g.addColorStop(0.46, midHex);
  g.addColorStop(0.82, botHex);
  g.addColorStop(1.0, botHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.SphereGeometry(125, 20, 12),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })
  );
}

export function makeMoon(
  x: number,
  y: number,
  z: number,
  radius = 3.2,
  colorHex = 0xe2e8f0,
  haloHex = 0x93c5fd
): THREE.Group {
  const grp = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = 'rgba(100,116,139,0.34)';
  [
    [70, 90, 28],
    [150, 75, 20],
    [115, 165, 34],
    [185, 145, 16],
    [65, 175, 14],
    [195, 72, 12],
    [95, 58, 15],
  ].forEach(([cx, cy, r]) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  });
  const moonTex = new THREE.CanvasTexture(c);
  moonTex.colorSpace = THREE.SRGBColorSpace;
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 32, 32),
    new THREE.MeshBasicMaterial({ map: moonTex, color: colorHex, fog: false })
  );
  grp.add(moon);

  const hc = document.createElement('canvas');
  hc.width = 128;
  hc.height = 128;
  const hctx = hc.getContext('2d')!;
  const hg = hctx.createRadialGradient(64, 64, 8, 64, 64, 64);
  hg.addColorStop(0, 'rgba(226,232,240,0.68)');
  hg.addColorStop(0.38, 'rgba(147,197,253,0.24)');
  hg.addColorStop(1, 'rgba(0,0,0,0)');
  hctx.fillStyle = hg;
  hctx.fillRect(0, 0, 128, 128);
  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(hc),
      color: haloHex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      fog: false,
      depthWrite: false,
    })
  );
  halo.scale.set(radius * 6.8, radius * 6.8, 1);
  grp.add(halo);
  grp.position.set(x, y, z);
  return grp;
}

export function makeStarfield(count = 260): THREE.Points {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const th = Math.random() * Math.PI * 2;
    const ph = Math.random() * Math.PI * 0.44;
    const r = 112;
    pos[i * 3] = Math.sin(ph) * Math.cos(th) * r;
    pos[i * 3 + 1] = Math.cos(ph) * r;
    pos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      color: 0xe2e8f0,
      size: 0.45,
      transparent: true,
      opacity: 0.85,
      fog: false,
      depthWrite: false,
    })
  );
}

let _aoTex: THREE.CanvasTexture | null = null;
function getAOTexture(): THREE.CanvasTexture {
  if (_aoTex) return _aoTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,0.72)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.3)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  _aoTex = new THREE.CanvasTexture(c);
  return _aoTex;
}

export function makeAOBlob(rx = 0.55, rz = 0.55, opacity = 0.65): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(rx * 2, rz * 2),
    new THREE.MeshBasicMaterial({
      map: getAOTexture(),
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.014;
  return m;
}

export function makeVolumetricCone(
  colorHex: number,
  _topR = 0.2,
  botR = 2.4,
  height = 5.2,
  opacity = 0.09
): THREE.Mesh {
  const geo = new THREE.ConeGeometry(botR, height, 28, 1, true);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = -height / 2;
  return mesh;
}

export function makeParticleField(
  count = 160,
  colorHex = 0xfdba74,
  spreadX = 16,
  spreadY = 6,
  spreadZ = 16,
  size = 0.08,
  mode = 'dust'
): THREE.Points {
  const pos = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spreadX;
    pos[i * 3 + 1] = Math.random() * spreadY;
    pos[i * 3 + 2] = (Math.random() - 0.5) * spreadZ;
    seeds[i] = Math.random() * 100;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: colorHex,
    size,
    transparent: true,
    opacity: mode === 'ember' ? 0.85 : 0.45,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.userData = { mode, spreadX, spreadY, spreadZ, seeds };
  return pts;
}

interface ShelterBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
}

function buildShelterBounds(colliders?: THREE.Object3D[] | null): ShelterBounds[] {
  if (!colliders || !colliders.length) return [];
  const box = new THREE.Box3();
  const out: ShelterBounds[] = [];
  for (let i = 0; i < colliders.length; i++) {
    colliders[i].updateMatrixWorld(true);
    box.setFromObject(colliders[i]);
    out.push({
      minX: box.min.x,
      maxX: box.max.x,
      minZ: box.min.z,
      maxZ: box.max.z,
      maxY: box.max.y,
    });
  }
  return out;
}

export function isPointSheltered(
  x: number,
  y: number,
  z: number,
  colliders?: THREE.Object3D[] | ShelterBounds[] | null
): boolean {
  if (!colliders || !colliders.length) return false;
  const first = colliders[0] as unknown as ShelterBounds;
  if (typeof first.minX === 'number') {
    const boxes = colliders as ShelterBounds[];
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && y <= b.maxY && y >= b.maxY - 12) {
        return true;
      }
    }
    return false;
  }
  return false;
}

const _windMat4 = new THREE.Matrix4();
const _windPos = new THREE.Vector3();
const _windQuat = new THREE.Quaternion();
const _windShowScale = new THREE.Vector3(1, 1, 1);
const _windHideScale = new THREE.Vector3(0, 0, 0);

interface WindStreakData {
  sx: number;
  sy: number;
  sz: number;
  speed: number;
  phase: number;
}

export function makeWindField(
  count = 90,
  spreadX = 28,
  spreadY = 7,
  spreadZ = 24,
  yOffset = 0,
  colliders: THREE.Object3D[] = []
): THREE.Group {
  const group = new THREE.Group();
  const streakGeo = new THREE.BoxGeometry(0.95, 0.018, 0.018);
  const streakMat = new THREE.MeshBasicMaterial({
    color: 0xcbd5e1,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const inst = new THREE.InstancedMesh(streakGeo, streakMat, count);
  inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  inst.frustumCulled = false;

  const streaks: WindStreakData[] = [];
  const shelterBoxes = buildShelterBounds(colliders);

  for (let i = 0; i < count; i++) {
    const sx = (Math.random() - 0.5) * spreadX;
    const sy = yOffset + 0.3 + Math.random() * spreadY;
    const sz = (Math.random() - 0.5) * spreadZ;
    streaks.push({ sx, sy, sz, speed: 7.5 + Math.random() * 5.0, phase: Math.random() * 6.28 });
    _windPos.set(sx, sy, sz);
    const sheltered = isPointSheltered(sx, sy, sz, shelterBoxes);
    _windMat4.compose(_windPos, _windQuat, sheltered ? _windHideScale : _windShowScale);
    inst.setMatrixAt(i, _windMat4);
  }
  inst.instanceMatrix.needsUpdate = true;
  group.add(inst);
  group.userData = { inst, streaks, spreadX, spreadY, spreadZ, yOffset, shelterBoxes };
  return group;
}

export function updateWindField(windGroup: THREE.Group, dt: number, time: number) {
  const d = windGroup.userData;
  if (!d || !d.inst || !d.streaks) return;
  const inst = d.inst as THREE.InstancedMesh;
  const streaks = d.streaks as WindStreakData[];
  const shelterBoxes = d.shelterBoxes as ShelterBounds[];
  const halfX = d.spreadX * 0.5;

  for (let i = 0; i < streaks.length; i++) {
    const s = streaks[i];
    s.sx += s.speed * dt;
    s.sy += Math.sin(time * 3 + s.phase) * dt * 0.35;
    if (s.sx > halfX) {
      s.sx = -halfX;
      s.sy = d.yOffset + 0.3 + Math.random() * d.spreadY;
      s.sz = (Math.random() - 0.5) * d.spreadZ;
    }
    const sheltered = isPointSheltered(s.sx, s.sy, s.sz, shelterBoxes);
    _windPos.set(s.sx, s.sy, s.sz);
    _windMat4.compose(_windPos, _windQuat, sheltered ? _windHideScale : _windShowScale);
    inst.setMatrixAt(i, _windMat4);
  }
  inst.instanceMatrix.needsUpdate = true;
}

export function updateParticleField(pts: THREE.Points, dt: number, time: number) {
  const d = pts.userData;
  if (!d || !d.mode) return;
  const attr = pts.geometry.attributes.position as THREE.BufferAttribute;
  const arr = attr.array as Float32Array;
  const n = arr.length / 3;
  if (d.colliders && !d.shelterBoxes) {
    d.shelterBoxes = buildShelterBounds(d.colliders);
  }
  const shelterBoxes = (d.shelterBoxes as ShelterBounds[] | undefined) || null;
  for (let i = 0; i < n; i++) {
    const ix = i * 3;
    const iy = ix + 1;
    const iz = ix + 2;
    const s = d.seeds[i];
    if (d.mode === 'ember') {
      arr[iy] += dt * (0.9 + (s % 0.8));
      arr[ix] += Math.sin(time * 2.1 + s) * dt * 0.45;
      arr[iz] += Math.cos(time * 1.7 + s) * dt * 0.35;
      if (arr[iy] > d.spreadY) arr[iy] = 0.1;
    } else if (d.mode === 'rain') {
      arr[iy] -= dt * 6.5;
      arr[ix] -= dt * 0.8;
      if (arr[iy] < 0 || (shelterBoxes && i % 4 === 0 && isPointSheltered(arr[ix], arr[iy], arr[iz], shelterBoxes))) {
        arr[iy] = d.spreadY;
        arr[ix] = (Math.random() - 0.5) * d.spreadX;
      }
    } else {
      arr[iy] += Math.sin(time * 1.2 + s) * dt * 0.18;
      arr[ix] += Math.cos(time * 0.8 + s) * dt * 0.14;
    }
  }
  attr.needsUpdate = true;
}

export function makeTerrain(
  size = 180,
  yBase = -0.15,
  flatRadius = 26,
  colorHex = 0x111824,
  bumpMap: THREE.Texture | null = null
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(size, size, 32, 32);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    let h = 0;
    if (r > flatRadius) {
      const blend = Math.min(1, (r - flatRadius) / 28);
      const n = Math.sin(x * 0.065) * Math.cos(z * 0.065) * 4.5 + Math.sin(x * 0.14 + z * 0.11) * 2.1 + 1.8;
      h = n * blend * blend;
    }
    pos.setY(i, yBase + h);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.88,
    metalness: 0.08,
    bumpMap,
    bumpScale: 0.03,
  });
  const m = new THREE.Mesh(geo, mat);
  m.receiveShadow = true;
  return m;
}

let _cloudTex: THREE.CanvasTexture | null = null;
function getCloudTexture(): THREE.CanvasTexture {
  if (_cloudTex) return _cloudTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
  g.addColorStop(0, 'rgba(148,163,184,0.34)');
  g.addColorStop(0.5, 'rgba(71,85,105,0.16)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  _cloudTex = new THREE.CanvasTexture(c);
  return _cloudTex;
}

export function makeClouds(count = 26, yBase = 24, spread = 120): THREE.Group {
  const grp = new THREE.Group();
  const tex = getCloudTexture();
  const clouds: THREE.Sprite[] = [];
  for (let i = 0; i < count; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tex,
        color: 0x64748b,
        transparent: true,
        opacity: 0.45 + Math.random() * 0.25,
        depthWrite: false,
        fog: false,
      })
    );
    const w = 18 + Math.random() * 22;
    sp.scale.set(w, w * 0.42, 1);
    sp.position.set((Math.random() - 0.5) * spread, yBase + (Math.random() - 0.5) * 7, (Math.random() - 0.5) * spread);
    sp.userData = { speed: 0.6 + Math.random() * 0.9, spread };
    grp.add(sp);
    clouds.push(sp);
  }
  grp.userData = { clouds };
  return grp;
}

export function updateClouds(cloudGroup: THREE.Group, dt: number) {
  const d = cloudGroup.userData;
  if (!d || !d.clouds) return;
  for (let i = 0; i < d.clouds.length; i++) {
    const sp = d.clouds[i] as THREE.Sprite;
    sp.position.x += sp.userData.speed * dt;
    if (sp.position.x > sp.userData.spread * 0.55) sp.position.x = -sp.userData.spread * 0.55;
  }
}
