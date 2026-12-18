import * as THREE from 'three';
import {
  createLabMaterial,
  makeClayMaterial,
  makeFabricTextures,
  makeSkinDetailTextures,
} from './pbrMaterials';
import type { CharacterOptions } from './types';

export const BONE_NAMES = [
  'Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head',
  'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand',
  'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
  'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase',
  'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase',
] as const;

interface TubeRing {
  x: number;
  y: number;
  z: number;
  rx: number;
  rz: number;
  b0: number;
  b1: number;
  w0: number;
  w1: number;
  frontBoost?: number;
  backBoost?: number;
}

interface MeshAccumulator {
  positions: number[];
  normals: number[];
  uvs: number[];
  skinIndices: number[];
  skinWeights: number[];
  groupIndices: number[][];
}

let _sharedSkinMaps: { normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture } | null = null;
let _sharedClothMaps: { normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture } | null = null;

function getSharedSkinMaps() {
  if (!_sharedSkinMaps) _sharedSkinMaps = makeSkinDetailTextures();
  return _sharedSkinMaps;
}

function getSharedClothMaps() {
  if (!_sharedClothMaps) _sharedClothMaps = makeFabricTextures(14, 14);
  return _sharedClothMaps;
}

export function createBoneProfile(scale = 1.0, broad = false, female = false) {
  const bones: Record<string, THREE.Bone> = {};
  const make = (name: string, parent: THREE.Bone | null, x: number, y: number, z: number) => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x * scale, y * scale, z * scale);
    if (parent) parent.add(b);
    bones[name] = b;
    return b;
  };

  const sw = broad ? 0.215 : female ? 0.165 : 0.188;
  const hw = female ? 0.088 : 0.095;

  const hips = make('Hips', null, 0, 0.90, 0);
  const spine = make('Spine', hips, 0, 0.11, 0);
  const spine1 = make('Spine1', spine, 0, 0.14, 0);
  const spine2 = make('Spine2', spine1, 0, 0.15, 0);
  const neck = make('Neck', spine2, 0, 0.148, 0);
  make('Head', neck, 0, 0.052, 0);

  const lSh = make('LeftShoulder', spine2, 0.06, 0.085, 0);
  const lArm = make('LeftArm', lSh, sw - 0.06, -0.025, 0);
  const lFore = make('LeftForeArm', lArm, 0, -0.21, 0);
  make('LeftHand', lFore, 0, -0.23, 0);

  const rSh = make('RightShoulder', spine2, -0.06, 0.085, 0);
  const rArm = make('RightArm', rSh, -(sw - 0.06), -0.025, 0);
  const rFore = make('RightForeArm', rArm, 0, -0.21, 0);
  make('RightHand', rFore, 0, -0.23, 0);

  const lUp = make('LeftUpLeg', hips, hw, -0.03, 0);
  const lLeg = make('LeftLeg', lUp, 0, -0.43, 0);
  const lFoot = make('LeftFoot', lLeg, 0, -0.39, 0);
  make('LeftToeBase', lFoot, 0, -0.04, 0.11);

  const rUp = make('RightUpLeg', hips, -hw, -0.03, 0);
  const rLeg = make('RightLeg', rUp, 0, -0.43, 0);
  const rFoot = make('RightFoot', rLeg, 0, -0.39, 0);
  make('RightToeBase', rFoot, 0, -0.04, 0.11);

  hips.updateMatrixWorld(true);
  const boneList = BONE_NAMES.map((n) => bones[n]);
  const skeleton = new THREE.Skeleton(boneList);
  return { bones, boneList, skeleton };
}

