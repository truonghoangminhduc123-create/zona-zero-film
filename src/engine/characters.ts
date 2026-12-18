import * as THREE from 'three';
import { buildSkinnedHumanMesh } from './boneHumanLib';
import {
  makeClayMaterial,
  makeHairStrandTextures,
  makeSkinDetailTextures,
} from './pbrMaterials';
import { makeLabMonitorTexture } from './signTextures';
import { headProfilePoint } from './timelineUtils';
import type { CastMap, CharacterOptions, CharacterProps, CharacterRig, EyeRig } from './types';

const _charMatCache = new Map<string, THREE.MeshStandardMaterial>();

function mat(
  color: number,
  roughness = 0.65,
  metalness = 0.08,
  emissive = 0x000000,
  emissiveIntensity = 0
) {
  const key = `${color}|${roughness}|${metalness}|${emissive}|${emissiveIntensity}`;
  const cached = _charMatCache.get(key);
  if (cached) return cached;
  // Metals, leather & lacquered props get a thin physical clearcoat so they catch city lights like a real lens.
  const m: THREE.MeshStandardMaterial =
    metalness >= 0.35
      ? new THREE.MeshPhysicalMaterial({
          color,
          roughness,
          metalness,
          emissive,
          emissiveIntensity,
          clearcoat: 0.55,
          clearcoatRoughness: 0.22,
          envMapIntensity: 1.25,
        })
      : new THREE.MeshStandardMaterial({
          color,
          roughness,
          metalness,
          emissive,
          emissiveIntensity,
          envMapIntensity: 0.72,
        });
  _charMatCache.set(key, m);
  return m;
}

function cachedExtraMat(key: string, factory: () => THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  let m = _charMatCache.get(key);
  if (!m) {
    m = factory();
    _charMatCache.set(key, m);
  }
  return m;
}