function appendSkinnedTube(
  acc: MeshAccumulator,
  rings: TubeRing[],
  radialSegs: number,
  matGroup: number,
  capEnds = false
) {
  const baseIdx = acc.positions.length / 3;
  const gArr = acc.groupIndices[matGroup];
  const minY = rings[0]?.y ?? 0;
  const maxY = rings[rings.length - 1]?.y ?? 1;
  const spanY = Math.max(0.05, Math.abs(maxY - minY));

  for (let r = 0; r < rings.length; r++) {
    const ring = rings[r];
    const vCoord = Math.abs(ring.y - minY) / spanY;
    for (let s = 0; s < radialSegs; s++) {
      const theta = (s / radialSegs) * Math.PI * 2;
      const nx = Math.cos(theta);
      const nz = Math.sin(theta);

      let rzMod = ring.rz;
      if (nz > 0 && ring.frontBoost) rzMod += ring.frontBoost * nz;
      if (nz < 0 && ring.backBoost) rzMod += ring.backBoost * (-nz);

      const px = ring.x + nx * ring.rx;
      const py = ring.y;
      const pz = ring.z + nz * rzMod;

      // Seamless mirrored cylindrical U eliminates texture stretch across welded radial wrap
      const uCoord = Math.abs(Math.sin(theta * 0.5)) * 2.0;

      acc.positions.push(px, py, pz);
      acc.normals.push(nx, 0, nz);
      acc.uvs.push(uCoord, vCoord);
      acc.skinIndices.push(ring.b0, ring.b1, 0, 0);
      acc.skinWeights.push(ring.w0, ring.w1, 0, 0);
    }
  }

  for (let r = 0; r < rings.length - 1; r++) {
    for (let s = 0; s < radialSegs; s++) {
      const nextS = (s + 1) % radialSegs;
      const a = baseIdx + r * radialSegs + s;
      const b = baseIdx + (r + 1) * radialSegs + s;
      const cIdx = baseIdx + r * radialSegs + nextS;
      const d = baseIdx + (r + 1) * radialSegs + nextS;
      gArr.push(a, b, cIdx, cIdx, b, d);
    }
  }

  if (capEnds && rings.length >= 2) {
    const botRing = rings[0];
    const botCenterIdx = acc.positions.length / 3;
    acc.positions.push(botRing.x, botRing.y, botRing.z);
    acc.normals.push(0, -1, 0);
    acc.uvs.push(0.5, 0);
    acc.skinIndices.push(botRing.b0, botRing.b1, 0, 0);
    acc.skinWeights.push(botRing.w0, botRing.w1, 0, 0);
    for (let s = 0; s < radialSegs; s++) {
      const nextS = (s + 1) % radialSegs;
      gArr.push(botCenterIdx, baseIdx + nextS, baseIdx + s);
    }

    const topRing = rings[rings.length - 1];
    const topBase = baseIdx + (rings.length - 1) * radialSegs;
    const topCenterIdx = acc.positions.length / 3;
    acc.positions.push(topRing.x, topRing.y, topRing.z);
    acc.normals.push(0, 1, 0);
    acc.uvs.push(0.5, 1);
    acc.skinIndices.push(topRing.b0, topRing.b1, 0, 0);
    acc.skinWeights.push(topRing.w0, topRing.w1, 0, 0);
    for (let s = 0; s < radialSegs; s++) {
      const nextS = (s + 1) % radialSegs;
      gArr.push(topCenterIdx, topBase + s, topBase + nextS);
    }
  }
}

function appendSkinnedSphere(
  acc: MeshAccumulator,
  cx: number,
  cy: number,
  cz: number,
  rx: number,
  ry: number,
  rz: number,
  b0: number,
  b1: number,
  w0: number,
  w1: number,
  matGroup: number,
  segs = 14
) {
  const g = new THREE.SphereGeometry(1, segs, Math.max(8, Math.floor(segs * 0.75)));
  const pos = g.attributes.position;
  const norm = g.attributes.normal;
  const uv = g.attributes.uv;
  const idx = g.index!;
  const base = acc.positions.length / 3;
  const gArr = acc.groupIndices[matGroup];

  for (let i = 0; i < pos.count; i++) {
    acc.positions.push(pos.getX(i) * rx + cx, pos.getY(i) * ry + cy, pos.getZ(i) * rz + cz);
    acc.normals.push(norm.getX(i), norm.getY(i), norm.getZ(i));
    acc.uvs.push(uv.getX(i), uv.getY(i));
    acc.skinIndices.push(b0, b1, 0, 0);
    acc.skinWeights.push(w0, w1, 0, 0);
  }
  for (let i = 0; i < idx.count; i++) {
    gArr.push(base + idx.getX(i));
  }
  g.dispose();
}