function addShadow<T extends THREE.Object3D>(mesh: T): T {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

let _skinMaps: { normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture } | null = null;
let _hairMaps: { normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture } | null = null;
const _irisCache = new Map<string, THREE.CanvasTexture>();

function getSkinMaps() {
  if (!_skinMaps) _skinMaps = makeSkinDetailTextures();
  return _skinMaps;
}

function getHairMaps() {
  if (!_hairMaps) _hairMaps = makeHairStrandTextures();
  return _hairMaps;
}

function getIrisTexture(irisHex: string, glowHex?: string): THREE.CanvasTexture {
  const key = `${irisHex}_${glowHex || ''}`;
  const cached = _irisCache.get(key);
  if (cached) return cached;

  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = irisHex;
  ctx.fillRect(0, 0, size, size);

  const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 62);
  g.addColorStop(0, '#020617');
  g.addColorStop(0.32, '#090d16');
  g.addColorStop(0.38, glowHex || irisHex);
  g.addColorStop(0.78, irisHex);
  g.addColorStop(1.0, '#090d16');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Fine radial iris fibers
  ctx.strokeStyle = glowHex ? 'rgba(186,230,253,0.45)' : 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
    ctx.lineTo(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  _irisCache.set(key, tex);
  return tex;
}

function makeBeveledRoundedRect(w: number, h: number, depth: number, radius: number, bevel = 0.002): THREE.ExtrudeGeometry {
  const hw = w / 2;
  const hh = h / 2;
  const r = Math.min(radius, hw * 0.45, hh * 0.45);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  geo.center();
  return geo;
}

/**
 * Builds a high-res single-manifold sculpted human head geometry using headProfilePoint(u, v).
 */
function buildSculptedHeadGeometry(
  headR: number,
  shapeOpts: { female?: boolean; broad?: boolean; isZombie?: boolean }
): THREE.BufferGeometry {
  const uSegs = 48;
  const vSegs = 32;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    for (let iu = 0; iu < uSegs; iu++) {
      const u = (iu / uSegs) * Math.PI * 2;
      const p = headProfilePoint(u, v, headR, shapeOpts);
      positions.push(p.x, p.y, p.z);
      uvs.push(Math.abs(Math.sin(u * 0.5)), v);
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const nextU = (iu + 1) % uSegs;
      const a = iv * uSegs + iu;
      const b = (iv + 1) * uSegs + iu;
      const c = iv * uSegs + nextU;
      const d = (iv + 1) * uSegs + nextU;
      indices.push(a, c, b, c, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a high-res conformal hair skull cap derived directly from the head surface coordinates.
 */
function buildConformalHairCapGeometry(
  headR: number,
  shapeOpts: { female?: boolean; broad?: boolean; isZombie?: boolean },
  style: string
): THREE.BufferGeometry {
  const uSegs = 48;
  const vSegs = 20;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const getMinV = (u: number): number => {
    const cosU = Math.cos(u);
    const sinU = Math.abs(Math.sin(u));
    if (cosU >= 0) {
      const sideDip = Math.pow(sinU, 1.8) * 0.18;
      const browWave = style === 'ragged' ? Math.sin(u * 9) * 0.03 : 0;
      return 0.69 - sideDip + browWave;
    } else {
      const backDrop = Math.pow(-cosU, 0.8) * 0.36;
      return Math.max(0.16, 0.51 - backDrop);
    }
  };

  for (let iv = 0; iv <= vSegs; iv++) {
    const t = iv / vSegs;
    for (let iu = 0; iu < uSegs; iu++) {
      const u = (iu / uSegs) * Math.PI * 2;
      const minV = getMinV(u);
      const v = minV + t * (1.0 - minV);
      const p = headProfilePoint(u, v, headR, shapeOpts);

      const edgeFade = Math.sin(Math.min(1, t * 2.2) * Math.PI * 0.5);
      const volume = style === 'bob' ? 0.15 : style === 'spiky' ? 0.14 : 0.11;
      const offset = headR * (0.035 + volume * edgeFade);
      const crownCenterY = headR * 1.05;
      const dx = p.x;
      const dy = p.y - crownCenterY;
      const dz = p.z;
      const len = Math.hypot(dx, dy, dz) || 1;
      positions.push(p.x + (dx / len) * offset, p.y + (dy / len) * offset * 0.9, p.z + (dz / len) * offset);
      uvs.push(Math.abs(Math.sin(u * 0.5)) * 2, t);
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const nextU = (iu + 1) % uSegs;
      const a = iv * uSegs + iu;
      const b = (iv + 1) * uSegs + iu;
      const c = iv * uSegs + nextU;
      const d = (iv + 1) * uSegs + nextU;
      indices.push(a, c, b, c, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sleek curved back-hair drape for longHair characters.
 */
function buildBackHairDrapeGeometry(
  headR: number,
  shapeOpts: { female?: boolean; broad?: boolean; isZombie?: boolean },
  scale: number
): THREE.BufferGeometry {
  const uSegs = 28;
  const vSegs = 16;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const uStart = Math.PI * 0.38;
  const uEnd = Math.PI * 1.62;
  const topY = headR * 1.18;
  const botY = -0.075 * scale;

  for (let iv = 0; iv <= vSegs; iv++) {
    const t = iv / vSegs;
    const y = THREE.MathUtils.lerp(topY, botY, t);
    const flare = Math.sin(t * Math.PI * 0.78) * 0.028 * scale - t * 0.018 * scale;

    for (let iu = 0; iu <= uSegs; iu++) {
      const fu = iu / uSegs;
      const u = THREE.MathUtils.lerp(uStart, uEnd, fu);
      const sideTaper = Math.sin(fu * Math.PI);
      const baseP = headProfilePoint(u, 0.56, headR, shapeOpts);

      const x = baseP.x * (1.08 + 0.09 * t * sideTaper);
      const z = baseP.z * (1.08 + 0.05 * t) - flare - 0.012 * scale;
      const yAdj = y + (1 - sideTaper) * 0.055 * scale * t;
      positions.push(x, yAdj, z);
      uvs.push(fu * 2, t);
    }
  }

  const stride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = (iv + 1) * stride + iu;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, b, c, c, b, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Silky tapered hair lock tubes hugging the cranium surface.
 */
function createHairLockMesh(
  points: THREE.Vector3[],
  radius: number,
  material: THREE.Material
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points);
  const segs = 14;
  const radSegs = 9;
  const geo = new THREE.TubeGeometry(curve, segs, radius, radSegs, false);

  const pos = geo.attributes.position;
  const ringCount = segs + 1;
  const vertsPerRing = radSegs + 1;
  const tmp = new THREE.Vector3();
  const center = new THREE.Vector3();
  for (let r = 0; r < ringCount; r++) {
    const t = r / segs;
    const taper = Math.sin(Math.min(1, t * 1.45) * Math.PI * 0.5) * (1 - t * 0.88);
    curve.getPointAt(t, center);
    for (let s = 0; s < vertsPerRing; s++) {
      const idx = r * vertsPerRing + s;
      tmp.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(Math.max(0.06, taper)).add(center);
      pos.setXYZ(idx, tmp.x, tmp.y, tmp.z);
    }
  }
  geo.computeVertexNormals();
  return addShadow(new THREE.Mesh(geo, material));
}

function createTacticalCap(
  headR: number,
  shapeOpts: { female?: boolean; broad?: boolean; isZombie?: boolean },
  scale: number
): THREE.Group {
  const grp = new THREE.Group();
  const capMat = mat(0x0f172a, 0.62, 0.14);

  const rimV = (u: number) => {
    const backness = Math.max(0, -Math.cos(u));
    return 0.61 - backness * 0.15;
  };

  const uSegs = 40;
  const vSegs = 16;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let iv = 0; iv <= vSegs; iv++) {
    const t = iv / vSegs;
    for (let iu = 0; iu < uSegs; iu++) {
      const u = (iu / uSegs) * Math.PI * 2;
      const v0 = rimV(u);
      const v = v0 + t * (1.0 - v0);
      const p = headProfilePoint(u, v, headR, shapeOpts);
      const len = Math.hypot(p.x, p.y - headR, p.z) || 1;
      const off = headR * (0.06 + 0.055 * Math.sin(Math.min(1, t * 2.0) * Math.PI * 0.5));
      pos.push(p.x + (p.x / len) * off, p.y + ((p.y - headR) / len) * off, p.z + (p.z / len) * off);
    }
  }
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const nu = (iu + 1) % uSegs;
      const a = iv * uSegs + iu;
      const b = (iv + 1) * uSegs + iu;
      const c = iv * uSegs + nu;
      const d = (iv + 1) * uSegs + nu;
      idx.push(a, c, b, c, d, b);
    }
  }
  const capGeo = new THREE.BufferGeometry();
  capGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  capGeo.setIndex(idx);
  capGeo.computeVertexNormals();
  grp.add(addShadow(new THREE.Mesh(capGeo, capMat)));

  const bandPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 28; i++) {
    const u = (i / 28) * Math.PI * 2;
    const p = headProfilePoint(u, rimV(u) + 0.035, headR * 1.075, shapeOpts);
    bandPts.push(new THREE.Vector3(p.x, p.y, p.z));
  }
  const bandMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bandPts, true), 32, 0.0048 * scale, 8, true),
    mat(0x1e293b, 0.55, 0.25)
  );
  grp.add(bandMesh);

  const badgeP = headProfilePoint(0, 0.74, headR * 1.115, shapeOpts);
  const emblem = new THREE.Mesh(
    makeBeveledRoundedRect(0.026 * scale, 0.028 * scale, 0.006 * scale, 0.006 * scale, 0.0015 * scale),
    mat(0xfde047, 0.22, 0.88)
  );
  emblem.position.set(badgeP.x, badgeP.y, badgeP.z);
  grp.add(emblem);

  const visorGeo = new THREE.CylinderGeometry(headR * 0.96, headR * 1.08, 0.012 * scale, 28, 1, false, -Math.PI * 0.36, Math.PI * 0.72);
  const visor = addShadow(
    new THREE.Mesh(
      visorGeo,
      mat(0x020617, 0.3, 0.2)
    )
  );
  const frontHairP = headProfilePoint(0, 0.615, headR, shapeOpts);
  visor.scale.set(0.95, 1, 1.12);
  visor.position.set(0, frontHairP.y - 0.006 * scale, frontHairP.z * 0.34);
  visor.rotation.x = 0.16;
  grp.add(visor);

  return grp;
}

function attachHeadToBone(headBone: THREE.Bone, opts: CharacterOptions) {
  const scale = opts.scale || 1.0;
  const isZombie = !!opts.isZombie;
  const isZ00 = !!opts.isZ00;
  const female = !!opts.female;
  const broad = !!opts.broad;
  const shapeOpts = { female, broad, isZombie };

  const skinMaps = getSkinMaps();
  const hairMaps = getHairMaps();

  const skinMat = makeClayMaterial('skin', opts.skin || 0xdeb396, skinMaps);

  const hairCol = opts.hair || 0x171717;
  const hairMat = makeClayMaterial('hair', hairCol, hairMaps);

  const headR = 0.114 * scale;

  // 1. High-resolution Single-Manifold Sculpted Head
  const headGeo = buildSculptedHeadGeometry(headR, shapeOpts);
  const headMesh = addShadow(new THREE.Mesh(headGeo, skinMat));
  headBone.add(headMesh);

  // 2. Sculpted Nose Bridge + Compact Rounded Tip + Subtle Nostrils
  const noseTop = headProfilePoint(0, 0.515, headR, shapeOpts);
  const noseMid = headProfilePoint(0, 0.448, headR, shapeOpts);
  const noseTip = headProfilePoint(0, 0.405, headR, shapeOpts);
  const noseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, noseTop.y, noseTop.z - 0.002 * scale),
    new THREE.Vector3(0, noseMid.y, noseMid.z + 0.0065 * scale),
    new THREE.Vector3(0, noseTip.y, noseTip.z + 0.009 * scale),
    new THREE.Vector3(0, noseTip.y - 0.0035 * scale, noseTip.z + 0.0015 * scale),
  ]);
  const noseMesh = new THREE.Mesh(new THREE.TubeGeometry(noseCurve, 10, 0.0056 * scale, 10, false), skinMat);
  const noseBall = new THREE.Mesh(new THREE.SphereGeometry(0.0072 * scale, 12, 10), skinMat);
  noseBall.scale.set(1.06, 0.85, 0.92);
  noseBall.position.set(0, noseTip.y - 0.0005 * scale, noseTip.z + 0.0075 * scale);
  headBone.add(noseMesh, noseBall);

  [-1, 1].forEach((side) => {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.0044 * scale, 8, 8), skinMat);
    nostril.scale.set(0.88, 0.72, 0.88);
    nostril.position.set(side * 0.0062 * scale, noseTip.y - 0.0015 * scale, noseTip.z + 0.005 * scale);
    headBone.add(nostril);
  });

  // 3. Contoured Ears with Outer Helix & Inner Rim
  const earInnerMat = mat(isZombie ? 0x5c6858 : 0xc08a6d, 0.65, 0.02);
  [-1, 1].forEach((side) => {
    const earP = headProfilePoint(side * 1.48, 0.46, headR, shapeOpts);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.022 * scale, 12, 12), skinMat);
    ear.scale.set(0.36, 1.15, 0.68);
    ear.position.set(earP.x + side * 0.004 * scale, earP.y, earP.z - 0.005 * scale);
    ear.rotation.y = side * -0.25;
    const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.013 * scale, 8, 8), earInnerMat);
    earInner.scale.set(0.25, 0.95, 0.55);
    earInner.position.set(earP.x + side * 0.0075 * scale, earP.y, earP.z - 0.004 * scale);
    earInner.rotation.y = side * -0.25;
    headBone.add(ear, earInner);
  });

  // 4. Conformal Hair / Cap / Z-00 Cybernetic Shell
  const hairStyle = opts.hairStyle || (opts.hasCap ? 'cap' : isZ00 ? 'cyber' : opts.longHair ? 'bob' : isZombie ? 'ragged' : 'swept');

  if (hairStyle === 'cap') {
    headBone.add(addShadow(new THREE.Mesh(buildConformalHairCapGeometry(headR * 0.96, shapeOpts, 'swept'), hairMat)));
    headBone.add(createTacticalCap(headR, shapeOpts, scale));
  } else if (hairStyle === 'cyber') {
    const helmetMat = mat(0x090d16, 0.24, 0.78);
    headBone.add(addShadow(new THREE.Mesh(buildConformalHairCapGeometry(headR, shapeOpts, 'swept'), helmetMat)));

    const vPos: number[] = [];
    const vIdx: number[] = [];
    const vuSegs = 28;
    for (let r = 0; r <= 1; r++) {
      const v = r === 0 ? 0.495 : 0.575;
      for (let i = 0; i <= vuSegs; i++) {
        const u = -0.82 + (i / vuSegs) * 1.64;
        const p = headProfilePoint(u, v, headR * 1.07, shapeOpts);
        vPos.push(p.x, p.y, p.z + 0.008 * scale);
      }
    }
    const vStride = vuSegs + 1;
    for (let i = 0; i < vuSegs; i++) {
      const a = i;
      const b = vStride + i;
      const c = i + 1;
      const d = vStride + i + 1;
      vIdx.push(a, c, b, c, d, b);
    }
    const visorGeo = new THREE.BufferGeometry();
    visorGeo.setAttribute('position', new THREE.Float32BufferAttribute(vPos, 3));
    visorGeo.setIndex(vIdx);
    visorGeo.computeVertexNormals();
    const visor = new THREE.Mesh(
      visorGeo,
      cachedExtraMat(
        'z00_visor',
        () =>
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x38bdf8,
            emissiveIntensity: 3.4,
            roughness: 0.1,
            metalness: 0.35,
            side: THREE.DoubleSide,
          })
      )
    );

    const nodeP = headProfilePoint(0, 0.74, headR * 1.11, shapeOpts);
    const node = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016 * scale, 0.016 * scale, 0.016 * scale, 16),
      mat(0x7dd3fc, 0.15, 0.5, 0x38bdf8, 2.8)
    );
    node.rotation.x = Math.PI / 2;
    node.position.set(nodeP.x, nodeP.y, nodeP.z);

    [-1, 1].forEach((side) => {
      const podP = headProfilePoint(side * 1.48, 0.50, headR * 1.08, shapeOpts);
      const pod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022 * scale, 0.022 * scale, 0.016 * scale, 16),
        mat(0x0ea5e9, 0.25, 0.6, 0x38bdf8, 1.8)
      );
      pod.rotation.z = Math.PI / 2;
      pod.position.set(podP.x, podP.y, podP.z);
      headBone.add(pod);
    });
    headBone.add(visor, node);
  } else {
    headBone.add(addShadow(new THREE.Mesh(buildConformalHairCapGeometry(headR, shapeOpts, hairStyle), hairMat)));

    if (hairStyle === 'bob') {
      const drapeMat = hairMat.clone();
      drapeMat.side = THREE.DoubleSide;
      headBone.add(addShadow(new THREE.Mesh(buildBackHairDrapeGeometry(headR, shapeOpts, scale), drapeMat)));

      [-1, 1].forEach((side) => {
        const p0 = headProfilePoint(side * 0.22, 0.78, headR * 1.08, shapeOpts);
        const p1 = headProfilePoint(side * 0.56, 0.68, headR * 1.09, shapeOpts);
        const p2 = headProfilePoint(side * 0.88, 0.54, headR * 1.07, shapeOpts);
        const p3 = headProfilePoint(side * 1.14, 0.36, headR * 1.06, shapeOpts);
        headBone.add(
          createHairLockMesh(
            [
              new THREE.Vector3(p0.x, p0.y, p0.z),
              new THREE.Vector3(p1.x, p1.y, p1.z),
              new THREE.Vector3(p2.x, p2.y, p2.z),
              new THREE.Vector3(p3.x, p3.y, p3.z),
            ],
            0.017 * scale,
            hairMat
          )
        );
      });

      const clipP = headProfilePoint(0.68, 0.66, headR * 1.12, shapeOpts);
      const clip = new THREE.Mesh(
        makeBeveledRoundedRect(0.008 * scale, 0.007 * scale, 0.026 * scale, 0.002 * scale, 0.001 * scale),
        mat(0x2dd4bf, 0.2, 0.75)
      );
      clip.position.set(clipP.x, clipP.y, clipP.z);
      clip.rotation.y = 0.6;
      headBone.add(clip);
    } else if (hairStyle === 'spiky') {
      const offsets = [-0.48, -0.26, -0.04, 0.18, 0.40, 0.58];
      offsets.forEach((uBase, idx) => {
        const pRoot = headProfilePoint(uBase * 0.6, 0.84, headR * 1.07, shapeOpts);
        const pMid = headProfilePoint(uBase * 0.85, 0.74, headR * 1.17, shapeOpts);
        const pTip = headProfilePoint(uBase + 0.08, 0.62, headR * 1.13, shapeOpts);
        headBone.add(
          createHairLockMesh(
            [
              new THREE.Vector3(pRoot.x, pRoot.y, pRoot.z),
              new THREE.Vector3(pMid.x, pMid.y + 0.012 * scale, pMid.z + 0.012 * scale),
              new THREE.Vector3(pTip.x, pTip.y + 0.005 * scale, pTip.z + 0.014 * scale),
            ],
            (0.018 - (idx % 2) * 0.003) * scale,
            hairMat
          )
        );
      });
    } else if (hairStyle === 'ragged') {
      [-0.5, -0.15, 0.22, 0.55].forEach((uBase, idx) => {
        const pRoot = headProfilePoint(uBase, 0.76, headR * 1.06, shapeOpts);
        const pMid = headProfilePoint(uBase + 0.06, 0.65, headR * 1.11, shapeOpts);
        const pTip = headProfilePoint(uBase + (idx % 2 ? 0.14 : -0.10), 0.53, headR * 1.06, shapeOpts);
        headBone.add(
          createHairLockMesh(
            [
              new THREE.Vector3(pRoot.x, pRoot.y, pRoot.z),
              new THREE.Vector3(pMid.x, pMid.y, pMid.z),
              new THREE.Vector3(pTip.x, pTip.y, pTip.z),
            ],
            0.013 * scale,
            hairMat
          )
        );
      });
    } else {
      [-0.48, -0.28, -0.08, 0.12, 0.32, 0.50].forEach((uBase, idx) => {
        const pRoot = headProfilePoint(uBase - 0.14, 0.80, headR * 1.08, shapeOpts);
        const pMid = headProfilePoint(uBase + 0.05, 0.70, headR * 1.13, shapeOpts);
        const pTip = headProfilePoint(uBase + 0.24, 0.62 - (idx === 2 ? 0.02 : 0), headR * 1.09, shapeOpts);
        headBone.add(
          createHairLockMesh(
            [
              new THREE.Vector3(pRoot.x, pRoot.y, pRoot.z),
              new THREE.Vector3(pMid.x, pMid.y, pMid.z + 0.006 * scale),
              new THREE.Vector3(pTip.x, pTip.y, pTip.z + 0.004 * scale),
            ],
            0.0165 * scale,
            hairMat
          )
        );
      });
    }
  }

  // 5. Detailed Eyes with Radial Iris Texture, Glossy Cornea & Delicate Eyelashes
  const irisHex = isZ00 ? '#38bdf8' : isZombie ? '#dc2626' : '#332218';
  const irisGlowHex = isZ00 ? '#7dd3fc' : isZombie ? '#f87171' : undefined;
  const irisTex = getIrisTexture(irisHex, irisGlowHex);

  const eyeEmissive = isZ00 ? 0x38bdf8 : isZombie ? 0xdc2626 : 0x000000;
  const eyeEmissiveInt = isZ00 ? 3.2 : isZombie ? 1.4 : 0;
  const eyeKind = isZ00 ? 'z00' : isZombie ? 'zombie' : 'human';
  const pupilMat = cachedExtraMat(
    `pupil_${eyeKind}`,
    () =>
      new THREE.MeshStandardMaterial({
        map: irisTex,
        color: 0xffffff,
        roughness: 0.16,
        metalness: 0.02,
        emissive: eyeEmissive,
        emissiveIntensity: eyeEmissiveInt,
      })
  );
  const scleraMat = mat(
    isZ00 ? 0x0ea5e9 : isZombie ? 0xcbd5e1 : 0xf1f5f9,
    0.36,
    0.0,
    eyeEmissive,
    isZ00 ? 1.8 : 0
  );
  const catchMat = cachedExtraMat(
    'eye_catch',
    () => new THREE.MeshBasicMaterial({ color: 0xffffff }) as unknown as THREE.MeshStandardMaterial
  );
  const lidMat = makeClayMaterial('skin', isZombie ? 0x5c6858 : (opts.skin || 0xdeb396), skinMaps);
  const lashMat = mat(0x090d16, 0.75, 0.02);

  const makeEye = (side: number): EyeRig => {
    const eg = new THREE.Group();
    const eyeP = headProfilePoint(side * 0.33, 0.532, headR, shapeOpts);
    eg.position.set(eyeP.x, eyeP.y, eyeP.z - 0.001 * scale);
    eg.rotation.y = side * 0.13;

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.0124 * scale, 16, 12), scleraMat);
    sclera.scale.set(1.04, 0.78, 0.54);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0072 * scale, 14, 12), pupilMat);
    pupil.position.z = 0.0042 * scale;
    pupil.rotation.y = -Math.PI / 2;

    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.0020 * scale, 8, 8), catchMat);
    catchlight.position.set(0.0022 * scale, 0.0022 * scale, 0.0104 * scale);

    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0134 * scale, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      lidMat
    );
    lid.scale.set(1.06, 0.82, 0.6);
    lid.rotation.x = -0.62;

    const lashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.011 * scale, 0.003 * scale, 0.0068 * scale),
      new THREE.Vector3(0, 0.0078 * scale, 0.0098 * scale),
      new THREE.Vector3(0.011 * scale, 0.003 * scale, 0.0068 * scale),
    ]);
    const lash = new THREE.Mesh(new THREE.TubeGeometry(lashCurve, 8, 0.0012 * scale, 5, false), lashMat);

    eg.add(sclera, pupil, catchlight, lid, lash);
    headBone.add(eg);
    return { group: eg, pupil, lid };
  };

  const eyeL = makeEye(1);
  const eyeR = makeEye(-1);

  // 6. Locally Centered Curved Eyebrows (pivot around each eyebrow's own center so rotation never collides at glabella)
  const makeBrow = (side: number): THREE.Mesh => {
    const cP = headProfilePoint(side * 0.34, 0.605, headR * 1.01, shapeOpts);
    const bPts = [0.22, 0.34, 0.46].map((u) => {
      const p = headProfilePoint(side * u, 0.605, headR * 1.01, shapeOpts);
      return new THREE.Vector3(p.x - cP.x, p.y - cP.y, p.z - cP.z);
    });
    const browGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bPts), 10, 0.0034 * scale, 8, false);
    const mesh = new THREE.Mesh(browGeo, hairMat);
    mesh.position.set(cP.x, cP.y, cP.z + 0.002 * scale);
    mesh.userData.baseY = cP.y;
    headBone.add(mesh);
    return mesh;
  };
  const browL = makeBrow(1);
  const browR = makeBrow(-1);

  // 7. Contoured Sculpted Matte Clay Lips
  const mPts = [-0.18, -0.08, 0, 0.08, 0.18].map((u) => {
    const p = headProfilePoint(u, 0.292, headR * 1.006, shapeOpts);
    return new THREE.Vector3(p.x, p.y + (Math.abs(u) < 0.05 ? 0.0008 : 0) * scale, p.z + 0.0018 * scale);
  });
  const mouth = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(mPts), 12, 0.0032 * scale, 8, false),
    makeClayMaterial('skin', isZombie ? 0x450a0a : female ? 0xa85552 : 0x8c5548, skinMaps)
  );
  headBone.add(mouth);

  return { eyeL, eyeR, browL, browR, mouth };
}

function createVoxelProp(type: 'phone' | 'tablet' | 'radio'): THREE.Group {
  const g = new THREE.Group();
  const titanium = mat(0x0f172a, 0.28, 0.72);
  if (type === 'phone') {
    const body = new THREE.Mesh(makeBeveledRoundedRect(0.062, 0.118, 0.008, 0.008, 0.0015), titanium);
    const scr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.054, 0.102),
      mat(0x38bdf8, 0.08, 0.05, 0x38bdf8, 1.25)
    );
    scr.position.z = 0.0062;
    const camBump = new THREE.Mesh(makeBeveledRoundedRect(0.022, 0.022, 0.003, 0.004, 0.0008), mat(0x020617, 0.2, 0.85));
    camBump.position.set(0.014, 0.04, -0.006);
    const lens1 = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.003, 12), mat(0x94a3b8, 0.15, 0.9));
    lens1.rotation.x = Math.PI / 2;
    lens1.position.set(0.01, 0.044, -0.008);
    const lens2 = lens1.clone();
    lens2.position.set(0.018, 0.036, -0.008);
    g.add(body, scr, camBump, lens1, lens2);
  } else if (type === 'tablet') {
    const body = new THREE.Mesh(makeBeveledRoundedRect(0.195, 0.255, 0.01, 0.012, 0.002), titanium);
    const tex = makeLabMonitorTexture('TÍN HIỆU KHẨN • RADAR', '#ef4444');
    const scr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.172, 0.228),
      cachedExtraMat(
        'tablet_radar_screen',
        () =>
          new THREE.MeshStandardMaterial({
            map: tex,
            emissiveMap: tex,
            emissive: 0xffffff,
            emissiveIntensity: 0.9,
            roughness: 0.12,
          })
      )
    );
    scr.position.z = 0.0075;
    g.add(body, scr);
  } else if (type === 'radio') {
    const body = new THREE.Mesh(makeBeveledRoundedRect(0.064, 0.14, 0.038, 0.008, 0.003), mat(0x1f2937, 0.55, 0.35));
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.048, 0.006), mat(0x090d16, 0.85));
    grille.position.set(0, -0.02, 0.022);
    const dial = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.024, 0.006), mat(0x22c55e, 0.2, 0, 0x22c55e, 1.15));
    dial.position.set(0, 0.032, 0.022);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.018, 10), mat(0x090d16, 0.4, 0.7));
    knob.position.set(-0.016, 0.08, 0);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.145, 8), mat(0x090d16, 0.4, 0.6));
    ant.position.set(0.018, 0.14, 0);
    g.add(body, grille, dial, knob, ant);
  }
  return g;
}