function appendSkinnedBox(
  acc: MeshAccumulator,
  cx: number,
  cy: number,
  cz: number,
  sx: number,
  sy: number,
  sz: number,
  b0: number,
  b1: number,
  w0: number,
  w1: number,
  matGroup: number
) {
  const g = new THREE.BoxGeometry(sx, sy, sz);
  const pos = g.attributes.position;
  const norm = g.attributes.normal;
  const uv = g.attributes.uv;
  const idx = g.index!;
  const base = acc.positions.length / 3;
  const gArr = acc.groupIndices[matGroup];

  for (let i = 0; i < pos.count; i++) {
    acc.positions.push(pos.getX(i) + cx, pos.getY(i) + cy, pos.getZ(i) + cz);
    acc.normals.push(norm.getX(i), norm.getY(i), norm.getZ(i));
    acc.uvs.push(uv.getX(i), uv.getY(i));
    acc.skinIndices.push(b0, b1, 0, 0);
    acc.skinWeights.push(w0, w1, 0, 0);
  }
  for (let i = 0; i < idx.count; i++) {
    gArr.push(base + idx.getX(i));
  }
  g.dispose();
}

export function buildSkinnedHumanMesh(opts: CharacterOptions) {
  const scale = opts.scale || 1.0;
  const broad = !!opts.broad;
  const female = !!opts.female;
  const { bones, skeleton } = createBoneProfile(scale, broad, female);

  // 6 distinct PBR material slots:
  // 0 = Skin, 1 = Shirt/Jacket, 2 = Pants, 3 = Shoes/Belt, 4 = Collar/Accent/Buckle/Zipper, 5 = Rubber Sole
  const acc: MeshAccumulator = {
    positions: [],
    normals: [],
    uvs: [],
    skinIndices: [],
    skinWeights: [],
    groupIndices: [[], [], [], [], [], []],
  };

  const idxOf = (name: (typeof BONE_NAMES)[number]) => BONE_NAMES.indexOf(name);
  const s = scale;
  const sw = (broad ? 0.215 : female ? 0.165 : 0.188) * s;
  const hw = (female ? 0.088 : 0.095) * s;
  const tw = (broad ? 0.174 : female ? 0.132 : 0.148) * s;
  const td = (broad ? 0.112 : female ? 0.086 : 0.094) * s;

  const skinCol = opts.skin ?? 0xdeb396;
  const shirtCol = opts.coatColor ?? opts.shirt ?? 0x334155;
  const collarCol = opts.collarColor ?? (opts.shirt ?? shirtCol);
  const pantsCol = opts.pants ?? 0x1e293b;
  const shoesCol = opts.shoes ?? 0x111827;
  const soleCol = opts.isZombie || opts.hasCap || opts.isZ00 ? 0x090d16 : 0xe2e8f0;
  const foreMatSlot = opts.longSleeve ? 1 : 0;

  // 1. High-resolution Anatomically Contoured Torso (Jacket/Shirt = slot 1)
  appendSkinnedTube(
    acc,
    [
      { x: 0, y: 0.900 * s, z: 0, rx: tw * (female ? 0.89 : 0.935), rz: td * 0.945, backBoost: 0.012 * s, b0: idxOf('Hips'), b1: idxOf('Spine'), w0: 0.55, w1: 0.45 },
      { x: 0, y: 0.965 * s, z: 0, rx: tw * (female ? 0.83 : 0.905), rz: td * 0.905, backBoost: 0.008 * s, b0: idxOf('Spine'), b1: idxOf('Hips'), w0: 0.72, w1: 0.28 },
      { x: 0, y: 1.045 * s, z: 0, rx: tw * (female ? 0.79 : 0.875), rz: td * 0.875, b0: idxOf('Spine'), b1: idxOf('Spine1'), w0: 0.55, w1: 0.45 },
      { x: 0, y: 1.190 * s, z: 0, rx: tw * (female ? 0.93 : 0.995), rz: td * 0.96, frontBoost: (female ? 0.022 : 0.015) * s, b0: idxOf('Spine1'), b1: idxOf('Spine2'), w0: 0.45, w1: 0.55 },
      { x: 0, y: 1.335 * s, z: 0, rx: tw * (female ? 1.01 : 1.10), rz: td * 1.02, frontBoost: 0.014 * s, backBoost: 0.01 * s, b0: idxOf('Spine2'), b1: idxOf('Spine2'), w0: 1, w1: 0 },
      { x: 0, y: 1.390 * s, z: 0, rx: tw * (female ? 0.82 : 0.90), rz: td * 0.88, b0: idxOf('Spine2'), b1: idxOf('Neck'), w0: 0.75, w1: 0.25 },
      { x: 0, y: 1.430 * s, z: 0, rx: 0.072 * s, rz: 0.070 * s, b0: idxOf('Spine2'), b1: idxOf('Neck'), w0: 0.45, w1: 0.55 },
    ],
    28,
    1,
    true
  );

  // Tailored Front Zipper / Jacket Placket Strip (slot 4)
  if (opts.coatColor !== undefined || opts.isZ00 || opts.hasCap) {
    appendSkinnedBox(acc, 0, 1.17 * s, td * 0.99 + 0.009 * s, 0.010 * s, 0.44 * s, 0.008 * s, idxOf('Spine1'), idxOf('Spine2'), 0.5, 0.5, 4);
  }

  // Sculpted Jacket Collar (slot 4) standing clearly proud of shirt shoulder opening
  appendSkinnedTube(
    acc,
    [
      { x: 0, y: 1.416 * s, z: 0, rx: 0.083 * s, rz: 0.083 * s, b0: idxOf('Spine2'), b1: idxOf('Neck'), w0: 0.5, w1: 0.5 },
      { x: 0, y: 1.440 * s, z: 0, rx: 0.078 * s, rz: 0.078 * s, b0: idxOf('Neck'), b1: idxOf('Spine2'), w0: 0.55, w1: 0.45 },
      { x: 0, y: 1.462 * s, z: 0, rx: 0.068 * s, rz: 0.068 * s, b0: idxOf('Neck'), b1: idxOf('Spine2'), w0: 0.65, w1: 0.35 },
    ],
    24,
    4,
    true
  );

  // Belt + Metallic Buckle (slot 3 & 4)
  appendSkinnedTube(
    acc,
    [
      { x: 0, y: 0.875 * s, z: 0, rx: tw * (female ? 0.93 : 0.97), rz: td * 0.975, backBoost: 0.014 * s, b0: idxOf('Hips'), b1: idxOf('Hips'), w0: 1, w1: 0 },
      { x: 0, y: 0.910 * s, z: 0, rx: tw * (female ? 0.93 : 0.97), rz: td * 0.975, backBoost: 0.014 * s, b0: idxOf('Hips'), b1: idxOf('Hips'), w0: 1, w1: 0 },
    ],
    24,
    3,
    true
  );
  appendSkinnedBox(acc, 0, 0.892 * s, td * 0.985 + 0.008 * s, 0.044 * s, 0.032 * s, 0.016 * s, idxOf('Hips'), idxOf('Hips'), 1, 0, 4);

  // Pelvis / Hip Bridge (Pants = slot 2)
  appendSkinnedTube(
    acc,
    [
      { x: 0, y: 0.77 * s, z: 0, rx: tw * (female ? 1.00 : 0.98), rz: td * 0.92, backBoost: 0.014 * s, b0: idxOf('Hips'), b1: idxOf('Hips'), w0: 1, w1: 0 },
      { x: 0, y: 0.885 * s, z: 0, rx: tw * (female ? 0.91 : 0.93), rz: td * 0.91, backBoost: 0.012 * s, b0: idxOf('Hips'), b1: idxOf('Hips'), w0: 1, w1: 0 },
    ],
    24,
    2,
    true
  );

  // Natural Neck Skin Tube (slot 0)
  const neckBaseRx = (broad ? 0.061 : female ? 0.049 : 0.056) * s;
  const neckTopRx = (broad ? 0.057 : female ? 0.046 : 0.051) * s;
  appendSkinnedTube(
    acc,
    [
      { x: 0, y: 1.40 * s, z: 0, rx: neckBaseRx, rz: neckBaseRx, b0: idxOf('Neck'), b1: idxOf('Spine2'), w0: 0.7, w1: 0.3 },
      { x: 0, y: 1.475 * s, z: 0, rx: (neckBaseRx + neckTopRx) * 0.5, rz: (neckBaseRx + neckTopRx) * 0.5, b0: idxOf('Neck'), b1: idxOf('Head'), w0: 0.55, w1: 0.45 },
      { x: 0, y: 1.545 * s, z: 0.004 * s, rx: neckTopRx, rz: neckTopRx * 1.02, b0: idxOf('Head'), b1: idxOf('Neck'), w0: 0.75, w1: 0.25 },
    ],
    20,
    0,
    true
  );

  // 2. Sculpted Continuous Arms + Sleeve Cuffs + Articulated Hand
  const buildArm = (
    side: number,
    shN: (typeof BONE_NAMES)[number],
    armN: (typeof BONE_NAMES)[number],
    foreN: (typeof BONE_NAMES)[number],
    handN: (typeof BONE_NAMES)[number]
  ) => {
    const ax = side * sw;
    const bSh = idxOf(shN);
    const bAr = idxOf(armN);
    const bFo = idxOf(foreN);
    const bHa = idxOf(handN);
    const armScale = female ? 0.86 : broad ? 1.08 : 1.0;

    if (foreMatSlot === 1) {
      appendSkinnedTube(
        acc,
        [
          { x: ax * 0.62, y: 1.335 * s, z: 0, rx: 0.028 * s * armScale, rz: 0.030 * s * armScale, b0: bSh, b1: bAr, w0: 0.92, w1: 0.08 },
          { x: ax * 0.82, y: 1.335 * s, z: 0, rx: 0.044 * s * armScale, rz: 0.046 * s * armScale, b0: bSh, b1: bAr, w0: 0.62, w1: 0.38 },
          { x: ax * 0.96, y: 1.295 * s, z: 0, rx: 0.044 * s * armScale, rz: 0.045 * s * armScale, b0: bAr, b1: bSh, w0: 0.78, w1: 0.22 },
          { x: ax * 0.99, y: 1.225 * s, z: 0, rx: 0.041 * s * armScale, rz: 0.042 * s * armScale, b0: bAr, b1: bAr, w0: 1, w1: 0 },
          { x: ax, y: 1.150 * s, z: 0, rx: 0.037 * s * armScale, rz: 0.037 * s * armScale, b0: bAr, b1: bFo, w0: 0.5, w1: 0.5 },
          { x: ax, y: 1.040 * s, z: 0, rx: 0.034 * s * armScale, rz: 0.034 * s * armScale, b0: bFo, b1: bFo, w0: 1, w1: 0 },
          { x: ax, y: 0.920 * s, z: 0, rx: 0.025 * s * armScale, rz: 0.024 * s * armScale, b0: bFo, b1: bHa, w0: 0.5, w1: 0.5 },
        ],
        18,
        1,
        true
      );
      // Sleeve cuff trim ring (slot 4)
      appendSkinnedTube(
        acc,
        [
          { x: ax, y: 0.916 * s, z: 0, rx: 0.029 * s * armScale, rz: 0.028 * s * armScale, b0: bFo, b1: bHa, w0: 0.55, w1: 0.45 },
          { x: ax, y: 0.942 * s, z: 0, rx: 0.029 * s * armScale, rz: 0.028 * s * armScale, b0: bFo, b1: bHa, w0: 0.65, w1: 0.35 },
        ],
        16,
        4,
        true
      );
    } else {
      appendSkinnedTube(
        acc,
        [
          { x: ax * 0.62, y: 1.335 * s, z: 0, rx: 0.028 * s * armScale, rz: 0.030 * s * armScale, b0: bSh, b1: bAr, w0: 0.92, w1: 0.08 },
          { x: ax * 0.82, y: 1.335 * s, z: 0, rx: 0.044 * s * armScale, rz: 0.046 * s * armScale, b0: bSh, b1: bAr, w0: 0.62, w1: 0.38 },
          { x: ax * 0.96, y: 1.295 * s, z: 0, rx: 0.044 * s * armScale, rz: 0.045 * s * armScale, b0: bAr, b1: bSh, w0: 0.78, w1: 0.22 },
          { x: ax * 0.99, y: 1.225 * s, z: 0, rx: 0.042 * s * armScale, rz: 0.043 * s * armScale, b0: bAr, b1: bAr, w0: 1, w1: 0 },
          { x: ax, y: 1.155 * s, z: 0, rx: 0.041 * s * armScale, rz: 0.041 * s * armScale, b0: bAr, b1: bFo, w0: 0.6, w1: 0.4 },
        ],
        18,
        1,
        true
      );
      appendSkinnedTube(
        acc,
        [
          { x: ax, y: 1.165 * s, z: 0, rx: 0.035 * s * armScale, rz: 0.035 * s * armScale, b0: bAr, b1: bFo, w0: 0.45, w1: 0.55 },
          { x: ax, y: 1.040 * s, z: 0, rx: 0.033 * s * armScale, rz: 0.033 * s * armScale, b0: bFo, b1: bFo, w0: 1, w1: 0 },
          { x: ax, y: 0.920 * s, z: 0, rx: 0.025 * s * armScale, rz: 0.024 * s * armScale, b0: bFo, b1: bHa, w0: 0.5, w1: 0.5 },
        ],
        16,
        0,
        true
      );
    }

    // Sculpted Palm + Finger Mass + Articulated Thumb
    appendSkinnedSphere(acc, ax, 0.885 * s, 0.002 * s, 0.021 * s * armScale, 0.035 * s, 0.013 * s, bHa, bFo, 0.85, 0.15, 0, 12);
    appendSkinnedSphere(acc, ax, 0.835 * s, 0.004 * s, 0.018 * s * armScale, 0.028 * s, 0.010 * s, bHa, bHa, 1, 0, 0, 10);
    appendSkinnedSphere(acc, ax - side * 0.019 * s, 0.878 * s, 0.014 * s, 0.008 * s, 0.018 * s, 0.008 * s, bHa, bFo, 0.9, 0.1, 0, 8);
  };
  buildArm(1, 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand');
  buildArm(-1, 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand');

  // 3. Sculpted Legs + Rounded Multi-Panel Sneakers
  const buildLeg = (
    side: number,
    upN: (typeof BONE_NAMES)[number],
    legN: (typeof BONE_NAMES)[number],
    footN: (typeof BONE_NAMES)[number],
    toeN: (typeof BONE_NAMES)[number]
  ) => {
    const lx = side * hw;
    const bUp = idxOf(upN);
    const bLe = idxOf(legN);
    const bFo = idxOf(footN);
    const bTo = idxOf(toeN);
    const legScale = female ? 0.90 : broad ? 1.07 : 1.0;

    appendSkinnedTube(
      acc,
      [
        { x: lx * 0.86, y: 0.87 * s, z: 0, rx: 0.060 * s * legScale, rz: 0.064 * s * legScale, b0: idxOf('Hips'), b1: bUp, w0: 0.55, w1: 0.45 },
        { x: lx, y: 0.78 * s, z: 0.002 * s, rx: 0.064 * s * legScale, rz: 0.068 * s * legScale, b0: bUp, b1: idxOf('Hips'), w0: 0.82, w1: 0.18 },
        { x: lx, y: 0.64 * s, z: 0.004 * s, rx: 0.059 * s * legScale, rz: 0.063 * s * legScale, b0: bUp, b1: bUp, w0: 1, w1: 0 },
        { x: lx, y: 0.45 * s, z: 0.004 * s, rx: 0.048 * s * legScale, rz: 0.050 * s * legScale, b0: bUp, b1: bLe, w0: 0.5, w1: 0.5 },
        { x: lx, y: 0.30 * s, z: -0.008 * s, rx: 0.047 * s * legScale, rz: 0.052 * s * legScale, backBoost: 0.008 * s, b0: bLe, b1: bLe, w0: 1, w1: 0 },
        { x: lx, y: 0.09 * s, z: 0, rx: 0.036 * s * legScale, rz: 0.038 * s * legScale, b0: bLe, b1: bFo, w0: 0.45, w1: 0.55 },
      ],
      18,
      2,
      true
    );

    // Multi-panel Sneaker / Tactical Boot + Outsole + Collar Trim
    appendSkinnedSphere(acc, lx, 0.050 * s, -0.005 * s, 0.041 * s, 0.036 * s, 0.052 * s, bFo, bLe, 0.85, 0.15, 3, 12);
    appendSkinnedSphere(acc, lx, 0.042 * s, 0.068 * s, 0.040 * s, 0.028 * s, 0.072 * s, bFo, bTo, 0.75, 0.25, 3, 12);
    appendSkinnedSphere(acc, lx, 0.034 * s, 0.128 * s, 0.038 * s, 0.022 * s, 0.042 * s, bTo, bFo, 0.75, 0.25, 3, 10);
    // Outsole + subtle midsole toe bumper
    appendSkinnedSphere(acc, lx, 0.012 * s, 0.052 * s, 0.043 * s, 0.013 * s, 0.118 * s, bFo, bTo, 0.75, 0.25, 5, 12);
    appendSkinnedSphere(acc, lx, 0.018 * s, 0.145 * s, 0.037 * s, 0.014 * s, 0.030 * s, bTo, bFo, 0.75, 0.25, 5, 10);
  };
  buildLeg(1, 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase');
  buildLeg(-1, 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase');

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(acc.positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(acc.normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(acc.uvs, 2));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(acc.skinIndices, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(acc.skinWeights, 4));

  const flatIndices: number[] = [];
  acc.groupIndices.forEach((grp, matIdx) => {
    const start = flatIndices.length;
    for (let i = 0; i < grp.length; i++) flatIndices.push(grp[i]);
    if (grp.length > 0) {
      geo.addGroup(start, grp.length, matIdx);
    }
  });
  geo.setIndex(flatIndices);
  geo.computeVertexNormals();

  const skinMaps = getSharedSkinMaps();
  const clothMaps = getSharedClothMaps();

  const materials: THREE.Material[] = [
    makeClayMaterial('skin', skinCol, skinMaps),
    makeClayMaterial('fabric', shirtCol, clothMaps),
    makeClayMaterial('fabric', pantsCol, clothMaps),
    createLabMaterial('leather', { color: shoesCol }),
    makeClayMaterial('fabric', collarCol, clothMaps),
    createLabMaterial('rubber', { color: soleCol }),
  ];

  const skinnedMesh = new THREE.SkinnedMesh(geo, materials);
  skinnedMesh.castShadow = true;
  skinnedMesh.receiveShadow = true;
  skinnedMesh.add(bones.Hips);
  skinnedMesh.bind(skeleton);

  return { skinnedMesh, bones, skeleton };
}