function attachPropsToCharacter(
  opts: CharacterOptions,
  bones: Record<string, THREE.Bone>,
  root: THREE.Group,
  props: CharacterProps
) {
  const handL = bones.LeftHand || bones.Spine2 || root;
  const handR = bones.RightHand || bones.Spine2 || root;
  const spine = bones.Spine2 || bones.Spine || root;

  if (opts.hasFirstAidBag && spine) {
    const bagGroup = new THREE.Group();
    const bagBody = addShadow(
      new THREE.Mesh(
        makeBeveledRoundedRect(0.16, 0.2, 0.08, 0.018, 0.006),
        mat(0xdc2626, 0.48, 0.08)
      )
    );
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.024, 0.095), mat(0xffffff, 0.35));
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.08, 0.095), mat(0xffffff, 0.35));
    bagGroup.add(bagBody, crossH, crossV);
    bagGroup.position.set(-0.17, -0.05, 0.02);
    spine.add(bagGroup);
  }

  if (opts.id === 'minh' || opts.id === 'linh') {
    const phone = createVoxelProp('phone');
    phone.position.set(0, -0.04, 0.045);
    phone.visible = false;
    handR.add(phone);
    props.phone = phone;
  }

  if (opts.id === 'hung' || opts.id === 'minh' || opts.id === 'linh') {
    const radio = createVoxelProp('radio');
    radio.position.set(0, -0.025, 0.045);
    radio.visible = false;
    handL.add(radio);
    props.radio = radio;
  }

  if (opts.hasMedicalCoat && spine) {
    // Draped medical stethoscope collar + crisp hospital ID card
    const stethRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.088, 0.011, 8, 20, Math.PI * 1.25),
      mat(0x0f172a, 0.55, 0.25)
    );
    stethRing.rotation.set(Math.PI / 2 - 0.15, 0, -0.35);
    stethRing.position.set(0, 0.14, 0.02);
    const chestPiece = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.012, 14),
      mat(0xe2e8f0, 0.2, 0.9)
    );
    chestPiece.rotation.x = Math.PI / 2;
    chestPiece.position.set(0.045, 0.02, 0.118);
    const idCard = new THREE.Mesh(
      makeBeveledRoundedRect(0.042, 0.056, 0.006, 0.005, 0.0015),
      mat(0x38bdf8, 0.25, 0.1, 0x0ea5e9, 0.35)
    );
    idCard.position.set(-0.072, 0.05, 0.118);
    spine.add(stethRing, chestPiece, idCard);
  }

  if (opts.id === 'thao' || opts.id === 'linh') {
    const tablet = createVoxelProp('tablet');
    tablet.position.set(0, -0.04, 0.065);
    tablet.visible = false;
    handL.add(tablet);
    props.tablet = tablet;

    // Glowing Antidote serum containment cylinder
    const vial = new THREE.Group();
    const metalCap = mat(0x334155, 0.25, 0.88);
    const glowSerum = cachedExtraMat(
      'glow_serum',
      () =>
        new THREE.MeshStandardMaterial({
          color: 0x2dd4bf,
          emissive: 0x14b8a6,
          emissiveIntensity: 1.6,
          roughness: 0.12,
          metalness: 0.1,
          transparent: true,
          opacity: 0.88,
        })
    );
    const vialCore = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.13, 16), glowSerum);
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.024, 16), metalCap);
    topCap.position.y = 0.072;
    const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.024, 16), metalCap);
    botCap.position.y = -0.072;
    const guardBarL = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.145, 8), metalCap);
    guardBarL.position.set(0.025, 0, 0);
    const guardBarR = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.145, 8), metalCap);
    guardBarR.position.set(-0.025, 0, 0);
    vial.add(vialCore, topCap, botCap, guardBarL, guardBarR);
    vial.position.set(0, -0.02, 0.045);
    vial.rotation.x = Math.PI / 2;
    vial.visible = false;
    handR.add(vial);
    props.antidote = vial;
  }

  if (opts.id === 'hung' || opts.id === 'minh' || opts.id === 'agent') {
    const pistol = new THREE.Group();
    const gunMetal = mat(0x1e293b, 0.28, 0.88);
    const slide = new THREE.Mesh(makeBeveledRoundedRect(0.028, 0.036, 0.18, 0.004, 0.002), gunMetal);
    slide.position.set(0, 0.01, 0.07);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.04, 10), mat(0x090d16, 0.2, 0.9));
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.01, 0.165);
    const grip = new THREE.Mesh(makeBeveledRoundedRect(0.026, 0.09, 0.034, 0.005, 0.002), mat(0x0f172a, 0.72, 0.2));
    grip.position.set(0, -0.04, 0.01);
    grip.rotation.x = -0.18;
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.003, 6, 12), gunMetal);
    guard.rotation.y = Math.PI / 2;
    guard.position.set(0, -0.016, 0.045);
    const muzzle = new THREE.PointLight(0xfbbf24, 0, 6);
    muzzle.position.set(0, 0.01, 0.19);
    pistol.add(slide, barrel, grip, guard, muzzle);
    pistol.position.set(0, -0.025, 0.035);
    pistol.visible = false;
    handR.add(pistol);
    props.pistol = pistol;
    props.muzzle = muzzle;
  }

  if (opts.id === 'hung' || opts.id === 'nam') {
    const crowbar = new THREE.Group();
    const barCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, -0.28),
      new THREE.Vector3(0, 0, 0.24),
      new THREE.Vector3(0, 0.04, 0.34),
      new THREE.Vector3(0, 0.015, 0.39),
    ]);
    const barMesh = new THREE.Mesh(
      new THREE.TubeGeometry(barCurve, 14, 0.013, 8, false),
      mat(0x991b1b, 0.38, 0.78)
    );
    crowbar.add(barMesh);
    crowbar.position.set(0, -0.025, 0.22);
    crowbar.visible = false;
    handR.add(crowbar);
    props.crowbar = crowbar;
  }

  if (opts.id === 'hung') {
    if (spine) {
      const badge = new THREE.Mesh(
        makeBeveledRoundedRect(0.036, 0.046, 0.008, 0.006, 0.002),
        mat(0xfbbf24, 0.2, 0.9)
      );
      badge.position.set(0.075, 0.04, 0.115);
      spine.add(badge);
    }

    // High-visibility medical gauze bandage wrap on Hung's right forearm (Scene 11)
    const bandageWrap = new THREE.Group();
    const gauzeBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.046, 0.042, 0.13, 16),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.88, metalness: 0.04 })
    );
    const bloodStain = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0466, 0.0426, 0.065, 16),
      new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.72, metalness: 0.08 })
    );
    const tapeTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.047, 0.047, 0.016, 16),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.45 })
    );
    tapeTop.position.y = 0.048;
    const tapeBot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.043, 0.043, 0.016, 16),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.45 })
    );
    tapeBot.position.y = -0.048;
    bandageWrap.add(gauzeBase, bloodStain, tapeTop, tapeBot);
    bandageWrap.position.set(0, -0.11, 0); // Positioned along Hung's forearm bone
    bandageWrap.visible = false;
    const foreArmBone = bones.RightForeArm || handR;
    foreArmBone.add(bandageWrap);
    props.bandageWrap = bandageWrap;
  }

  if (opts.id === 'linh') {
    // Medical gauze bandage roll in Linh's hand for treating arm wounds
    const gauze = new THREE.Group();
    const roll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.05, 14),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.88, metalness: 0.02 })
    );
    roll.rotation.z = Math.PI / 2;
    const unrollStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.09, 0.038),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, side: THREE.DoubleSide, roughness: 0.9 })
    );
    unrollStrip.position.set(0.04, -0.01, 0);
    unrollStrip.rotation.y = -0.28;
    gauze.add(roll, unrollStrip);
    gauze.position.set(0, -0.02, 0.03);
    gauze.visible = false;
    handR.add(gauze);
    props.gauzeRoll = gauze;
  }

  if (opts.isZ00) {
    if (spine) {
      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.042, 0.018, 20),
        mat(0x7dd3fc, 0.12, 0.3, 0x38bdf8, 2.8)
      );
      core.rotation.x = Math.PI / 2;
      core.position.set(0, 0.04, 0.115);
      spine.add(core);
    }
    // Horizontal Forward-Directed Sonic Emitter Group (located at chest height)
    const sonicGroup = new THREE.Group();
    sonicGroup.position.set(0, 1.32 * (opts.scale || 1.0), 0.22);

    // Front-facing sonic distortion rings (compact, small, and subtle)
    const aura = new THREE.Mesh(
      new THREE.RingGeometry(0.12, 0.22, 32),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.0 })
    );
    aura.rotation.set(0, 0, 0);
    aura.position.set(0, 0, 0.15);

    const aura2 = new THREE.Mesh(
      new THREE.RingGeometry(0.22, 0.35, 32),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, side: THREE.DoubleSide, transparent: true, opacity: 0.0 })
    );
    aura2.rotation.set(0, 0, 0);
    aura2.position.set(0, 0, 0.3);

    const aura3 = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.50, 32),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd, side: THREE.DoubleSide, transparent: true, opacity: 0.0 })
    );
    aura3.rotation.set(0, 0, 0);
    aura3.position.set(0, 0, 0.45);

    // Horizontal acoustic shockwave cone (compact and subtle)
    const coneGeo = new THREE.ConeGeometry(0.55, 2.2, 20, 1, true);
    coneGeo.rotateX(Math.PI / 2); // Rotates cone tip to point along +Z (horizontal forward)
    coneGeo.translate(0, 0, 1.1);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      wireframe: true,
    });
    const sonicCone = new THREE.Mesh(coneGeo, coneMat);

    sonicGroup.add(aura, aura2, aura3, sonicCone);
    root.add(sonicGroup);

    props.sonicAura = aura;
    props.sonicAura2 = aura2;
    (props as any).sonicAura3 = aura3;
    (props as any).sonicCone = sonicCone;
    (props as any).sonicEmitter = sonicGroup;
  }
}

export function createHumanoid(opts: CharacterOptions, makeAOBlob?: (rx: number, rz: number, op: number) => THREE.Mesh): CharacterRig {
  const root = new THREE.Group();
  root.name = opts.id || 'char';
  if (makeAOBlob) root.add(makeAOBlob(0.46, 0.46, 0.65));

  const props: CharacterProps = {};
  const { skinnedMesh, bones } = buildSkinnedHumanMesh(opts);
  root.add(skinnedMesh);

  const skelHelper = new THREE.SkeletonHelper(skinnedMesh);
  skelHelper.visible = false;
  root.add(skelHelper);

  const faceParts = attachHeadToBone(bones.Head, opts);
  attachPropsToCharacter(opts, bones, root, props);

  return {
    id: opts.id,
    name: opts.name || opts.id,
    root,
    skinnedMesh,
    skelHelper,
    bones,
    hips: bones.Hips,
    spine: bones.Spine,
    chest: bones.Spine2,
    neck: bones.Neck,
    head: bones.Head,
    ...faceParts,
    armL: { upperArm: bones.LeftArm, forearm: bones.LeftForeArm, hand: bones.LeftHand },
    armR: { upperArm: bones.RightArm, forearm: bones.RightForeArm, hand: bones.RightHand },
    legL: { thigh: bones.LeftUpLeg, shin: bones.LeftLeg, foot: bones.LeftFoot },
    legR: { thigh: bones.RightUpLeg, shin: bones.RightLeg, foot: bones.RightFoot },
    hipY: 0.90 * (opts.scale || 1),
    isZombie: !!opts.isZombie,
    isZ00: !!opts.isZ00,
    props,
    anim: {
      state: 'IDLE',
      prevState: 'IDLE',
      cyclePhase: Math.random() * Math.PI * 2,
      lastStepHalf: -1,
      blinkTimer: 1.5 + Math.random() * 2.5,
      blinkProgress: 0,
      expression: 'neutral',
      lookTarget: null,
      moveSpeed: 0,
      limp: false,
      sonicActive: false,
    },
  };
}

export const CAST_PRESETS: CharacterOptions[] = [
  {
    id: 'minh',
    name: 'Minh',
    scale: 1.0,
    skin: 0xdeb396,
    shirt: 0x2563eb,
    coatColor: 0x1e293b,
    collarColor: 0x3b82f6,
    pants: 0x111827,
    shoes: 0x1e293b,
    hair: 0x0f172a,
    hairStyle: 'swept',
    longSleeve: true,
  },
  {
    id: 'nam',
    name: 'Nam',
    scale: 1.02,
    skin: 0xd9aa8b,
    shirt: 0xd97706,
    coatColor: 0x374151,
    collarColor: 0xf59e0b,
    pants: 0x1f2937,
    shoes: 0x18181b,
    hair: 0x1c1917,
    hairStyle: 'spiky',
    longSleeve: false,
  },
  {
    id: 'linh',
    name: 'Linh',
    scale: 0.94,
    female: true,
    skin: 0xe8c3aa,
    shirt: 0xf1f5f9,
    coatColor: 0x0f766e,
    collarColor: 0xe2e8f0,
    pants: 0x1e293b,
    shoes: 0x0f172a,
    hair: 0x171717,
    hairStyle: 'bob',
    longHair: true,
    longSleeve: true,
    hasFirstAidBag: true,
  },
  {
    id: 'hung',
    name: 'Ông Hùng',
    scale: 1.05,
    broad: true,
    skin: 0xc99374,
    shirt: 0x1e3a5f,
    coatColor: 0x0f172a,
    collarColor: 0x1e3a5f,
    pants: 0x0f172a,
    shoes: 0x090d16,
    hair: 0x64748b,
    hairStyle: 'cap',
    longSleeve: true,
    hasCap: true,
  },
  {
    id: 'thao',
    name: 'Bác sĩ Thảo',
    scale: 0.96,
    female: true,
    skin: 0xe6bfa4,
    shirt: 0x0d9488,
    coatColor: 0xf8fafc,
    collarColor: 0x0f766e,
    pants: 0x0f766e,
    shoes: 0xf1f5f9,
    hair: 0x1c1917,
    hairStyle: 'bob',
    longHair: true,
    longSleeve: true,
    hasMedicalCoat: true,
  },
  {
    id: 'z00',
    name: 'Đối tượng Z-00',
    scale: 1.2,
    broad: true,
    isZ00: true,
    skin: 0x64748b,
    shirt: 0x090d16,
    coatColor: 0x05070c,
    collarColor: 0x0ea5e9,
    pants: 0x05070c,
    shoes: 0x020617,
    hairStyle: 'cyber',
    longSleeve: true,
  },
  {
    id: 'z1',
    name: 'Infected 1',
    scale: 1.01,
    isZombie: true,
    skin: 0x7f8f7a,
    shirt: 0x4b5563,
    pants: 0x1f2937,
    hair: 0x111827,
    hairStyle: 'ragged',
    longSleeve: true,
  },
  {
    id: 'z2',
    name: 'Infected 2',
    scale: 0.98,
    isZombie: true,
    skin: 0x869482,
    shirt: 0x7f1d1d,
    pants: 0x111827,
    hair: 0x27272a,
    hairStyle: 'ragged',
    longSleeve: false,
  },
  {
    id: 'z3',
    name: 'Infected 3',
    scale: 1.04,
    broad: true,
    isZombie: true,
    skin: 0x768572,
    shirt: 0x374151,
    pants: 0x0f172a,
    hair: 0x18181b,
    hairStyle: 'ragged',
    longSleeve: true,
  },
  {
    id: 'civ1',
    name: 'Người dân',
    scale: 0.99,
    skin: 0xdcb092,
    shirt: 0x64748b,
    pants: 0x334155,
    hair: 0x262626,
    hairStyle: 'swept',
    longSleeve: true,
  },
  {
    id: 'agent',
    name: 'Đặc vụ CCTV',
    scale: 1.03,
    skin: 0x1e293b,
    shirt: 0x090d16,
    coatColor: 0x111827,
    pants: 0x090d16,
    hair: 0x000000,
    hairStyle: 'cap',
    hasCap: true,
    longSleeve: true,
  },
  {
    id: 'crowd1',
    name: 'Người dân 1',
    scale: 0.98,
    skin: 0xdcb092,
    shirt: 0x0284c7,
    pants: 0x1e293b,
    hair: 0x111827,
    hairStyle: 'swept',
    longSleeve: true,
  },
  {
    id: 'crowd2',
    name: 'Người dân 2',
    scale: 0.94,
    female: true,
    skin: 0xe8c3aa,
    shirt: 0xe11d48,
    pants: 0x1f2937,
    hair: 0x292524,
    hairStyle: 'bob',
    longHair: true,
    longSleeve: true,
  },
  {
    id: 'crowd3',
    name: 'Người dân 3',
    scale: 1.01,
    skin: 0xd9aa8b,
    shirt: 0x16a34a,
    pants: 0x334155,
    hair: 0x0f172a,
    hairStyle: 'spiky',
    longSleeve: false,
  },
  {
    id: 'crowd4',
    name: 'Người dân 4',
    scale: 0.95,
    female: true,
    skin: 0xdeb396,
    shirt: 0x9333ea,
    pants: 0x111827,
    hair: 0x171717,
    hairStyle: 'bob',
    longHair: true,
    longSleeve: true,
  },
  {
    id: 'crowd5',
    name: 'Người dân 5',
    scale: 1.0,
    skin: 0xc99374,
    shirt: 0xea580c,
    pants: 0x1e293b,
    hair: 0x262626,
    hairStyle: 'swept',
    longSleeve: true,
  },
  {
    id: 'crowd6',
    name: 'Người dân 6',
    scale: 1.02,
    skin: 0xdcb092,
    shirt: 0x475569,
    pants: 0x0f172a,
    hair: 0x1c1917,
    hairStyle: 'swept',
    longSleeve: true,
  },
];

export function createCast(makeAOBlob?: (rx: number, rz: number, op: number) => THREE.Mesh): CastMap {
  const cast: Partial<CastMap> = {};
  for (const preset of CAST_PRESETS) {
    cast[preset.id as keyof CastMap] = createHumanoid(preset, makeAOBlob);
  }
  return cast as CastMap;
}

export async function createCastAsync(
  makeAOBlob: ((rx: number, rz: number, op: number) => THREE.Mesh) | undefined,
  onCharacterBuilt: (char: CharacterRig, index: number, total: number) => void,
  yieldFn: () => Promise<void>
): Promise<CastMap> {
  const cast: Partial<CastMap> = {};
  const total = CAST_PRESETS.length;
  for (let i = 0; i < total; i++) {
    const preset = CAST_PRESETS[i];
    const rig = createHumanoid(preset, makeAOBlob);
    cast[preset.id as keyof CastMap] = rig;
    onCharacterBuilt(rig, i + 1, total);
    await yieldFn();
  }
  return cast as CastMap;
}

