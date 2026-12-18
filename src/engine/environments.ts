import * as THREE from 'three';
import { CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import * as ZZPBR from './pbrMaterials';
import {
  buildAirlockDetails,
  buildBedroomInterior,
  buildBioLabInterior,
  buildCommandRoomInterior,
  buildGarageDetails,
  buildGuardRoomInterior,
  buildLobbyInterior,
  buildMetroDetails,
  buildMinistopExteriorAndInterior,
  buildRooftopDetails,
} from './interiorProps';
import { makeArchitecturalSignTexture } from './signTextures';
import {
  buildCommercialBlock,
  buildEnhancedApartmentTower,
  createStreetAnimals,
  createTrafficSystem,
  type StreetAnimals,
  type TrafficSystem,
  updateStreetAnimals,
  updateTrafficSystem,
} from './streetLife';
import { buildS13, buildS14, buildS15, buildS16, buildS17, buildS18 } from './part3Sets';
import { splitPartBatches } from './loadingProgress';

const _stdMatCache = new Map<string, THREE.MeshStandardMaterial>();
const _boxGeoCache = new Map<string, THREE.BoxGeometry>();
const _beveledBoxGeoCache = new Map<string, THREE.ExtrudeGeometry>();
const _leafGeoCache = new Map<string, THREE.IcosahedronGeometry>();

function stdMat(
  color: number,
  rough = 0.72,
  metal = 0.12,
  emissive = 0x000000,
  emInt = 0,
  transparent = false,
  opacity = 1
) {
  const key = `${color}|${rough}|${metal}|${emissive}|${emInt}|${transparent}|${opacity}`;
  const cached = _stdMatCache.get(key);
  if (cached) return cached;
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: rough,
    metalness: metal,
    emissive,
    emissiveIntensity: emInt,
    transparent,
    opacity,
  });
  _stdMatCache.set(key, m);
  return m;
}

function getBoxGeo(w: number, h: number, d: number): THREE.BoxGeometry {
  const key = `${w}|${h}|${d}`;
  let geo = _boxGeoCache.get(key);
  if (!geo) {
    geo = new THREE.BoxGeometry(w, h, d);
    _boxGeoCache.set(key, geo);
  }
  return geo;
}

function box(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  shadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(getBoxGeo(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

function makeBeveledBox(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  radius = 0.03,
  bevel = 0.012,
  shadow = true
): THREE.Mesh {
  const key = `${w}|${h}|${d}|${radius}|${bevel}`;
  let geo = _beveledBoxGeoCache.get(key);
  if (!geo) {
    const innerW = Math.max(0.01, w - bevel * 2);
    const innerH = Math.max(0.01, h - bevel * 2);
    const innerD = Math.max(0.005, d - bevel * 2);
    const hw = innerW / 2;
    const hh = innerH / 2;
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

    geo = new THREE.ExtrudeGeometry(shape, {
      depth: innerD,
      bevelEnabled: true,
      bevelSegments: 1,
      steps: 1,
      bevelSize: bevel,
      bevelThickness: bevel,
    });
    geo.center();
    _beveledBoxGeoCache.set(key, geo);
  }
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

function addWallWithDoorX(
  group: THREE.Group,
  x0: number,
  x1: number,
  z: number,
  h: number,
  thick: number,
  mat: THREE.Material,
  doorX0: number,
  doorX1: number,
  doorH: number
) {
  if (doorX0 > x0) {
    const wL = doorX0 - x0;
    group.add(box(wL, h, thick, mat, x0 + wL / 2, h / 2, z));
  }
  if (x1 > doorX1) {
    const wR = x1 - doorX1;
    group.add(box(wR, h, thick, mat, doorX1 + wR / 2, h / 2, z));
  }
  if (h > doorH) {
    const wD = doorX1 - doorX0;
    const hT = h - doorH;
    group.add(box(wD, hT, thick, mat, doorX0 + wD / 2, doorH + hT / 2, z));
  }
}

function addWallWithDoorZ(
  group: THREE.Group,
  z0: number,
  z1: number,
  x: number,
  h: number,
  thick: number,
  mat: THREE.Material,
  doorZ0: number,
  doorZ1: number,
  doorH: number
) {
  if (doorZ0 > z0) {
    const dL = doorZ0 - z0;
    group.add(box(thick, h, dL, mat, x, h / 2, z0 + dL / 2));
  }
  if (z1 > doorZ1) {
    const dR = z1 - doorZ1;
    group.add(box(thick, h, dR, mat, x, h / 2, doorZ1 + dR / 2));
  }
  if (h > doorH) {
    const dD = doorZ1 - doorZ0;
    const hT = h - doorH;
    group.add(box(thick, hT, dD, mat, x, doorH + hT / 2, doorZ0 + dD / 2));
  }
}

function buildApartmentTower(
  x: number,
  yBase: number,
  z: number,
  floors: number,
  litHex: number,
  tex: { concrete: ZZPBR.PBRTextureSet }
): THREE.Group {
  const grp = new THREE.Group();
  const wallMat = ZZPBR.createLabMaterial('concrete', {
    color: 0x8c9cb5,
    map: tex.concrete.map,
    normalMap: tex.concrete.normalMap,
    roughnessMap: tex.concrete.roughnessMap,
  });
  const glassMat = ZZPBR.createLabMaterial('glass', { color: 0x93c5fd, opacity: 0.3 });
  const litRoomMat = new THREE.MeshStandardMaterial({
    color: 0x332b24,
    emissive: litHex,
    emissiveIntensity: 0.45,
    roughness: 0.85,
  });
  const darkRoomMat = ZZPBR.createLabMaterial('concrete', { color: 0x0f141e });
  const frameMat = ZZPBR.createLabMaterial('metal_brushed', { color: 0x334155 });

  const fh = 3.2;
  const w = 6.0;
  const d = 5.4;
  grp.add(box(0.35, floors * fh, d, wallMat, -w / 2, (floors * fh) / 2, 0));
  grp.add(box(0.35, floors * fh, d, wallMat, w / 2, (floors * fh) / 2, 0));
  grp.add(box(w, floors * fh, 0.35, wallMat, 0, (floors * fh) / 2, -d / 2));
  grp.add(makeBeveledBox(w + 0.4, 0.4, d + 0.4, wallMat, 0, floors * fh + 0.2, 0, 0.05, 0.03));
  grp.add(makeBeveledBox(3.4, 1.1, 3.0, wallMat, 0, floors * fh + 0.85, 0, 0.05, 0.03));

  for (let f = 0; f < floors; f++) {
    const fy = f * fh;
    const isLit = (f * 7 + Math.abs(Math.round(x))) % 3 !== 0;
    grp.add(box(w - 0.12, 0.26, d - 0.12, wallMat, 0, fy + 0.13, 0, false));
    grp.add(box(w - 0.8, fh - 0.4, 0.2, isLit ? litRoomMat : darkRoomMat, 0, fy + fh / 2, -0.6, false));
    grp.add(box(0.18, fh - 0.4, 2.2, isLit ? litRoomMat : darkRoomMat, 0, fy + fh / 2, 1.1, false));
    if (isLit) {
      grp.add(box(1.1, 0.75, 0.65, ZZPBR.createLabMaterial('wood'), -1.4, fy + 0.65, 0.6, false));
      grp.add(box(0.9, 1.6, 0.45, ZZPBR.createLabMaterial('concrete', { color: 0x1e293b }), 1.5, fy + 1.05, 0.3, false));
    }
    grp.add(box(w, 0.85, 0.25, wallMat, 0, fy + 0.425, d / 2));
    grp.add(box(w, 0.55, 0.25, wallMat, 0, fy + fh - 0.275, d / 2));
    grp.add(box(0.65, 1.85, 0.25, wallMat, -w / 2 + 0.325, fy + 1.75, d / 2));
    grp.add(box(0.7, 1.85, 0.25, wallMat, 0, fy + 1.75, d / 2));
    grp.add(box(0.65, 1.85, 0.25, wallMat, w / 2 - 0.325, fy + 1.75, d / 2));
    // Subtle balcony ledge trim per floor
    grp.add(box(w + 0.14, 0.1, 0.36, frameMat, 0, fy + 0.05, d / 2 + 0.08, false));
    [-1.5, 1.5].forEach((wx) => {
      grp.add(box(1.98, 1.8, 0.04, glassMat, wx, fy + 1.75, d / 2 - 0.05, false));
      grp.add(box(0.05, 1.8, 0.08, frameMat, wx, fy + 1.75, d / 2 + 0.04, false));
    });
  }
  grp.position.set(x, yBase, z);
  return grp;
}

function buildStreetLamp(x: number, y: number, z: number, lightHex = 0xfde68a, rotY = 0): THREE.Group {
  const grp = new THREE.Group();
  const poleMat = ZZPBR.createLabMaterial('metal_brushed', { color: 0x334155 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.12, 5.4, 14), poleMat);
  pole.position.set(0, 2.7, 0);
  pole.castShadow = true;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.45, 14), poleMat);
  collar.position.set(0, 0.225, 0);
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 5.1, 0),
    new THREE.Vector3(0.45, 5.45, 0),
    new THREE.Vector3(0.95, 5.38, 0),
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 8, 0.042, 6, false), poleMat);
  const housing = makeBeveledBox(0.52, 0.1, 0.26, poleMat, 0.98, 5.36, 0, 0.04, 0.015, false);
  const head = makeBeveledBox(
    0.4,
    0.05,
    0.18,
    ZZPBR.createLabMaterial('emissive_lamp', { color: lightHex, emissive: lightHex }),
    0.98,
    5.30,
    0,
    0.03,
    0.008,
    false
  );
  const cone = ZZPBR.makeVolumetricCone(lightHex, 0.18, 2.4, 5.2, 0.028);
  cone.position.set(0.98, 2.7, 0);
  grp.add(pole, collar, arm, housing, head, cone);
  grp.position.set(x, y, z);
  grp.rotation.y = rotY;
  return grp;
}

function buildTree(x: number, y: number, z: number, scale = 1.0): THREE.Group {
  const grp = new THREE.Group();
  const barkMat = ZZPBR.createLabMaterial('bark');

  // Curved natural main trunk + fork branches
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.06 * scale, 1.0 * scale, 0.04 * scale),
    new THREE.Vector3(-0.04 * scale, 2.1 * scale, -0.02 * scale),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 10, 0.13 * scale, 10, false), barkMat);
  trunk.castShadow = true;

  const branchL = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 1.55 * scale, 0),
        new THREE.Vector3(-0.42 * scale, 2.25 * scale, 0.25 * scale),
      ]),
      6,
      0.065 * scale,
      8,
      false
    ),
    barkMat
  );
  const branchR = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 1.75 * scale, 0),
        new THREE.Vector3(0.45 * scale, 2.38 * scale, -0.22 * scale),
      ]),
      6,
      0.06 * scale,
      8,
      false
    ),
    barkMat
  );
  grp.add(trunk, branchL, branchR);

  const canopy = new THREE.Group();
  canopy.position.y = 2.45 * scale;
  const leafMat1 = ZZPBR.createLabMaterial('foliage', { color: 0x1e4620 });
  const leafMat2 = ZZPBR.createLabMaterial('foliage', { color: 0x2a612d });
  const leafMat3 = ZZPBR.createLabMaterial('foliage', { color: 0x163818 });

  const makeLeafBlob = (r: number) => {
    const key = (r * scale).toFixed(3);
    const cached = _leafGeoCache.get(key);
    if (cached) return cached;
    const geo = new THREE.IcosahedronGeometry(r * scale, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const jitter = 0.88 + Math.sin(vx * 5 + vy * 7 + vz * 3) * 0.16;
      pos.setXYZ(i, vx * jitter, vy * jitter * 0.86, vz * jitter);
    }
    geo.computeVertexNormals();
    _leafGeoCache.set(key, geo);
    return geo;
  };

  [
    [0, 0.52, 0, 0.95, leafMat1, true],
    [-0.58, 0.16, 0.32, 0.72, leafMat2, false],
    [0.56, 0.22, -0.30, 0.74, leafMat1, false],
    [0.06, 0.94, 0.14, 0.68, leafMat3, false],
  ].forEach(([cx, cy, cz, r, m, casts]) => {
    const mesh = new THREE.Mesh(makeLeafBlob(r as number), m as THREE.Material);
    mesh.position.set((cx as number) * scale, (cy as number) * scale, (cz as number) * scale);
    mesh.castShadow = Boolean(casts);
    mesh.receiveShadow = true;
    canopy.add(mesh);
  });

  grp.add(canopy);
  grp.position.set(x, y, z);
  grp.userData = { canopy, phase: Math.random() * 6.28 };
  return grp;
}

function buildDistantCityHorizon(yBase: number, litHex = 0x38bdf8, count = 28): THREE.Group {
  const grp = new THREE.Group();
  const bMat = ZZPBR.createLabMaterial('concrete', { color: 0x0c1322 });
  const winMat = stdMat(0x0f172a, 0.6, 0.1, litHex, 0.58);
  const unitBox = getBoxGeo(1, 1, 1);
  const towerInst = new THREE.InstancedMesh(unitBox, bMat, count);
  const bandInst = new THREE.InstancedMesh(unitBox, winMat, count);
  towerInst.castShadow = false;
  towerInst.receiveShadow = false;
  bandInst.castShadow = false;
  bandInst.receiveShadow = false;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2;
    const rad = 42 + (i % 4) * 9;
    const bx = Math.cos(ang) * rad;
    const bz = Math.sin(ang) * rad;
    const h = 14 + ((i * 13) % 18);
    const w = 5.5 + (i % 3) * 1.8;

    dummy.position.set(bx, yBase + h / 2, bz);
    dummy.scale.set(w, h, w);
    dummy.updateMatrix();
    towerInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bx, yBase + h * 0.52, bz);
    dummy.scale.set(w + 0.14, h * 0.58, w + 0.14);
    dummy.updateMatrix();
    bandInst.setMatrixAt(i, dummy.matrix);
  }
  towerInst.instanceMatrix.needsUpdate = true;
  bandInst.instanceMatrix.needsUpdate = true;
  grp.add(towerInst, bandInst);
  return grp;
}

function addWheels(group: THREE.Group, xOffsets: number[], zOffsets: number[], y = 0.28, radius = 0.28) {
  const wMat = stdMat(0x090d16, 0.85, 0.1);
  const rimMat = ZZPBR.createLabMaterial('metal_brushed', { color: 0xcbd5e1 });
  const tireGeo = new THREE.CylinderGeometry(radius, radius, 0.22, 16);
  const rimGeo = new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, 0.23, 12);
  const hubGeo = new THREE.CylinderGeometry(radius * 0.18, radius * 0.18, 0.245, 10);
  const hubMat = stdMat(0x0f172a, 0.3, 0.8);
  xOffsets.forEach((x) => {
    zOffsets.forEach((z) => {
      const tire = new THREE.Mesh(tireGeo, wMat);
      tire.rotation.x = Math.PI / 2;
      tire.position.set(x, y, z);
      tire.castShadow = false;

      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(x, y, z);

      const hub = new THREE.Mesh(hubGeo, hubMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(x, y, z);
      group.add(tire, rim, hub);
    });
  });
}

function buildExtrudedSedan(bodyColor = 0x64748b): THREE.Group {
  const sedan = new THREE.Group();
  const paint = ZZPBR.makeCarPaintMaterial(bodyColor, 0.2, 0.72);
  const trim = ZZPBR.createLabMaterial('metal_brushed', { color: 0x0f172a });
  const glass = ZZPBR.createLabMaterial('glass', { color: 0x7dd3fc, opacity: 0.52 });

  // Aerodynamic side profile extruded across width
  const profile = new THREE.Shape();
  profile.moveTo(-2.05, 0.28);
  profile.lineTo(2.05, 0.28);
  profile.lineTo(2.12, 0.54);
  profile.lineTo(1.98, 0.76);
  profile.lineTo(1.02, 0.84);
  profile.lineTo(0.45, 1.38);
  profile.lineTo(-0.82, 1.38);
  profile.lineTo(-1.45, 0.92);
  profile.lineTo(-2.02, 0.82);
  profile.lineTo(-2.08, 0.52);
  profile.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 1.56,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.08,
    bevelThickness: 0.08,
  });
  bodyGeo.translate(0, 0, -0.78);
  const bodyMesh = new THREE.Mesh(bodyGeo, paint);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  sedan.add(bodyMesh);

  // Tinted recessed windshield + rear glass + side windows
  const frontGlass = box(0.06, 0.52, 1.36, glass, 0.74, 1.12, 0);
  frontGlass.rotation.z = 0.72;
  const rearGlass = box(0.06, 0.48, 1.34, glass, -1.14, 1.15, 0);
  rearGlass.rotation.z = -0.82;
  const sideGlass = box(1.38, 0.38, 1.74, glass, -0.22, 1.1, 0, false);
  sedan.add(frontGlass, rearGlass, sideGlass);

  // Front grille, bumper, side mirrors, headlights & taillights
  sedan.add(makeBeveledBox(0.14, 0.22, 1.76, trim, 2.08, 0.42, 0, 0.04, 0.015));
  sedan.add(makeBeveledBox(0.14, 0.22, 1.76, trim, -2.06, 0.42, 0, 0.04, 0.015));
  [-0.58, 0.58].forEach((mz) => {
    sedan.add(box(0.08, 0.14, 0.28, stdMat(0xfef08a, 0.15, 0.1, 0xfde047, 1.6), 2.13, 0.64, mz, false));
    sedan.add(box(0.08, 0.12, 0.26, stdMat(0xef4444, 0.2, 0.1, 0xef4444, 1.4), -2.09, 0.68, mz, false));
  });
  [-0.92, 0.92].forEach((mz) => {
    sedan.add(makeBeveledBox(0.14, 0.09, 0.16, paint, 0.68, 0.92, mz, 0.02, 0.01));
  });

  addWheels(sedan, [-1.26, 1.26], [-0.84, 0.84], 0.29, 0.29);
  return sedan;
}

class NanoVoxel {
  private vs: number;
  private items: Array<{ x: number; y: number; z: number; color: number }> = [];
  private emissives: Array<{ x: number; y: number; z: number; color: number }> = [];

  constructor(vs = 0.022) {
    this.vs = vs;
  }

  add(gx: number, gy: number, gz: number, color: number, em = false) {
    (em ? this.emissives : this.items).push({
      x: gx * this.vs,
      y: gy * this.vs,
      z: gz * this.vs,
      color,
    });
  }

  fill(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, color: number, em = false) {
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        for (let z = z0; z <= z1; z++) this.add(x, y, z, color, em);
      }
    }
  }

  flushTo(group: THREE.Group) {
    const geo = new THREE.BoxGeometry(this.vs * 1.002, this.vs * 1.002, this.vs * 1.002);
    const build = (arr: Array<{ x: number; y: number; z: number; color: number }>, mat: THREE.Material) => {
      if (!arr.length) return;
      const im = new THREE.InstancedMesh(geo, mat, arr.length);
      im.castShadow = true;
      const d = new THREE.Object3D();
      const c = new THREE.Color();
      arr.forEach((it, i) => {
        d.position.set(it.x, it.y, it.z);
        d.updateMatrix();
        im.setMatrixAt(i, d.matrix);
        c.setHex(it.color);
        im.setColorAt(i, c);
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      group.add(im);
    };
    build(this.items, new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.25 }));
    build(this.emissives, new THREE.MeshBasicMaterial());
  }
}

export class EnvironmentManager {
  public scene: THREE.Scene;
  public sets: Record<string, THREE.Group> = {};
  public currentId: string | null = null;
  public hemi: THREE.HemisphereLight;
  public dir: THREE.DirectionalLight;
  public rim: THREE.DirectionalLight;
  public accentLight1: THREE.PointLight;
  public accentLight2: THREE.PointLight;
  public tex!: {
    asphalt: ZZPBR.PBRTextureSet;
    concrete: ZZPBR.PBRTextureSet;
    brick: ZZPBR.PBRTextureSet;
    tileDark: ZZPBR.PBRTextureSet;
    tileLab: ZZPBR.PBRTextureSet;
  };
  public props: Record<string, any> = {};
  public animatedParticles: THREE.Points[] = [];
  public windFields: THREE.Group[] = [];
  public swayingTrees: THREE.Group[] = [];
  public cloudGroups: THREE.Group[] = [];
  public spinners: THREE.Object3D[] = [];
  public s2PedestrianCrossing = false;
  private _texturesReady = false;

  constructor(scene: THREE.Scene, shadowSize = 2048, lazyTex = false) {
    this.scene = scene;

    this.hemi = new THREE.HemisphereLight(0xdbeafe, 0x475569, 1.45);
    this.dir = new THREE.DirectionalLight(0xffffff, 2.3);
    this.dir.position.set(8, 16, 10);
    this.dir.castShadow = true;
    this.dir.shadow.mapSize.set(shadowSize, shadowSize);
    this.dir.shadow.camera.near = 2;
    this.dir.shadow.camera.far = 45;
    this.dir.shadow.camera.left = -14;
    this.dir.shadow.camera.right = 14;
    this.dir.shadow.camera.top = 14;
    this.dir.shadow.camera.bottom = -14;
    this.dir.shadow.bias = -0.0018;
    this.dir.shadow.normalBias = 0.055;
    this.dir.shadow.radius = 2.0;

    this.rim = new THREE.DirectionalLight(0xbae6fd, 1.15);
    this.rim.position.set(-10, 8, -12);

    this.accentLight1 = new THREE.PointLight(0xef4444, 0, 24, 1.0);
    this.accentLight2 = new THREE.PointLight(0x38bdf8, 0, 24, 1.0);
    scene.add(this.hemi, this.dir, this.rim, this.accentLight1, this.accentLight2);

    if (!lazyTex) {
      this.ensureTexturesSync();
    }
  }

  public ensureTexturesSync() {
    if (this._texturesReady) return;
    this.tex = {
      asphalt: ZZPBR.makeAsphaltTextures(10),
      concrete: ZZPBR.makeConcreteTextures('#6c7b91', 5),
      brick: ZZPBR.makeBrickTextures('#875349', '#4a3d3c', 5, 3),
      tileDark: ZZPBR.makeTileTextures('#4b586e', '#263040', 6),
      tileLab: ZZPBR.makeTileTextures('#465b78', '#253347', 7),
    };
    this._texturesReady = true;
  }

  public async initTexturesAsync(
    onStep: (step: number, total: number) => void,
    yieldFn: () => Promise<void>
  ) {
    if (this._texturesReady) {
      onStep(5, 5);
      return;
    }
    const partial: Partial<EnvironmentManager['tex']> = {};
    partial.asphalt = ZZPBR.makeAsphaltTextures(10);
    onStep(1, 5);
    await yieldFn();

    partial.concrete = ZZPBR.makeConcreteTextures('#6c7b91', 5);
    onStep(2, 5);
    await yieldFn();

    partial.brick = ZZPBR.makeBrickTextures('#875349', '#4a3d3c', 5, 3);
    onStep(3, 5);
    await yieldFn();

    partial.tileDark = ZZPBR.makeTileTextures('#4b586e', '#263040', 6);
    onStep(4, 5);
    await yieldFn();

    partial.tileLab = ZZPBR.makeTileTextures('#465b78', '#253347', 7);
    onStep(5, 5);
    await yieldFn();

    this.tex = partial as EnvironmentManager['tex'];
    this._texturesReady = true;
  }

  private _buildSetOnly(setId: string) {
    if (this.sets[setId]) return;
    this.ensureTexturesSync();
    switch (setId) {
      case 's1':
        this._buildS1();
        break;
      case 's2':
        this._buildS2();
        break;
      case 's3':
        this._buildS3();
        break;
      case 's4':
        this._buildS4();
        break;
      case 's5':
        this._buildS5();
        break;
      case 's6':
        this._buildS6_7();
        break;
      case 's8':
        this._buildS8();
        break;
      case 's9':
        this._buildS9();
        break;
      case 's10':
        this._buildS10();
        break;
      case 's11':
        this._buildS11();
        break;
      case 's12':
        this._buildS12();
        break;
      case 's13':
        this._buildS13();
        break;
      case 's14':
        this._buildS14();
        break;
      case 's15':
        this._buildS15();
        break;
      case 's16':
        this._buildS16();
        break;
      case 's17':
        this._buildS17();
        break;
      case 's18':
        this._buildS18();
        break;
      default:
        break;
    }
  }

  /**
   * Builds a single environment set strictly on demand so initial page load has zero lag.
   */
  public ensureSet(setId: string) {
    if (this.sets[setId]) return;
    this._buildSetOnly(setId);
    const built = (this.sets as Record<string, THREE.Group | undefined>)[setId];
    if (built) {
      built.visible = false;
      ZZPBR.applyTextureAnisotropy(built, 4);
      let count = 0;
      built.traverse((o) => {
        if ((o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine) {
          count++;
        }
      });
      built.userData.partCount = Math.max(1, count);
      this.scene.add(built);
    }
  }

  /**
   * Non-blocking chunked set loader: constructs and stages parts in small batches per frame
   * so the main thread never locks up and the UI displays live "xx/xxx Parts Loaded".
   */
  public async ensureSetAsync(
    setId: string,
    onProgress: (loaded: number, total: number) => void,
    yieldFn: () => Promise<void>,
    shouldAbort?: () => boolean
  ) {
    if (!this._texturesReady) {
      await this.initTexturesAsync(() => {}, yieldFn);
    }
    if (shouldAbort?.()) return;

    const existing = (this.sets as Record<string, THREE.Group | undefined>)[setId];
    if (existing) {
      const total = Math.max(1, Number(existing.userData.partCount || 64));
      onProgress(Math.floor(total * 0.45), total);
      await yieldFn();
      if (shouldAbort?.()) return;
      onProgress(total, total);
      await yieldFn();
      return;
    }

    await this._buildSetAsync(setId, yieldFn, shouldAbort);
    if (shouldAbort?.()) return;
    const built = (this.sets as Record<string, THREE.Group | undefined>)[setId];
    if (!built) {
      onProgress(1, 1);
      return;
    }

    built.visible = false;
    this.scene.add(built);
    await yieldFn();
    if (shouldAbort?.()) return;

    const parts: THREE.Object3D[] = [];
    built.traverse((o) => {
      if ((o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine) {
        parts.push(o);
      }
    });
    const total = Math.max(1, parts.length);
    built.userData.partCount = total;

    const batches = splitPartBatches(parts, 22);
    let loaded = 0;
    onProgress(0, total);
    await yieldFn();

    for (let b = 0; b < batches.length; b++) {
      if (shouldAbort?.()) return;
      const chunk = batches[b];
      for (let i = 0; i < chunk.length; i++) {
        const obj = chunk[i];
        obj.updateMatrix();
        const matOrArr = (obj as THREE.Mesh).material;
        const mats = Array.isArray(matOrArr) ? matOrArr : matOrArr ? [matOrArr] : [];
        for (let m = 0; m < mats.length; m++) {
          const mat = mats[m] as unknown as Record<string, unknown>;
          for (const key of ['map', 'normalMap', 'roughnessMap', 'emissiveMap']) {
            const tex = mat[key] as THREE.Texture | undefined;
            if (tex && tex.isTexture && tex.anisotropy < 4) {
              tex.anisotropy = 4;
              tex.needsUpdate = true;
            }
          }
        }
      }
      loaded += chunk.length;
      onProgress(loaded, total);
      await yieldFn();
    }
  }

  /**
   * Intentionally a no-op during active playback so upcoming sets never block live frames;
   * sets stream cleanly in chunked non-blocking batches during scene transitions instead.
   */
  public preloadPart(_part: 1 | 2 | 3) {
    // Prevent background synchronous geometry spikes while film is playing
  }

  private _makeMat(
    kind: 'asphalt' | 'concrete' | 'brick' | 'tileDark' | 'tileLab',
    color = 0xffffff,
    side: THREE.Side = THREE.FrontSide
  ) {
    const t =
      kind === 'asphalt'
        ? this.tex.asphalt
        : kind === 'brick'
          ? this.tex.brick
          : kind === 'tileDark'
            ? this.tex.tileDark
            : kind === 'tileLab'
              ? this.tex.tileLab
              : this.tex.concrete;
    const baseType = kind === 'tileDark' || kind === 'tileLab' ? 'tile' : kind;
    return ZZPBR.createLabMaterial(baseType, {
      color,
      map: t.map,
      normalMap: t.normalMap,
      roughnessMap: t.roughnessMap,
      ...(side !== THREE.FrontSide ? { side } : {}),
    });
  }

  private _buildS1() {
    const g = new THREE.Group();
    const colliders: THREE.Object3D[] = [];
    const floorMat = this._makeMat('tileDark', 0xffffff);
    const wallMat = this._makeMat('concrete', 0xdce4f0);

    g.add(box(7.2, 0.2, 6.2, floorMat, 0, -0.1, 0, false));
    const ceil = box(7.2, 0.2, 6.2, wallMat, 0, 3.6, 0, false);
    g.add(ceil);
    colliders.push(ceil);
    g.add(box(0.25, 3.5, 6.2, wallMat, -3.5, 1.75, 0));
    g.add(box(0.25, 3.5, 6.2, wallMat, 3.5, 1.75, 0));
    addWallWithDoorX(g, -3.5, 3.5, 3.0, 3.5, 0.25, wallMat, 1.2, 2.2, 2.25);

    // Hinged bedroom exit door + brushed steel handle + real doorframe + exterior hallway
    const doorFrameMat = ZZPBR.createLabMaterial('wood', { color: 0x3b281b });
    g.add(box(0.08, 2.28, 0.3, doorFrameMat, 1.2, 1.14, 3.0));
    g.add(box(0.08, 2.28, 0.3, doorFrameMat, 2.2, 1.14, 3.0));
    g.add(box(1.08, 0.08, 0.3, doorFrameMat, 1.7, 2.27, 3.0));

    const doorPivot = new THREE.Group();
    doorPivot.position.set(1.22, 0, 3.0);
    doorPivot.add(makeBeveledBox(0.95, 2.22, 0.07, ZZPBR.createLabMaterial('wood', { color: 0x6b4b32 }), 0.48, 1.11, 0, 0.02, 0.01));
    doorPivot.add(box(0.14, 0.04, 0.14, ZZPBR.createLabMaterial('metal_brushed', { color: 0xcbd5e1 }), 0.84, 1.04, 0));
    g.add(doorPivot);
    this.props.s1Door = doorPivot;

    // Exterior Apartment Corridor beyond Bedroom Door (z: 3.0 .. 5.6) for Scene 1->2 exit continuity
    g.add(box(7.2, 0.2, 2.8, floorMat, 0, -0.1, 4.4, false));
    g.add(box(7.2, 0.2, 2.8, wallMat, 0, 3.6, 4.4, false));
    g.add(box(0.25, 3.5, 2.8, wallMat, -3.5, 1.75, 4.4));
    g.add(box(0.25, 3.5, 2.8, wallMat, 3.5, 1.75, 4.4));
    g.add(box(7.2, 3.5, 0.25, wallMat, 0, 1.75, 5.7));
    const hallSign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.18),
      new THREE.MeshBasicMaterial({
        map: makeArchitecturalSignTexture('P.402', 'SUNRISE', '#0f172a', '#fde68a', '#f59e0b'),
      })
    );
    hallSign.position.set(1.7, 1.85, 3.16);
    g.add(hallSign);
    const roomLamp = new THREE.PointLight(0xfef3c7, 4.2, 14, 1.0);
    roomLamp.position.set(0.0, 3.15, 0.4);
    const hallLamp = new THREE.PointLight(0xfef3c7, 4.6, 14, 1.0);
    hallLamp.position.set(1.7, 3.15, 4.1);
    g.add(roomLamp, hallLamp);

    g.add(box(2.2, 3.5, 0.25, wallMat, -2.4, 1.75, -3));
    g.add(box(2.2, 3.5, 0.25, wallMat, 2.4, 1.75, -3));
    g.add(box(2.6, 1.0, 0.25, wallMat, 0, 0.5, -3));
    g.add(box(2.6, 0.7, 0.25, wallMat, 0, 3.15, -3));
    g.add(makeBeveledBox(2.7, 0.08, 0.36, ZZPBR.createLabMaterial('metal_brushed', { color: 0x64748b }), 0, 1.02, -3, 0.02, 0.008));
    g.add(box(0.06, 1.8, 0.1, ZZPBR.createLabMaterial('metal_brushed'), 0, 1.9, -3));
    g.add(box(2.56, 1.76, 0.04, ZZPBR.createLabMaterial('glass_mirror', { opacity: 0.28 }), 0, 1.9, -3));
    g.add(box(12, 2.0, 8.8, ZZPBR.createLabMaterial('concrete', { color: 0x1e2532 }), 0, -1.22, 1.3));

    // Gaming desk & bolstered gaming chair
    g.add(makeBeveledBox(1.75, 0.08, 0.85, ZZPBR.createLabMaterial('wood', { color: 0x7a5538 }), -1.4, 0.75, -1.6, 0.03, 0.012));
    g.add(makeBeveledBox(0.08, 0.75, 0.72, ZZPBR.createLabMaterial('metal_brushed', { color: 0x1e293b }), -2.18, 0.375, -1.6, 0.015, 0.006));
    g.add(makeBeveledBox(0.08, 0.75, 0.72, ZZPBR.createLabMaterial('metal_brushed', { color: 0x1e293b }), -0.62, 0.375, -1.6, 0.015, 0.006));
    const chair = new THREE.Group();
    const chDark = ZZPBR.makeLeatherPhysicalMaterial(0x0f172a);
    const chBlue = ZZPBR.makeLeatherPhysicalMaterial(0x1d4ed8);
    chair.add(makeBeveledBox(0.54, 0.05, 0.54, ZZPBR.createLabMaterial('metal_brushed', { color: 0x1e293b }), 0, 0.05, 0, 0.05, 0.01));
    const gasLift = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.42, 14), ZZPBR.createLabMaterial('metal_brushed', { color: 0x334155 }));
    gasLift.position.y = 0.24;
    chair.add(gasLift);
    chair.add(makeBeveledBox(0.56, 0.1, 0.54, chDark, 0, 0.48, 0, 0.06, 0.018));
    chair.add(makeBeveledBox(0.5, 0.04, 0.48, chBlue, 0, 0.535, 0, 0.05, 0.012));
    chair.add(makeBeveledBox(0.54, 0.66, 0.1, chDark, 0, 0.80, 0.25, 0.08, 0.02));
    chair.add(makeBeveledBox(0.36, 0.54, 0.04, chBlue, 0, 0.82, 0.21, 0.05, 0.012));
    chair.add(makeBeveledBox(0.06, 0.24, 0.34, chDark, -0.29, 0.62, 0.02, 0.02, 0.008));
    chair.add(makeBeveledBox(0.06, 0.24, 0.34, chDark, 0.29, 0.62, 0.02, 0.02, 0.008));
    chair.position.set(-1.4, 0, -0.95);
    g.add(chair);

    g.add(buildBedroomInterior());

    // WebGL alpha punch-through plane aligned with the 27" gaming monitor screen (0.72 x 0.405m)
    const screenHole = new THREE.Mesh(
      new THREE.PlaneGeometry(0.72, 0.405),
      new THREE.MeshBasicMaterial({
        color: 0x000000,
        opacity: 0,
        transparent: true,
        blending: THREE.NoBlending,
        toneMapped: false,
      })
    );
    screenHole.position.set(-1.4, 1.15, -1.735);
    screenHole.renderOrder = 10;
    g.add(screenHole);

    const ytWrap = document.createElement('div');
    ytWrap.className = 'yt-monitor-frame';
    ytWrap.innerHTML =
      '<div class="yt-minecraft-bg">' +
      '<div class="yt-mc-hud-top"><span>MINECRAFT • SURVIVAL 1.21</span><span>FPS: 144</span></div>' +
      '<div class="yt-mc-crosshair">+</div>' +
      '<div class="yt-mc-hotbar">' +
      '<div class="yt-mc-slot active"></div><div class="yt-mc-slot"></div><div class="yt-mc-slot"></div>' +
      '<div class="yt-mc-slot"></div><div class="yt-mc-slot"></div><div class="yt-mc-slot"></div>' +
      '</div></div>';
    const ytObj = new CSS3DObject(ytWrap);
    ytObj.position.set(-1.4, 1.15, -1.735);
    ytObj.scale.setScalar(0.72 / 640);
    g.add(ytObj);
    this.props.s1YtObj = ytObj;

    const p1 = ZZPBR.makeParticleField(120, 0xbae6fd, 6, 3, 5, 0.04, 'dust');
    const c1 = ZZPBR.makeClouds(22, 22, 110);
    this.cloudGroups.push(c1);
    g.add(
      p1,
      c1,
      ZZPBR.makeSkyDome('#0b1830', '#183663', '#2e5485'),
      ZZPBR.makeStarfield(260),
      ZZPBR.makeMoon(20, 26, -54, 3.0, 0xe2e8f0, 0x93c5fd),
      ZZPBR.makeTerrain(180, -2.55, 26, 0x1e293b, this.tex.asphalt.bumpMap),
      buildDistantCityHorizon(-2.3, 0xfdba74, 26)
    );
    this.animatedParticles.push(p1);

    g.add(box(52, 0.2, 26, this._makeMat('asphalt', 0xffffff), 0, -2.2, -16, false));
    g.add(box(52, 0.16, 4.0, this._makeMat('concrete', 0xcbd5e1), 0, -2.01, -5.5, false));
    [-14, -5, 5, 14].forEach((lx) => {
      g.add(buildStreetLamp(lx, -2.05, -7.0, 0xfdba74, -Math.PI / 2));
      const tr = buildTree(lx + 2.5, -2.05, -6.5, 0.9);
      g.add(tr);
      this.swayingTrees.push(tr);
    });
    [-18, -9, 9, 18].forEach((bx, i) => {
      g.add(buildEnhancedApartmentTower(bx, -21, 7.0, 5.2, 4 + (i % 2), i + 10).translateY(-2.1));
    });

    const w1 = ZZPBR.makeWindField(85, 32, 6, 22, -1.8, colliders);
    g.add(w1);
    this.windFields.push(w1);

    // Sculpted Exterior EMS Ambulance
    const amb = new THREE.Group();
    const ambPaint = ZZPBR.makeCarPaintMaterial(0xf8fafc, 0.22, 0.3);
    amb.add(makeBeveledBox(2.4, 1.45, 1.56, ambPaint, -0.5, 0.95, 0, 0.08, 0.03));
    amb.add(makeBeveledBox(1.15, 1.1, 1.5, ambPaint, 1.15, 0.78, 0, 0.1, 0.04));
    amb.add(box(0.06, 0.44, 1.38, ZZPBR.createLabMaterial('glass', { opacity: 0.45 }), 1.54, 1.04, 0, false));
    amb.add(box(3.42, 0.22, 1.6, ZZPBR.makeCarPaintMaterial(0xdc2626, 0.28, 0.25), -0.02, 0.88, 0));
    amb.add(makeBeveledBox(0.18, 0.16, 0.9, stdMat(0xef4444, 0.2, 0.2, 0xef4444, 2.0), 0.72, 1.74, 0, 0.03, 0.01));
    amb.add(box(0.08, 0.14, 0.24, stdMat(0xfef08a, 0.1, 0, 0xfde047, 1.8), 1.72, 0.56, -0.52, false));
    amb.add(box(0.08, 0.14, 0.24, stdMat(0xfef08a, 0.1, 0, 0xfde047, 1.8), 1.72, 0.56, 0.52, false));
    addWheels(amb, [-1.05, 1.05], [-0.74, 0.74], 0.26, 0.26);
    const sirenLight = new THREE.PointLight(0xef4444, 5.5, 18, 1.0);
    sirenLight.position.set(0, 2.0, 0);
    amb.add(sirenLight);
    amb.position.set(-16, -2.1, -11);
    g.add(amb);

    this.props.s1Amb = amb;
    this.props.s1Siren = sirenLight;
    this.sets.s1 = g;
  }

  private async _buildSetAsync(
    setId: string,
    yieldFn: () => Promise<void>,
    shouldAbort?: () => boolean
  ) {
    if (this.sets[setId]) return;
    this.ensureTexturesSync();
    if (setId === 's2') {
      const chunks = this._createS2Chunks();
      for (let i = 0; i < chunks.length; i++) {
        if (shouldAbort?.()) return;
        chunks[i]();
        if (i < chunks.length - 1) {
          await yieldFn();
        }
      }
      return;
    }
    this._buildSetOnly(setId);
  }

  private _createS2Chunks(): Array<() => void> {
    const g = new THREE.Group();
    const colliders: THREE.Object3D[] = [];
    let sparkLight!: THREE.PointLight;
    let sedan!: THREE.Group;

    return [
      () => {
        // Wide two-way city boulevard asphalt + North & South raised sidewalks
        g.add(box(76, 0.2, 42, this._makeMat('asphalt', 0xffffff), 0, -0.1, 0, false));
        g.add(box(76, 0.08, 7.2, this._makeMat('concrete', 0xcbd5e1), 0, 0.04, -7.8, false));
        g.add(box(76, 0.08, 7.6, this._makeMat('concrete', 0xcbd5e1), 0, 0.04, 6.8, false));

        // Zebra Crosswalk & Double Yellow Road Divider Lines
        const stripeMat = stdMat(0xe2e8f0, 0.78);
        for (let z = -2.4; z <= 2.4; z += 0.96) {
          g.add(box(2.2, 0.02, 0.44, stripeMat, 0, 0.015, z, false));
        }
        const laneMat = stdMat(0xf59e0b, 0.75);
        for (let x = -34; x <= 34; x += 3.5) {
          if (Math.abs(x) < 2.2) continue;
          g.add(box(1.9, 0.018, 0.14, laneMat, x, 0.012, 0, false));
        }

        g.add(buildStreetLamp(-3.4, 0, -4.4, 0xfde68a, -Math.PI / 2));
        g.add(buildStreetLamp(-13.5, 0, -4.4, 0xfde68a, -Math.PI / 2));
        g.add(buildStreetLamp(13.8, 0, -4.4, 0xfde68a, -Math.PI / 2));
        g.add(buildStreetLamp(-8.5, 0, 3.6, 0xfde68a, Math.PI / 2));
        g.add(buildStreetLamp(8.5, 0, 3.6, 0xfde68a, Math.PI / 2));
        [
          [-7.6, -5.2, 1.05],
          [-1.4, -5.5, 0.92],
          [11.8, -5.4, 1.0],
          [-15.5, 3.6, 0.95],
          [13.5, 3.6, 1.02],
        ].forEach(([tx, tz, sc]) => {
          const tr = buildTree(tx, 0.1, tz, sc);
          g.add(tr);
          this.swayingTrees.push(tr);
        });
      },
      () => {
        g.add(buildEnhancedApartmentTower(-11.5, -16.2, 7.6, 5.4, 5, 2));
      },
      () => {
        g.add(buildEnhancedApartmentTower(14.6, -16.2, 7.6, 5.4, 6, 5));
      },
      () => {
        // Commercial Street Block (Cafe + Bakery + Supermarket + Roadside Billboard + Crosswalk Sign)
        g.add(buildCommercialBlock(-6.2, 7.2));
      },
      () => {
        // Dynamic Multi-Lane Traffic Cars + 3D Red/Green Traffic Lights
        const trafficSys = createTrafficSystem();
        g.add(trafficSys.group);
        this.props.s2Traffic = trafficSys;

        // Animated Dogs, Cats & Sparrows on sidewalks & canopies
        const streetAnimals = createStreetAnimals();
        g.add(streetAnimals.group);
        this.props.s2Animals = streetAnimals;

        sparkLight = new THREE.PointLight(0x60a5fa, 0, 16, 1.0);
        sparkLight.position.set(-3.4, 2.4, -4.2);
        g.add(sparkLight);
        sedan = buildExtrudedSedan(0x64748b);
        sedan.position.set(-5.8, 0, -3.5);
        sedan.rotation.y = 0.35;
        g.add(sedan, ZZPBR.makeAOBlob(2.2, 1.2, 0.72).translateX(-5.8).translateZ(-3.5));

        // Multi-puff Volumetric Crash Explosion Fireball + Sky-Rising Dissipating Smoke System
        const crashOrigin = new THREE.Vector3(-4.2, 0.85, -3.95);
        const crashGroup = new THREE.Group();
        const fireFlash = new THREE.Mesh(
          new THREE.SphereGeometry(0.9, 16, 14),
          new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0, depthWrite: false })
        );
        fireFlash.position.copy(crashOrigin);
        fireFlash.visible = false;
        crashGroup.add(fireFlash);

        const boomLight = new THREE.PointLight(0xf97316, 0, 22, 1.0);
        boomLight.position.copy(crashOrigin).setY(1.6);
        crashGroup.add(boomLight);

        const smokePuffs: Array<{
          mesh: THREE.Mesh;
          mat: THREE.MeshStandardMaterial;
          age: number;
          life: number;
          vx: number;
          vy: number;
          vz: number;
        }> = [];
        const puffGeo = new THREE.DodecahedronGeometry(0.48, 1);
        for (let i = 0; i < 16; i++) {
          const pMat = new THREE.MeshStandardMaterial({
            color: i % 3 === 0 ? 0x334155 : 0x475569,
            roughness: 0.96,
            metalness: 0.0,
            transparent: true,
            opacity: 0,
            depthWrite: false,
          });
          const pm = new THREE.Mesh(puffGeo, pMat);
          pm.position.copy(crashOrigin);
          pm.visible = false;
          crashGroup.add(pm);
          smokePuffs.push({
            mesh: pm,
            mat: pMat,
            age: (i / 16) * 2.8,
            life: 2.8 + (i % 4) * 0.45,
            vx: (Math.sin(i * 2.1) - 0.1) * 0.35,
            vy: 1.45 + (i % 5) * 0.25,
            vz: Math.cos(i * 1.7) * 0.32,
          });
        }
        // High-energy orange spark burst points around impact
        const sparkCount = 48;
        const spPos = new Float32Array(sparkCount * 3);
        const spVel: Array<[number, number, number]> = [];
        for (let i = 0; i < sparkCount; i++) {
          spPos[i * 3] = crashOrigin.x;
          spPos[i * 3 + 1] = crashOrigin.y;
          spPos[i * 3 + 2] = crashOrigin.z;
          const a = (i / sparkCount) * Math.PI * 2;
          spVel.push([Math.cos(a) * (1.8 + (i % 5) * 0.6), 2.5 + (i % 4) * 0.9, Math.sin(a) * (1.8 + (i % 3) * 0.6)]);
        }
        const spGeo = new THREE.BufferGeometry();
        spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
        const sparkMat = new THREE.PointsMaterial({
          color: 0xfbbf24,
          size: 0.14,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const sparkPts = new THREE.Points(spGeo, sparkMat);
        sparkPts.visible = false;
        crashGroup.add(sparkPts);
        g.add(crashGroup);

        this.props.s2CrashVfx = {
          origin: crashOrigin,
          fireFlash,
          boomLight,
          smokePuffs,
          sparkPts,
          sparkMat,
          spVel,
          burstTriggered: false,
          burstAge: 0,
        };
      },
      () => {
        const storeWall = this._makeMat('concrete', 0xb8c4d8);
        const storeFloor = this._makeMat('tileDark', 0xffffff);
        g.add(box(8.8, 0.014, 5.6, storeFloor, 5.5, -0.005, -8.5, false));
        const storeRoof = box(9.2, 0.25, 6.0, storeWall, 5.5, 3.85, -8.5);
        g.add(storeRoof);
        colliders.push(storeRoof);
        g.add(box(9.2, 3.8, 0.28, storeWall, 5.5, 1.9, -11.4, false));
        g.add(box(0.28, 3.8, 5.8, storeWall, 1.0, 1.9, -8.5));
        g.add(box(0.28, 3.8, 5.8, storeWall, 10.0, 1.9, -8.5));

        g.add(box(1.0, 3.8, 0.24, storeWall, 1.5, 1.9, -5.6));
        g.add(box(1.6, 1.3, 0.24, storeWall, 2.8, 3.15, -5.6));
        g.add(box(0.4, 3.8, 0.24, storeWall, 3.8, 1.9, -5.6));
        g.add(box(5.2, 0.4, 0.24, storeWall, 6.6, 0.2, -5.6));
        g.add(box(5.2, 1.15, 0.24, storeWall, 6.6, 3.225, -5.6));
        g.add(box(0.8, 3.8, 0.24, storeWall, 9.6, 1.9, -5.6));

        const glassMat = ZZPBR.createLabMaterial('glass_mirror', { color: 0xbae6fd, opacity: 0.36 });
        g.add(box(5.2, 2.25, 0.06, glassMat, 6.6, 1.525, -5.6, false));

        const storeDoor = new THREE.Group();
        storeDoor.position.set(2.8, 0, -5.56);
        storeDoor.add(box(1.56, 2.48, 0.06, glassMat, 0, 1.24, 0, false));
        storeDoor.add(box(1.56, 0.1, 0.09, ZZPBR.createLabMaterial('metal_brushed'), 0, 2.43, 0, false));
        storeDoor.add(box(0.08, 0.7, 0.12, ZZPBR.createLabMaterial('metal_brushed', { color: 0x94a3b8 }), -0.62, 1.1, 0, false));
        g.add(storeDoor);

        g.add(buildMinistopExteriorAndInterior());
        this.props.s2Sedan = sedan;
        this.props.s2Spark = sparkLight;
        this.props.s2StoreDoor = storeDoor;
      },
      () => {
        const p2 = ZZPBR.makeParticleField(160, 0xcbd5e1, 18, 4, 16, 0.06, 'dust');
        const w2 = ZZPBR.makeWindField(90, 28, 5, 22, 0.1, colliders);
        const c2 = ZZPBR.makeClouds(24, 24, 115);
        this.cloudGroups.push(c2);
        g.add(
          p2,
          w2,
          c2,
          ZZPBR.makeSkyDome('#0b1933', '#193968', '#30588c'),
          ZZPBR.makeStarfield(240),
          ZZPBR.makeMoon(-18, 25, -52, 2.8, 0xe2e8f0, 0x93c5fd),
          ZZPBR.makeTerrain(180, -0.35, 36, 0x1e293b, this.tex.asphalt.bumpMap),
          buildDistantCityHorizon(-0.2, 0x38bdf8, 28)
        );
        this.animatedParticles.push(p2);
        this.windFields.push(w2);
        this.sets.s2 = g;
      },
    ];
  }

  private _buildS2() {
    const chunks = this._createS2Chunks();
    for (let i = 0; i < chunks.length; i++) {
      chunks[i]();
    }
  }

  private _buildS3() {
    const g = new THREE.Group();
    const colliders: THREE.Object3D[] = [];
    g.add(box(24, 0.2, 28, this._makeMat('asphalt', 0xffffff), 0, -0.1, -4, false));

    const brickMat = this._makeMat('brick', 0xffffff);
    g.add(box(1.2, 5.8, 12, brickMat, -3.2, 2.9, 2));
    g.add(box(1.2, 5.8, 12, brickMat, 3.2, 2.9, 2));
    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 11, 12),
      ZZPBR.createLabMaterial('metal_brushed', { color: 0x64748b })
    );
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(-2.52, 2.2, 2);
    g.add(pipe);

    g.add(buildStreetLamp(-2.3, 0, 6.2, 0xfde68a, 0));
    const tr3 = buildTree(2.2, 0, 7.5, 0.85);
    g.add(tr3);
    this.swayingTrees.push(tr3);

    g.add(buildLobbyInterior());

    const lobbyFloor = this._makeMat('tileDark', 0xffffff);
    g.add(box(13.8, 0.014, 10.8, lobbyFloor, 0, -0.005, -9.5, false));
    const lobbyWall = this._makeMat('concrete', 0xd8e0ec);
    const lobbyCeil = box(14, 0.25, 11, lobbyWall, 0, 4.2, -9.5, false);
    g.add(lobbyCeil);
    colliders.push(lobbyCeil);
    g.add(box(0.4, 4.2, 11, lobbyWall, -6.8, 2.1, -9.5));
    g.add(box(0.4, 4.2, 11, lobbyWall, 6.8, 2.1, -9.5));
    addWallWithDoorX(g, -6.8, 6.8, -4.0, 4.2, 0.32, lobbyWall, -1.4, 1.4, 2.8);
    addWallWithDoorX(g, -6.8, 6.8, -15.0, 4.2, 0.4, lobbyWall, 2.6, 4.4, 2.6);
    g.add(box(2.6, 4.2, 2.8, lobbyWall, 1.9, 2.1, -16.4));
    g.add(box(0.3, 4.2, 2.8, lobbyWall, 4.8, 2.1, -16.4));
    g.add(box(2.6, 4.2, 0.3, lobbyWall, 3.5, 2.1, -17.8));
    for (let s = 0; s < 5; s++) {
      g.add(makeBeveledBox(1.8, 0.24, 0.42, stdMat(0x334155, 0.7), 3.5, 0.12 + s * 0.24, -15.4 - s * 0.4, 0.02, 0.008));
    }
    const exitSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 0.42),
      new THREE.MeshBasicMaterial({
        map: makeArchitecturalSignTexture('EXIT • CẦU THANG', 'LỐI THOÁT HIỂM ↑', '#7f1d1d', '#fecaca', '#ef4444'),
      })
    );
    exitSign.position.set(3.5, 2.95, -14.78);
    g.add(exitSign);

    const exitCone = ZZPBR.makeVolumetricCone(0xef4444, 0.15, 2.0, 3.6, 0.1);
    exitCone.position.set(3.5, 1.8, -13.5);
    g.add(exitCone);

    const exitLight = new THREE.PointLight(0xef4444, 1.6, 18, 1.0);
    exitLight.position.set(3.5, 3.2, -13.5);
    const lobbyLight = new THREE.PointLight(0xfef3c7, 4.8, 22, 1.0);
    lobbyLight.position.set(0, 3.6, -9.5);
    g.add(exitLight, lobbyLight);

    const p3 = ZZPBR.makeParticleField(220, 0x94a3b8, 12, 6, 14, 0.055, 'rain');
    p3.userData.colliders = colliders;
    const w3 = ZZPBR.makeWindField(70, 14, 5, 14, 0.1, colliders);
    const c3 = ZZPBR.makeClouds(20, 22, 100);
    this.cloudGroups.push(c3);
    g.add(
      p3,
      w3,
      c3,
      ZZPBR.makeSkyDome('#0a162d', '#15315c', '#264978'),
      ZZPBR.makeStarfield(240),
      ZZPBR.makeMoon(18, 28, -42, 2.6, 0xe2e8f0, 0x60a5fa),
      ZZPBR.makeTerrain(160, -0.35, 18, 0x1c2536, this.tex.asphalt.bumpMap),
      buildDistantCityHorizon(-0.2, 0xf97316, 22)
    );
    this.animatedParticles.push(p3);
    this.windFields.push(w3);

    this.props.s3LobbyLight = lobbyLight;
    this.props.s3ExitLight = exitLight;
    this.sets.s3 = g;
  }

  private _buildS4() {
    const g = new THREE.Group();
    const floorMat = this._makeMat('tileDark', 0xffffff);
    const wallMat = this._makeMat('concrete', 0xdde5f0);

    g.add(box(12.2, 0.2, 11.2, floorMat, 0, -0.1, 0, false));
    g.add(box(12.2, 0.2, 11.2, wallMat, 0, 3.7, 0, false));
    g.add(box(12.2, 3.6, 0.3, wallMat, 0, 1.8, -5.5));
    g.add(box(12.2, 3.6, 0.3, wallMat, 0, 1.8, 5.5));
    g.add(box(0.3, 3.6, 11.2, wallMat, -6.0, 1.8, 0));
    g.add(box(0.3, 3.6, 11.2, wallMat, 6.0, 1.8, 0));

    for (let s = 0; s < 5; s++) {
      g.add(makeBeveledBox(1.8, 0.22, 0.48, stdMat(0x334155, 0.7), -4.6, 0.11 + s * 0.22, 2.8 + s * 0.44, 0.02, 0.008));
    }

    g.add(box(3.875, 3.6, 0.28, wallMat, -4.06, 1.8, 1.5));
    g.add(box(2.5, 0.72, 0.28, wallMat, -0.875, 3.24, 1.5));
    g.add(box(5.625, 1.12, 0.28, wallMat, 3.18, 0.56, 1.5));
    g.add(box(5.625, 0.72, 0.28, wallMat, 3.18, 3.24, 1.5));
    g.add(box(0.625, 1.76, 0.28, wallMat, 5.68, 2.0, 1.5));

    g.add(buildGuardRoomInterior());
    const radV = new NanoVoxel(0.022);
    radV.fill(-8, 0, -4, 8, 9, 4, 0x1f2937);
    radV.fill(-6, 5, 4, 2, 7, 4, 0x22c55e, true);
    radV.fill(-6, 1, 4, 6, 3, 4, 0x090d16);
    radV.fill(6, 10, 0, 6, 18, 0, 0x0f172a);
    const radGroup = new THREE.Group();
    radV.flushTo(radGroup);
    radGroup.position.set(2.55, 0.89, -2.25);
    g.add(radGroup);

    g.add(box(5.0, 1.76, 0.08, ZZPBR.createLabMaterial('glass', { opacity: 0.25 }), 2.875, 2.0, 1.5));
    const shutter = box(2.52, 2.88, 0.16, ZZPBR.createLabMaterial('metal_brushed'), -0.875, 2.88, 1.5);
    const guardLamp = new THREE.PointLight(0xf8fafc, 4.8, 18, 1.0);
    guardLamp.position.set(0, 3.3, -1.5);
    g.add(shutter, guardLamp);

    this.props.s4Shutter = shutter;
    this.sets.s4 = g;
  }

  private _buildS5() {
    const g = new THREE.Group();
    const conc = this._makeMat('concrete', 0xa6b2c6);
    g.add(box(32, 0.2, 32, conc, 0, -0.1, 0, false));
    g.add(box(32, 0.2, 32, conc, 0, 4.2, 0, false));
    g.add(box(32, 4.2, 0.4, conc, 0, 2.1, -15.8));
    g.add(box(0.4, 4.2, 32, conc, -15.8, 2.1, 0));
    g.add(box(0.4, 4.2, 32, conc, 15.8, 2.1, 0));
    addWallWithDoorX(g, -15.8, 15.8, 8.5, 4.2, 0.4, conc, 3.2, 5.2, 2.6);
    g.add(buildGarageDetails());
    const exitSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 0.46),
      new THREE.MeshBasicMaterial({
        map: makeArchitecturalSignTexture('LỐI THOÁT ↑', 'CẦU THANG BỘ', '#064e3b', '#34d399', '#10b981'),
      })
    );
    exitSign.position.set(4.2, 3.0, 8.28);
    exitSign.rotation.y = Math.PI;
    g.add(exitSign);

    [
      [-5, -4],
      [5, -4],
      [-5, 4],
      [5, 4],
    ].forEach(([x, z]) => {
      g.add(makeBeveledBox(0.95, 4.2, 0.95, this._makeMat('concrete', 0xcbd5e1), x, 2.1, z, 0.04, 0.02));
      g.add(box(0.98, 0.26, 0.98, stdMat(0xeab308, 0.5), x, 1.1, z));
    });

    // High-detail open-bay Ambulance in Parking Garage
    const amb = new THREE.Group();
    const ambW = ZZPBR.makeCarPaintMaterial(0xe2e8f0, 0.24, 0.28);
    amb.add(makeBeveledBox(2.25, 1.75, 1.7, ambW, 0, 1.15, -1.4, 0.1, 0.03));
    amb.add(box(1.9, 0.52, 0.08, ZZPBR.createLabMaterial('glass', { opacity: 0.48 }), 0, 1.55, -2.26, false));
    amb.add(makeBeveledBox(0.14, 1.85, 2.8, ambW, -1.05, 1.32, 0.85, 0.04, 0.015));
    amb.add(makeBeveledBox(0.14, 1.85, 2.8, ambW, 1.05, 1.32, 0.85, 0.04, 0.015));
    amb.add(makeBeveledBox(2.25, 0.18, 2.8, ambW, 0, 2.25, 0.85, 0.06, 0.02));
    amb.add(box(2.25, 0.22, 2.8, stdMat(0x334155, 0.7), 0, 0.45, 0.85));
    amb.add(makeBeveledBox(0.28, 1.1, 1.8, stdMat(0xcbd5e1, 0.45, 0.3), -0.82, 1.25, 0.6, 0.02, 0.01));
    amb.add(makeBeveledBox(0.28, 0.6, 1.2, stdMat(0xdc2626, 0.4, 0.2), 0.82, 1.45, 0.4, 0.02, 0.01));
    const ambRed = ZZPBR.makeCarPaintMaterial(0xdc2626, 0.28, 0.2);
    amb.add(box(2.27, 0.22, 2.82, ambRed, 0, 1.15, 0.85));
    amb.add(makeBeveledBox(0.9, 0.16, 0.26, stdMat(0xef4444, 0.2, 0.2, 0xef4444, 1.5), 0, 2.38, -0.8, 0.04, 0.015));

    const hingeMat = ZZPBR.createLabMaterial('metal_brushed', { color: 0x64748b });
    const ambDoorGlass = ZZPBR.createLabMaterial('glass', { opacity: 0.45 });
    const dLHinge = new THREE.Group();
    dLHinge.position.set(-1.05, 1.32, 2.21);
    dLHinge.add(makeBeveledBox(1.04, 1.74, 0.09, ambW, 0.51, 0, 0, 0.03, 0.01));
    dLHinge.add(box(1.04, 0.22, 0.105, ambRed, 0.51, -0.17, 0, false));
    dLHinge.add(box(0.56, 0.52, 0.105, ambDoorGlass, 0.56, 0.34, 0, false));
    dLHinge.add(box(0.08, 0.14, 0.12, hingeMat, 0, 0.55, 0.02, false));
    dLHinge.add(box(0.08, 0.14, 0.12, hingeMat, 0, -0.55, 0.02, false));
    dLHinge.rotation.y = -1.85;

    const dRHinge = new THREE.Group();
    dRHinge.position.set(1.05, 1.32, 2.21);
    dRHinge.add(makeBeveledBox(1.04, 1.74, 0.09, ambW, -0.51, 0, 0, 0.03, 0.01));
    dRHinge.add(box(1.04, 0.22, 0.105, ambRed, -0.51, -0.17, 0, false));
    dRHinge.add(box(0.56, 0.52, 0.105, ambDoorGlass, -0.56, 0.34, 0, false));
    dRHinge.add(box(0.08, 0.14, 0.12, hingeMat, 0, 0.55, 0.02, false));
    dRHinge.add(box(0.08, 0.14, 0.12, hingeMat, 0, -0.55, 0.02, false));
    dRHinge.rotation.y = 1.85;
    amb.add(dLHinge, dRHinge);

    addWheels(amb, [-1.05, 1.05], [-1.4, 1.4], 0.32, 0.32);
    amb.add(makeBeveledBox(0.62, 0.32, 1.75, ZZPBR.makeLeatherPhysicalMaterial(0x0f172a), -0.4, 0.72, 1.15, 0.04, 0.015));
    amb.add(makeBeveledBox(0.62, 0.32, 1.75, ZZPBR.makeLeatherPhysicalMaterial(0x0f172a), 0.4, 0.72, 1.05, 0.04, 0.015));
    amb.position.set(-1.5, 0, -3.8);
    amb.rotation.y = 0.28;
    g.add(amb);

    const garageLampN = new THREE.PointLight(0xdbeafe, 5.2, 26, 1.0);
    garageLampN.position.set(-3.0, 3.7, -3.5);
    const garageLampS = new THREE.PointLight(0xe0f2fe, 4.8, 26, 1.0);
    garageLampS.position.set(3.0, 3.7, 3.5);

    const tab = makeBeveledBox(0.3, 0.03, 0.4, stdMat(0x0f172a, 0.25, 0.4, 0x38bdf8, 1.4), 0.3, 0.02, -0.9, 0.02, 0.006);
    const p5 = ZZPBR.makeParticleField(150, 0x94a3b8, 16, 4, 16, 0.06, 'dust');
    g.add(garageLampN, garageLampS, tab, p5);
    this.animatedParticles.push(p5);

    this.props.s5Tablet = tab;
    this.sets.s5 = g;
  }

  private _buildS6_7() {
    const g = new THREE.Group();
    const colliders: THREE.Object3D[] = [];
    const roofMat = this._makeMat('concrete', 0xc2cde0);
    g.add(box(24, 0.4, 22, roofMat, 0, -0.2, 0, false));
    g.add(box(17.5, 1.15, 0.35, roofMat, -3.25, 0.57, -10.8));
    g.add(box(3.5, 1.15, 0.35, roofMat, 10.25, 0.57, -10.8));
    g.add(box(0.35, 1.15, 22, roofMat, -11.8, 0.57, 0));
    g.add(box(0.35, 1.15, 22, roofMat, 11.8, 0.57, 0));
    g.add(buildRooftopDetails());

    const bridgeDeck = this._makeMat('tileDark', 0xffffff);
    const railMat = ZZPBR.createLabMaterial('metal_brushed');
    g.add(box(3.2, 0.25, 21.2, bridgeDeck, 7.0, -0.125, -21.4, false));
    g.add(box(0.09, 1.05, 21.2, railMat, 5.45, 0.52, -21.4));
    g.add(box(0.09, 1.05, 21.2, railMat, 8.55, 0.52, -21.4));
    const bridgeSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 0.62),
      new THREE.MeshBasicMaterial({
        map: makeArchitecturalSignTexture('CẦU NỐI THÁP B →', 'LỐI THOÁT SÂN THƯỢNG', '#064e3b', '#34d399', '#10b981'),
      })
    );
    bridgeSign.position.set(7.0, 2.2, -10.8);
    g.add(bridgeSign);

    addWallWithDoorX(g, -7.5, -2.6, 3.74, 3.2, 0.28, roofMat, -4.3, -3.05, 2.35);
    g.add(box(0.28, 3.2, 3.76, roofMat, -7.5, 1.6, 5.62));
    g.add(box(0.28, 3.2, 3.76, roofMat, -2.6, 1.6, 5.62));
    g.add(box(5.18, 3.2, 0.28, roofMat, -5.05, 1.6, 7.5));
    const pentRoof = box(5.18, 0.25, 4.0, roofMat, -5.05, 3.2, 5.62);
    g.add(pentRoof);
    colliders.push(pentRoof);
    for (let s = 0; s < 5; s++) {
      g.add(makeBeveledBox(1.5, 0.2, 0.45, stdMat(0x334155, 0.75), -5.3, 0.1 - s * 0.22, 4.6 + s * 0.48, 0.02, 0.008));
    }
    const stairLight = new THREE.PointLight(0xef4444, 4.2, 12, 1.0);
    stairLight.position.set(-3.7, 2.5, 5.0);
    g.add(stairLight);

    const door = new THREE.Group();
    door.position.set(-4.3, 0, 3.74);
    door.add(makeBeveledBox(1.25, 2.35, 0.12, ZZPBR.createLabMaterial('metal_brushed'), 0.625, 1.175, 0, 0.02, 0.008));
    g.add(door);

    const bar = box(1.65, 0.08, 0.08, ZZPBR.createLabMaterial('metal_brushed', { color: 0x94a3b8 }), -3.6, 1.15, 3.56);
    bar.visible = false;
    g.add(bar);

    [-26, -15, -4, 15, 26].forEach((bx, i) => {
      g.add(buildApartmentTower(bx, -22, -36, 6 + (i % 3), 0xea580c, this.tex));
    });

    // High-detail Rescue Helicopter with skids, bubble canopy & dual-blade rotor
    const heli1 = new THREE.Group();
    const heliMat = ZZPBR.makeCarPaintMaterial(0x1e293b, 0.26, 0.65);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 18), heliMat);
    body.scale.set(0.96, 0.88, 1.85);
    const canopy = new THREE.Mesh(
      new THREE.SphereGeometry(0.86, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
      ZZPBR.createLabMaterial('glass', { color: 0x38bdf8, opacity: 0.48 })
    );
    canopy.rotation.x = Math.PI / 2;
    canopy.position.set(0, 0.08, 0.72);
    const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 2.9, 12), heliMat);
    tailBoom.rotation.x = Math.PI / 2;
    tailBoom.position.set(0, 0.18, -2.45);
    const fin = makeBeveledBox(0.08, 0.78, 0.48, ZZPBR.makeCarPaintMaterial(0xdc2626, 0.3, 0.4), 0, 0.52, -3.75, 0.03, 0.01);
    const skidMat = ZZPBR.createLabMaterial('metal_brushed', { color: 0x64748b });
    [-0.72, 0.72].forEach((sx) => {
      const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 10), skidMat);
      skid.rotation.x = Math.PI / 2;
      skid.position.set(sx, -1.05, 0.1);
      heli1.add(skid);
    });
    const rotor = new THREE.Group();
    rotor.position.y = 0.94;
    rotor.add(box(5.8, 0.04, 0.24, ZZPBR.createLabMaterial('metal_brushed', { color: 0x94a3b8 }), 0, 0, 0, false));
    rotor.add(box(0.24, 0.04, 5.8, ZZPBR.createLabMaterial('metal_brushed', { color: 0x94a3b8 }), 0, 0, 0, false));
    this.spinners.push(rotor);
    heli1.add(body, canopy, tailBoom, fin, rotor);
    heli1.position.set(-6, 7.5, -22);

    const p6 = ZZPBR.makeParticleField(220, 0xf97316, 22, 8, 22, 0.085, 'ember');
    const w6 = ZZPBR.makeWindField(105, 26, 6, 24, 0.2, colliders);
    const c6 = ZZPBR.makeClouds(26, 24, 120);
    this.cloudGroups.push(c6);
    g.add(
      heli1,
      p6,
      w6,
      c6,
      ZZPBR.makeSkyDome('#0a162d', '#17335e', '#4b283f'),
      ZZPBR.makeStarfield(280),
      ZZPBR.makeMoon(22, 26, -55, 3.4, 0xf1f5f9, 0x93c5fd),
      ZZPBR.makeTerrain(180, -22.2, 28, 0x1c2536, this.tex.asphalt.bumpMap),
      buildDistantCityHorizon(-22, 0xf97316, 28)
    );
    this.animatedParticles.push(p6);
    this.windFields.push(w6);

    this.props.s6Door = door;
    this.props.s7Bar = bar;
    this.props.s6Heli = heli1;
    this.sets.s6 = g;
  }

  private _buildS8() {
    const g = new THREE.Group();
    const colliders: THREE.Object3D[] = [];
    const deckMat = this._makeMat('tileDark', 0xffffff);
    const railMat = ZZPBR.createLabMaterial('metal_brushed');
    // 1. Tower B Safe Landing Platform (attached firmly to Tower B doorway, does not collapse)
    const safeDeck = new THREE.Group();
    safeDeck.add(box(3.8, 0.32, 3.2, deckMat, 0, -0.16, -10.6, false));
    safeDeck.add(box(0.09, 1.08, 3.2, railMat, -1.78, 0.54, -10.6));
    safeDeck.add(box(0.09, 1.08, 3.2, railMat, 1.78, 0.54, -10.6));
    safeDeck.add(box(0.12, 1.15, 0.12, railMat, -1.78, 0.56, -9.1));
    safeDeck.add(box(0.12, 1.15, 0.12, railMat, 1.78, 0.56, -9.1));
    g.add(safeDeck);

    // 2. Main Collapsible Skybridge Span (from z = -9.0 to z = 10.1, length 19.1m)
    const bridgeSpan = new THREE.Group();
    bridgeSpan.name = 's8_collapsible_bridge';

    // Main steel deck sections (excluding fractured plank at z ~ 1.5)
    // Section A (North of crack: z = -9.0 to 0.8)
    bridgeSpan.add(box(3.5, 0.28, 9.8, deckMat, 0, -0.14, -4.1, false));
    // Section B (South of crack: z = 2.2 to 10.1)
    bridgeSpan.add(box(3.5, 0.28, 7.9, deckMat, 0, -0.14, 6.15, false));
    // Bridge side left/right deck edges
    bridgeSpan.add(box(0.8, 0.28, 1.4, deckMat, -1.35, -0.14, 1.5, false));
    bridgeSpan.add(box(0.8, 0.28, 1.4, deckMat, 1.35, -0.14, 1.5, false));

    // Under-deck steel longitudinal I-beam trusses
    const trussMat = ZZPBR.createLabMaterial('metal_brushed', { color: 0x475569 });
    bridgeSpan.add(box(0.22, 0.65, 19.1, trussMat, -1.6, -0.45, 0.55));
    bridgeSpan.add(box(0.22, 0.65, 19.1, trussMat, 1.6, -0.45, 0.55));
    for (let tz = -8.5; tz <= 9.5; tz += 2.2) {
      bridgeSpan.add(box(3.4, 0.18, 0.22, trussMat, 0, -0.42, tz));
    }

    // Safety railings along collapsible span
    bridgeSpan.add(box(0.09, 1.08, 19.1, railMat, -1.68, 0.54, 0.55));
    bridgeSpan.add(box(0.09, 1.08, 19.1, railMat, 1.68, 0.54, 0.55));
    for (let rz = -8.5; rz <= 9.5; rz += 2.2) {
      bridgeSpan.add(box(0.12, 1.15, 0.12, railMat, -1.68, 0.56, rz));
      bridgeSpan.add(box(0.12, 1.15, 0.12, railMat, 1.68, 0.56, rz));
    }

    // 3. Fractured / Weakened Steel Plank at z ~ 1.5 (sags down when Nam trips)
    const plankMat = ZZPBR.createLabMaterial('metal_brushed', { color: 0xd97706, roughness: 0.45 });
    const plankBroken = new THREE.Group();
    plankBroken.position.set(0.35, -0.02, 1.5);
    const plankMesh = box(1.8, 0.14, 1.35, plankMat, 0, -0.07, 0, false);
    // Add realistic steel hazard ribs
    for (let r = -0.5; r <= 0.5; r += 0.25) {
      plankMesh.add(box(1.7, 0.02, 0.04, trussMat, 0, 0.01, r));
    }
    plankBroken.add(plankMesh);
    bridgeSpan.add(plankBroken);

    g.add(bridgeSpan);

    const towerMat = this._makeMat('concrete', 0xc2cde0);
    g.add(box(12, 0.35, 8, towerMat, 0, -0.18, 14, false));
    addWallWithDoorX(g, -6, 6, 10.1, 1.2, 0.3, towerMat, -1.7, 1.7, 1.2);

    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 1.25, 14),
      ZZPBR.createLabMaterial('metal_brushed', { color: 0x94a3b8 })
    );
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(-0.4, 0.05, 1.5);
    g.add(pipe);

    addWallWithDoorX(g, -5.0, 5.0, -12.2, 4.5, 0.4, towerMat, -0.9, 0.9, 2.5);
    g.add(box(10, 0.3, 5, deckMat, 0, -0.15, -14.7, false));
    const tbRoof = box(10, 0.3, 5, towerMat, 0, 4.5, -14.7, false);
    g.add(tbRoof);
    colliders.push(tbRoof);
    g.add(box(10, 4.5, 0.4, towerMat, 0, 2.25, -17.2));
    g.add(box(0.4, 4.5, 5, towerMat, -4.8, 2.25, -14.7));
    g.add(box(0.4, 4.5, 5, towerMat, 4.8, 2.25, -14.7));

    const tbDoor = makeBeveledBox(1.85, 2.5, 0.16, railMat, 1.6, 1.25, -12.05, 0.02, 0.008);
    g.add(tbDoor);

    [-22, -11, 11, 22].forEach((bx, i) => {
      g.add(buildApartmentTower(bx, -20, -24, 6 + (i % 2), 0xea580c, this.tex));
    });

    const p8 = ZZPBR.makeParticleField(220, 0xf97316, 16, 6, 24, 0.085, 'ember');
    const w8 = ZZPBR.makeWindField(105, 20, 5, 24, 0.2, colliders);
    const c8 = ZZPBR.makeClouds(24, 24, 115);
    this.cloudGroups.push(c8);
    g.add(
      p8,
      w8,
      c8,
      ZZPBR.makeSkyDome('#0a162d', '#17335e', '#4b283f'),
      ZZPBR.makeStarfield(240),
      ZZPBR.makeMoon(-24, 24, -52, 3.2, 0xf1f5f9, 0x93c5fd),
      ZZPBR.makeTerrain(180, -20.2, 26, 0x1c2536, this.tex.asphalt.bumpMap),
      buildDistantCityHorizon(-20, 0xf97316, 26)
    );
    this.animatedParticles.push(p8);
    this.windFields.push(w8);

    this.props.s8Pipe = pipe;
    this.props.s8Door = tbDoor;
    this.props.s8BridgeSpan = bridgeSpan;
    this.props.s8PlankBroken = plankBroken;
    this.props.s8SafeDeck = safeDeck;
    this.sets.s8 = g;
  }

  private _buildS9() {
    const g = new THREE.Group();
    const floorMat = this._makeMat('tileDark', 0xffffff);
    const wallMat = this._makeMat('concrete', 0xd2dce8);
    g.add(box(11, 0.2, 10, floorMat, 0, -0.1, 0, false));
    g.add(box(11, 0.2, 10, wallMat, 0, 3.7, 0, false));
    g.add(box(11, 3.6, 0.3, wallMat, 0, 1.8, -4.8));
    g.add(box(11, 3.6, 0.3, wallMat, 0, 1.8, 4.8));
    g.add(box(0.3, 3.6, 10, wallMat, -5.4, 1.8, 0));
    addWallWithDoorZ(g, -5.0, 5.0, 5.4, 3.6, 0.3, wallMat, -2.4, -0.8, 2.5);
    const labSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.45, 0.42),
      new THREE.MeshBasicMaterial({
        map: makeArchitecturalSignTexture('XUỐNG Z-LAB ↓', 'KHU VỰC HẠN CHẾ', '#0f172a', '#38bdf8', '#0ea5e9'),
      })
    );
    labSign.position.set(5.23, 2.75, -1.6);
    labSign.rotation.y = -Math.PI / 2;
    const cmdLamp = new THREE.PointLight(0xe0f2fe, 4.8, 18, 1.0);
    cmdLamp.position.set(0, 3.35, -0.5);
    g.add(labSign, cmdLamp);
    g.add(buildCommandRoomInterior());
    this.sets.s9 = g;
  }

  private _buildS10() {
    const g = new THREE.Group();
    const labFloor = this._makeMat('tileLab', 0xffffff);
    const wallMat = this._makeMat('concrete', 0xb8c5d8);
    const metalMat = ZZPBR.createLabMaterial('metal_brushed', { color: 0x1e293b, roughness: 0.32, metalness: 0.88 });
    const hazardMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42, metalness: 0.15 });
    const glassMat = ZZPBR.createLabMaterial('glass', { color: 0x38bdf8, opacity: 0.28 });
    const shardMat = stdMat(0xbae6fd, 0.08, 0.22, 0x38bdf8, 0.14, true, 0.72);

    // Room shell: clean bio-lab (West) and quarantine holding corridor (East)
    g.add(box(16, 0.2, 18, labFloor, 0, -0.1, 0, false));
    g.add(box(16, 0.2, 18, wallMat, 0, 4.1, 0, false));
    g.add(box(0.3, 4.0, 18, wallMat, -7.8, 2.0, 0));
    g.add(box(0.3, 4.0, 18, wallMat, 7.6, 2.0, 0));
    addWallWithDoorX(g, -7.8, 7.6, -8.5, 4.0, 0.3, wallMat, -1.4, 1.4, 2.7);
    g.add(box(4.4, 0.2, 3.6, labFloor, 0, -0.1, -10.3, false));
    g.add(box(4.4, 4.0, 0.3, wallMat, 0, 2.0, -12.1));
    g.add(box(0.3, 4.0, 3.6, wallMat, -2.1, 2.0, -10.3));
    g.add(box(0.3, 4.0, 3.6, wallMat, 2.1, 2.0, -10.3));

    // Observation Partition along X = 3.2 separating Bio-Lab from Quarantine Holding
    // Structural steel bulkheads
    g.add(box(0.24, 0.46, 17.5, metalMat, 3.2, 0.23, 0.25));
    g.add(box(0.24, 0.58, 17.5, metalMat, 3.2, 3.71, 0.25));
    [-8.5, -5.2, -2.6, 0.6, 4.2, 7.6].forEach((pz) => {
      g.add(box(0.28, 4.0, 0.24, metalMat, 3.2, 2.0, pz));
    });

    // Fixed reinforced containment glass panes
    g.add(box(0.08, 2.92, 3.3, glassMat, 3.2, 1.95, -6.85));
    g.add(box(0.08, 2.92, 2.6, glassMat, 3.2, 1.95, -3.9));
    g.add(box(0.08, 2.92, 3.6, glassMat, 3.2, 1.95, 2.4));
    g.add(box(0.08, 2.92, 3.4, glassMat, 3.2, 1.95, 5.9));

    // =========================================================================
    // Central Observation Breach Window (z = -2.6 to 0.6, center z = -1.0)
    // =========================================================================
    // Reinforced steel frame surrounding the breach opening
    const sill = box(0.26, 0.08, 3.2, metalMat, 3.2, 0.48, -1.0);
    const header = box(0.26, 0.08, 3.2, metalMat, 3.2, 3.42, -1.0);
    const jambL = box(0.26, 2.94, 0.08, metalMat, 3.2, 1.95, -2.6);
    const jambR = box(0.26, 2.94, 0.08, metalMat, 3.2, 1.95, 0.6);
    // Hazard warning border trims
    const hazBottom = box(0.28, 0.03, 3.2, hazardMat, 3.2, 0.53, -1.0);
    const hazTop = box(0.28, 0.03, 3.2, hazardMat, 3.2, 3.37, -1.0);
    g.add(sill, header, jambL, jambR, hazBottom, hazTop);

    // Intact Observation Glass Window Group
    const s10GlassIntact = new THREE.Group();
    const intactPane = box(0.08, 2.86, 3.12, glassMat, 3.2, 1.95, -1.0);
    const mullionH = box(0.12, 0.045, 3.12, metalMat, 3.2, 1.95, -1.0);
    const mullionV = box(0.12, 2.86, 0.045, metalMat, 3.2, 1.95, -1.0);
    s10GlassIntact.add(intactPane, mullionH, mullionV);
    g.add(s10GlassIntact);

    // Shattered Glass and Breach Geometry Group
    const s10GlassShattered = new THREE.Group();
    s10GlassShattered.visible = false;

    // 1. Jagged perimeter teeth protruding inward from outer steel frame
    const makeTooth = (w: number, h: number, x: number, y: number, z: number, rz: number, ry = 0) => {
      const toothGeo = new THREE.ConeGeometry(w, h, 3);
      const toothMesh = new THREE.Mesh(toothGeo, shardMat);
      toothMesh.position.set(x, y, z);
      toothMesh.rotation.set(0, ry, rz);
      return toothMesh;
    };
    // Bottom sill jagged teeth
    for (let i = 0; i < 9; i++) {
      const tz = -2.4 + i * 0.35 + (Math.sin(i * 3) * 0.06);
      const th = 0.18 + ((i * 7) % 5) * 0.045;
      s10GlassShattered.add(makeTooth(0.12, th, 3.2, 0.52 + th / 2, tz, 0));
    }
    // Top header jagged teeth
    for (let i = 0; i < 9; i++) {
      const tz = -2.4 + i * 0.35 + (Math.cos(i * 4) * 0.05);
      const th = 0.22 + ((i * 5) % 4) * 0.05;
      s10GlassShattered.add(makeTooth(0.14, th, 3.2, 3.38 - th / 2, tz, Math.PI));
    }
    // Left jamb teeth
    for (let i = 0; i < 6; i++) {
      const ty = 0.8 + i * 0.42;
      const th = 0.20 + (i % 3) * 0.06;
      s10GlassShattered.add(makeTooth(0.12, th, 3.2, ty, -2.56 + th / 2, -Math.PI / 2));
    }
    // Right jamb teeth
    for (let i = 0; i < 6; i++) {
      const ty = 0.8 + i * 0.42;
      const th = 0.22 + ((i + 1) % 3) * 0.06;
      s10GlassShattered.add(makeTooth(0.12, th, 3.2, ty, 0.56 - th / 2, Math.PI / 2));
    }

    // 2. Physical 3D shards scattered on the floor of both lab and holding corridor
    for (let i = 0; i < 48; i++) {
      const fx = 3.2 - 0.2 - ((i * 17) % 24) * 0.09 - Math.random() * 0.15; // scattered inward into lab x: 1.0 -> 3.0
      const fz = -2.3 + ((i * 13) % 30) * 0.09;
      const sw = 0.06 + (i % 5) * 0.025;
      const sl = 0.08 + ((i * 3) % 6) * 0.035;
      const shard = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.015, sl), shardMat);
      shard.position.set(fx, 0.008, fz);
      shard.rotation.y = (i * 1.37) % Math.PI;
      shard.rotation.x = (i % 2 === 0 ? 0.02 : -0.02);
      s10GlassShattered.add(shard);
    }
    // Corridor side floor shards
    for (let i = 0; i < 18; i++) {
      const fx = 3.35 + (i % 6) * 0.18;
      const fz = -2.1 + (i % 9) * 0.28;
      const shard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 0.09), shardMat);
      shard.position.set(fx, 0.008, fz);
      shard.rotation.y = i * 0.8;
      s10GlassShattered.add(shard);
    }

    // 3. Dynamic flying burst shards group (ejected inward upon shatter)
    const flyingShards: { mesh: THREE.Mesh; vx: number; vy: number; vz: number; vrx: number; vry: number; initX: number; initY: number; initZ: number }[] = [];
    for (let i = 0; i < 22; i++) {
      const bGeo = new THREE.ConeGeometry(0.08 + (i % 3) * 0.03, 0.22 + (i % 4) * 0.05, 3);
      const bMesh = new THREE.Mesh(bGeo, shardMat);
      const ix = 3.18;
      const iy = 1.0 + (i % 7) * 0.32;
      const iz = -2.2 + (i % 9) * 0.3;
      bMesh.position.set(ix, iy, iz);
      bMesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      s10GlassShattered.add(bMesh);
      flyingShards.push({
        mesh: bMesh,
        vx: - (1.6 + ((i * 5) % 8) * 0.35), // Explodes inward towards -X (into lab)
        vy: 0.8 + ((i * 3) % 5) * 0.35,
        vz: ((i % 5) - 2) * 0.45,
        vrx: 4 + (i % 4) * 2,
        vry: 5 + (i % 3) * 2,
        initX: ix,
        initY: iy,
        initZ: iz,
      });
    }

    g.add(s10GlassShattered);

    // Bio-pod tanks in laboratory
    const podGlassMat = stdMat(0x0ea5e9, 0.1, 0.2, 0x38bdf8, 0.95, true, 0.48);
    [
      [-5.2, -5.0],
      [-5.2, -1.5],
    ].forEach(([x, z]) => {
      const pod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.68, 2.85, 22),
        podGlassMat
      );
      pod.position.set(x, 1.45, z);
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 18), stdMat(0xbae6fd, 0.2, 0, 0x38bdf8, 2.1));
      core.position.set(x, 1.45, z);
      const cone = ZZPBR.makeVolumetricCone(0x38bdf8, 0.4, 1.6, 3.2, 0.08);
      cone.position.set(x, 1.6, z);
      g.add(
        pod,
        core,
        cone,
        makeBeveledBox(1.5, 0.22, 1.5, ZZPBR.createLabMaterial('metal_brushed'), x, 2.95, z, 0.06, 0.02),
        makeBeveledBox(1.5, 0.22, 1.5, ZZPBR.createLabMaterial('metal_brushed'), x, 0.11, z, 0.06, 0.02)
      );
    });

    const labRig = buildBioLabInterior();
    const labLampN = new THREE.PointLight(0xe0f2fe, 5.2, 22, 1.0);
    labLampN.position.set(-2.5, 3.7, -2.5);
    const labLampS = new THREE.PointLight(0xdbeafe, 4.8, 22, 1.0);
    labLampS.position.set(3.5, 3.7, 2.0);
    const p10 = ZZPBR.makeParticleField(160, 0x38bdf8, 14, 4, 14, 0.055, 'dust');
    g.add(labRig.group, labLampN, labLampS, p10);
    this.animatedParticles.push(p10);

    let shatterTime = -1;
    this.props.s10GlassIntact = s10GlassIntact;
    this.props.s10GlassShattered = s10GlassShattered;
    this.props.s10BreakGlass = s10GlassIntact; // backward compatibility
    this.props.s10FlyingShards = flyingShards;
    this.props.breakS10Glass = () => {
      s10GlassIntact.visible = false;
      s10GlassShattered.visible = true;
      shatterTime = 0;
    };
    this.props.resetS10Glass = () => {
      s10GlassIntact.visible = true;
      s10GlassShattered.visible = false;
      shatterTime = -1;
      flyingShards.forEach((fs) => {
        fs.mesh.position.set(fs.initX, fs.initY, fs.initZ);
      });
    };
    this.props.updateS10Glass = (dt: number) => {
      if (shatterTime >= 0 && shatterTime < 2.5) {
        shatterTime += dt;
        flyingShards.forEach((fs) => {
          if (fs.mesh.position.y > 0.04) {
            fs.vy -= 9.8 * dt;
            fs.mesh.position.x += fs.vx * dt;
            fs.mesh.position.y += fs.vy * dt;
            fs.mesh.position.z += fs.vz * dt;
            fs.mesh.rotation.x += fs.vrx * dt;
            fs.mesh.rotation.y += fs.vry * dt;
            if (fs.mesh.position.y < 0.03) {
              fs.mesh.position.y = 0.02;
              fs.vy = 0;
              fs.vx *= 0.2;
              fs.vz *= 0.2;
            }
          }
        });
      }
    };
    this.props.s10Term = labRig.terminalGroup;
    this.sets.s10 = g;
  }

  private _buildS11() {
    const g = new THREE.Group();
    const wallMat = this._makeMat('concrete', 0xc2cde0);
    const steelMat = ZZPBR.createLabMaterial('metal_brushed', { color: 0x334155 });
    const darkSteel = ZZPBR.createLabMaterial('metal_brushed', { color: 0x1e293b });

    g.add(box(12, 0.2, 18, this._makeMat('asphalt', 0xffffff), 0, -0.1, 0, false));
    g.add(box(12, 0.2, 18, wallMat, 0, 3.9, 0, false));
    g.add(box(0.38, 3.8, 18, wallMat, -4.5, 1.9, 0));
    g.add(box(0.38, 3.8, 18, wallMat, 4.5, 1.9, 0));
    addWallWithDoorX(g, -4.5, 4.5, -8.0, 3.8, 0.35, wallMat, -1.6, 1.6, 2.8);
    addWallWithDoorX(g, -4.5, 4.5, 8.0, 3.8, 0.35, wallMat, -1.6, 1.6, 2.7);
    const metroGateSign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 0.62),
      new THREE.MeshBasicMaterial({
        map: makeArchitecturalSignTexture('TUYẾN METRO 4 ↓', 'LỐI XUỐNG ĐƯỜNG HẦM', '#064e3b', '#34d399', '#10b981'),
      })
    );
    metroGateSign.position.set(0, 3.05, 7.8);
    metroGateSign.rotation.y = Math.PI;
    g.add(metroGateSign, buildAirlockDetails());

    // Real Double-Wall Pocket Bulkhead Housing across z=0 so blast door slides out of a real wall cavity
    // Left hollow pocket wall (-4.5 .. -1.45): front skin & back skin leaving 0.24m door track gap
    g.add(box(3.05, 3.8, 0.12, steelMat, -2.975, 1.9, 0.16));
    g.add(box(3.05, 3.8, 0.12, steelMat, -2.975, 1.9, -0.16));
    // Heavy Doorway Jamb Columns & Overhead Bulkhead Header/Track
    g.add(box(0.18, 3.8, 0.44, darkSteel, -1.45, 1.9, 0));
    g.add(box(0.18, 3.8, 0.44, darkSteel, 1.45, 1.9, 0));
    g.add(box(3.05, 3.8, 0.42, steelMat, 2.975, 1.9, 0));
    g.add(box(3.0, 0.78, 0.44, darkSteel, 0, 3.41, 0));
    g.add(box(8.8, 0.1, 0.2, darkSteel, 0, 3.02, 0));

    // Armored Sliding Thermal Blast Door nestled inside the left pocket (-3.0 -> 0)
    const partition = new THREE.Group();
    partition.add(makeBeveledBox(2.98, 2.98, 0.14, ZZPBR.createLabMaterial('painted_steel', { color: 0x334155 }), 0, 1.5, 0, 0.02, 0.01));
    // Reinforced thermal sight glass porthole inside door + yellow hazard bumper
    partition.add(box(1.36, 0.92, 0.16, ZZPBR.createLabMaterial('glass_mirror', { color: 0xfdba74, opacity: 0.42 }), 0, 1.75, 0, false));
    partition.add(box(2.9, 0.18, 0.16, stdMat(0xeab308, 0.6), 0, 0.28, 0, false));
    partition.position.set(-3.0, 0, 0);

    const fireCore = new THREE.Mesh(
      new THREE.SphereGeometry(2.7, 22, 18),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.0, depthWrite: false })
    );
    fireCore.position.set(0, 1.6, -4.2);
    fireCore.visible = false;
    const chamberLampN = new THREE.PointLight(0xfdba74, 5.2, 18, 1.0);
    chamberLampN.position.set(0, 3.3, -3.0);
    const chamberLampS = new THREE.PointLight(0xbae6fd, 4.8, 18, 1.0);
    chamberLampS.position.set(0, 3.3, 3.0);
    const p11 = ZZPBR.makeParticleField(180, 0xf97316, 10, 4, 12, 0.075, 'ember');
    g.add(partition, fireCore, chamberLampN, chamberLampS, p11);
    this.animatedParticles.push(p11);

    this.props.s11Partition = partition;
    this.props.s11Fire = fireCore;
    this.sets.s11 = g;
  }

  private _buildS12() {
    const g = new THREE.Group();
    g.add(box(10, 0.2, 34, this._makeMat('asphalt', 0xffffff), 0, -0.1, -6, false));

    const shellGeo = new THREE.CylinderGeometry(4.85, 4.85, 34, 32, 1, true, 0, Math.PI);
    const shellMat = this._makeMat('concrete', 0xa6b2c6, THREE.BackSide);
    const shell = new THREE.Mesh(shellGeo, shellMat);
    shell.rotation.z = Math.PI / 2;
    shell.rotation.y = Math.PI / 2;
    shell.position.set(0, 0.15, -6);
    g.add(shell);

    const archMat = ZZPBR.createLabMaterial('metal_brushed', { color: 0x27272a });
    for (let z = 8; z >= -22; z -= 4) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(4.7, 0.22, 12, 32, Math.PI), archMat);
      arch.position.set(0, 0.2, z);
      g.add(arch);
    }
    g.add(box(0.09, 0.09, 32, ZZPBR.createLabMaterial('metal_brushed', { color: 0x94a3b8 }), -0.7, 0.045, -6));
    g.add(box(0.09, 0.09, 32, ZZPBR.createLabMaterial('metal_brushed', { color: 0x94a3b8 }), 0.7, 0.045, -6));

    // Aerodynamic Metro Train Nose Car (flush ExtrudeGeometry carriage profile)
    const train = new THREE.Group();
    const trainBodyMat = ZZPBR.makeCarPaintMaterial(0x334155, 0.28, 0.68);
    const trainShape = new THREE.Shape();
    trainShape.moveTo(-1.32, 0.18);
    trainShape.lineTo(1.32, 0.18);
    trainShape.lineTo(1.38, 0.55);
    trainShape.lineTo(1.36, 2.38);
    trainShape.quadraticCurveTo(1.32, 2.86, 0.75, 2.98);
    trainShape.quadraticCurveTo(0, 3.06, -0.75, 2.98);
    trainShape.quadraticCurveTo(-1.32, 2.86, -1.36, 2.38);
    trainShape.lineTo(-1.38, 0.55);
    trainShape.closePath();
    const trainGeo = new THREE.ExtrudeGeometry(trainShape, {
      depth: 9.6,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 4,
      curveSegments: 16,
    });
    const trainBody = new THREE.Mesh(trainGeo, trainBodyMat);
    trainBody.castShadow = true;
    trainBody.receiveShadow = true;
    trainBody.position.set(0, 0, -20.8);
    train.add(trainBody);
    train.add(box(2.78, 0.24, 9.62, ZZPBR.makeCarPaintMaterial(0x10b981, 0.25, 0.45), 0, 1.22, -16));
    train.add(makeBeveledBox(2.26, 0.92, 0.08, ZZPBR.createLabMaterial('glass', { color: 0x38bdf8, opacity: 0.52 }), 0, 1.88, -11.12, 0.08, 0.02));
    train.add(makeBeveledBox(0.42, 0.18, 0.08, stdMat(0xfef08a, 0.2, 0.2, 0xfde047, 1.4), -0.82, 0.88, -11.10, 0.04, 0.01));
    train.add(makeBeveledBox(0.42, 0.18, 0.08, stdMat(0xfef08a, 0.2, 0.2, 0xfde047, 1.4), 0.82, 0.88, -11.10, 0.04, 0.01));
    g.add(train);

    const metroLampN = new THREE.PointLight(0xbae6fd, 4.8, 24, 1.0);
    metroLampN.position.set(0, 3.8, 2);
    const metroLampS = new THREE.PointLight(0xdbeafe, 4.8, 24, 1.0);
    metroLampS.position.set(0, 3.8, -10);
    const p12 = ZZPBR.makeParticleField(150, 0x94a3b8, 10, 4, 24, 0.055, 'dust');
    g.add(buildMetroDetails(), metroLampN, metroLampS, p12);
    this.animatedParticles.push(p12);

    this.sets.s12 = g;
  }

  private _buildS13() {
    const res = buildS13(this.tex);
    this.props.s13Gate = res.gate;
    this.animatedParticles.push(res.particles);
    this.sets.s13 = res.group;
  }

  private _buildS14() {
    const res = buildS14(this.tex);
    this.props.s14Core = res.coreSpinner;
    this.animatedParticles.push(res.particles);
    this.sets.s14 = res.group;
  }

  private _buildS15() {
    const res = buildS15(this.tex);
    this.props.s15Lift = res.liftCage;
    this.props.s15LiftGate = res.liftGate;
    this.props.s15BeaconL = res.beaconL;
    this.props.s15BeaconR = res.beaconR;
    this.animatedParticles.push(res.particles);
    this.sets.s15 = res.group;
  }

  private _buildS16() {
    const res = buildS16(this.tex);
    this.props.s16Gate = res.northGate;
    this.cloudGroups.push(res.clouds);
    this.animatedParticles.push(res.particles);
    this.sets.s16 = res.group;
  }

  private _buildS17() {
    const res = buildS17(this.tex);
    this.props.s17Heli = res.heli;
    this.props.s17MainRotor = res.mainRotor;
    this.props.s17TailRotor = res.tailRotor;
    this.props.s17Barrels = res.barrels;
    this.props.s17Blast = res.blast;
    this.cloudGroups.push(res.clouds);
    this.animatedParticles.push(res.particles);
    this.sets.s17 = res.group;
  }

  private _buildS18() {
    const res = buildS18(this.tex);
    this.props.s18RotorBlur = res.rotorBlur;
    this.cloudGroups.push(res.clouds);
    this.animatedParticles.push(res.particles);
    this.sets.s18 = res.group;
  }

  private _isVisibleInScene(obj: THREE.Object3D): boolean {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return obj.parent !== null;
  }

  update(t: number, dt: number) {
    for (let i = 0; i < this.animatedParticles.length; i++) {
      const pts = this.animatedParticles[i];
      if (this._isVisibleInScene(pts)) {
        ZZPBR.updateParticleField(pts, dt, t);
      }
    }
    for (let i = 0; i < this.windFields.length; i++) {
      const wf = this.windFields[i];
      if (this._isVisibleInScene(wf)) {
        ZZPBR.updateWindField(wf, dt, t);
      }
    }
    for (let i = 0; i < this.swayingTrees.length; i++) {
      const tr = this.swayingTrees[i];
      if (this._isVisibleInScene(tr) && tr.userData.canopy) {
        tr.userData.canopy.rotation.z = Math.sin(t * 2.2 + tr.userData.phase) * 0.065 - 0.03;
        tr.userData.canopy.rotation.x = Math.cos(t * 1.7 + tr.userData.phase) * 0.03;
      }
    }
    for (let i = 0; i < this.cloudGroups.length; i++) {
      const cg = this.cloudGroups[i];
      if (this._isVisibleInScene(cg)) ZZPBR.updateClouds(cg, dt);
    }
    for (let i = 0; i < this.spinners.length; i++) {
      if (this._isVisibleInScene(this.spinners[i])) {
        this.spinners[i].rotation.y += dt * 18;
      }
    }
    if (this.currentId === 's2') {
      if (this.props.s2Traffic) {
        updateTrafficSystem(this.props.s2Traffic as TrafficSystem, dt, t, this.s2PedestrianCrossing);
      }
      if (this.props.s2Animals) {
        updateStreetAnimals(this.props.s2Animals as StreetAnimals, dt, t);
      }
    }
    if (this.currentId === 's14' && this.props.s14Core) {
      const core = this.props.s14Core as THREE.Object3D;
      core.rotation.y += dt * 1.6;
      core.position.y = 1.75 + Math.sin(t * 2.4) * 0.08;
    }
    if (this.currentId === 's15' && this.props.s15BeaconL && this.props.s15BeaconR) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 8.0);
      (this.props.s15BeaconL as THREE.PointLight).intensity = 2.8 + pulse * 3.8;
      (this.props.s15BeaconR as THREE.PointLight).intensity = 2.8 + (1 - pulse) * 3.6;
    }
    if (this.currentId === 's17') {
      if (this.props.s17MainRotor) (this.props.s17MainRotor as THREE.Object3D).rotation.y += dt * 22;
      if (this.props.s17TailRotor) (this.props.s17TailRotor as THREE.Object3D).rotation.x += dt * 28;
    }
    if (this.currentId === 's18' && this.props.s18RotorBlur) {
      (this.props.s18RotorBlur as THREE.Object3D).rotation.z += dt * 26;
    }
  }

  activate(setId: string) {
    if (this.currentId === setId) return;
    this.ensureSet(setId);
    Object.entries(this.sets).forEach(([k, g]) => {
      g.visible = k === setId;
    });
    if (this.props.s1YtObj) {
      this.props.s1YtObj.visible = setId === 's1';
    }
    this.currentId = setId;

    const presets: Record<
      string,
      {
        bg: number;
        fog: number;
        fogD: number;
        hemi: [number, number, number];
        dir: [number, number];
        dirPos: [number, number, number];
        envInt: number;
        a1: number[];
        a2: number[];
      }
    > = {
      s1: { bg: 0x101c33, fog: 0x13223d, fogD: 0.009, hemi: [0xdbeafe, 0x475569, 1.35], dir: [0xf1f5f9, 2.25], dirPos: [12, 18, -16], envInt: 0.85, a1: [0xef4444, 0], a2: [0x38bdf8, 2.8, -1.4, 1.5, -1.6] },
      s2: { bg: 0x122038, fog: 0x172844, fogD: 0.011, hemi: [0xcbd5e1, 0x475569, 1.52], dir: [0xf1f5f9, 2.35], dirPos: [-12, 18, -14], envInt: 0.9, a1: [0xf97316, 2.8, -4.5, 1.5, -3.8], a2: [0xfef3c7, 3.8, 5.5, 2.8, -7.8] },
      s3: { bg: 0x0e182c, fog: 0x122038, fogD: 0.014, hemi: [0xbcd4f6, 0x334155, 1.18], dir: [0xbae6fd, 1.95], dirPos: [10, 20, -14], envInt: 0.82, a1: [0xef4444, 2.6, 3.5, 3.0, -13], a2: [0xfef08a, 2.8, 0, 3.2, -9] },
      s4: { bg: 0x0e1626, fog: 0x121d30, fogD: 0.014, hemi: [0xcbd5e1, 0x3b4963, 1.25], dir: [0xf1f5f9, 1.9], dirPos: [4, 12, 6], envInt: 0.85, a1: [0x22c55e, 2.4, 1.8, 1.5, -2.5], a2: [0xef4444, 2.0, -1, 2.8, 2.5] },
      s5: { bg: 0x0d1524, fog: 0x111c2e, fogD: 0.015, hemi: [0xbcd4f6, 0x334155, 1.22], dir: [0xe2e8f0, 1.85], dirPos: [6, 12, 8], envInt: 0.82, a1: [0xef4444, 2.8, -1.5, 2.4, -3.5], a2: [0x38bdf8, 2.6, 0.3, 0.6, -0.9] },
      s6: { bg: 0x101c33, fog: 0x152440, fogD: 0.01, hemi: [0xbae6fd, 0x3b4963, 1.25], dir: [0xdbeafe, 2.15], dirPos: [14, 18, -20], envInt: 0.85, a1: [0xef4444, 3.0, -4.3, 2.4, 3.8], a2: [0xea580c, 2.6, 0, 1.5, -11] },
      s8: { bg: 0x101c33, fog: 0x152440, fogD: 0.011, hemi: [0xbae6fd, 0x3b4963, 1.25], dir: [0xdbeafe, 2.15], dirPos: [-14, 18, -18], envInt: 0.85, a1: [0xea580c, 2.8, 0, -2, -5], a2: [0xef4444, 2.4, 0, 2.5, -11.5] },
      s9: { bg: 0x0e182c, fog: 0x132036, fogD: 0.013, hemi: [0xcbd5e1, 0x3b4963, 1.28], dir: [0xe0f2fe, 1.95], dirPos: [5, 12, 6], envInt: 0.86, a1: [0x38bdf8, 2.8, 0, 1.8, -3.2], a2: [0xef4444, 2.0, 3, 2.5, 0] },
      s10: { bg: 0x0d182b, fog: 0x112038, fogD: 0.014, hemi: [0xbae6fd, 0x334155, 1.28], dir: [0xe0f2fe, 2.0], dirPos: [-6, 12, 6], envInt: 0.88, a1: [0xef4444, 3.0, -1.2, 2.8, -4.2], a2: [0x0ea5e9, 3.4, -5.0, 2.2, -3.5] },
      s11: { bg: 0x121520, fog: 0x181a26, fogD: 0.014, hemi: [0xcbd5e1, 0x3b4963, 1.38], dir: [0xf1f5f9, 2.0], dirPos: [4, 12, 8], envInt: 0.92, a1: [0xf97316, 3.2, 0, 2.2, -3.5], a2: [0xef4444, 2.6, 0, 2.8, 2.0] },
      s12: { bg: 0x0c1322, fog: 0x101a2e, fogD: 0.015, hemi: [0xbcd4f6, 0x334155, 1.22], dir: [0xe2e8f0, 1.9], dirPos: [0, 10, 8], envInt: 0.84, a1: [0x10b981, 3.0, -2.5, 2.5, -1.5], a2: [0x38bdf8, 2.6, 0, 1.8, -14] },
      s13: { bg: 0x0e1828, fog: 0x122034, fogD: 0.012, hemi: [0xcbd5e1, 0x3b4963, 1.32], dir: [0xe0f2fe, 2.05], dirPos: [4, 12, 10], envInt: 0.88, a1: [0x10b981, 3.2, 0, 3.2, 1.5], a2: [0xf59e0b, 2.8, 0, 3.2, -3.5] },
      s14: { bg: 0x091926, fog: 0x0e2233, fogD: 0.012, hemi: [0xbae6fd, 0x26394d, 1.36], dir: [0xecfeff, 2.15], dirPos: [0, 14, 8], envInt: 0.92, a1: [0x14b8a6, 3.8, 0, 2.6, -1.2], a2: [0x38bdf8, 3.0, 0, 2.8, -5.2] },
      s15: { bg: 0x131722, fog: 0x191f2e, fogD: 0.012, hemi: [0xcbd5e1, 0x3b4963, 1.34], dir: [0xf1f5f9, 2.05], dirPos: [6, 12, 8], envInt: 0.9, a1: [0xef4444, 3.2, -2.6, 3.6, -4.0], a2: [0xf59e0b, 3.0, 2.6, 3.6, 2.0] },
      s16: { bg: 0x0e1c32, fog: 0x132440, fogD: 0.01, hemi: [0xbae6fd, 0x3b4963, 1.3], dir: [0xfef3c7, 2.2], dirPos: [-12, 20, -16], envInt: 0.88, a1: [0xfef08a, 3.4, 0, 5.5, -8.5], a2: [0xef4444, 2.8, 0, 2.5, -13] },
      s17: { bg: 0x101e36, fog: 0x16294a, fogD: 0.009, hemi: [0xdbeafe, 0x3b4963, 1.35], dir: [0xf8fafc, 2.3], dirPos: [14, 20, -18], envInt: 0.92, a1: [0xfbbf24, 3.4, -3.2, 3.8, 5.2], a2: [0x38bdf8, 3.0, 0, 4.0, -2.5] },
      s18: { bg: 0x3b2618, fog: 0x7c3e1d, fogD: 0.007, hemi: [0xfde68a, 0x451a03, 1.48], dir: [0xfef08a, 2.45], dirPos: [20, 12, -24], envInt: 0.96, a1: [0xf59e0b, 3.6, 3.5, 2.4, 1.0], a2: [0x38bdf8, 2.4, -0.4, 1.8, -2.0] },
    };

    const p = presets[setId] || presets.s1;
    this.scene.background = new THREE.Color(p.bg);
    this.scene.fog = new THREE.FogExp2(p.fog, p.fogD);
    this.scene.environmentIntensity = p.envInt;
    this.hemi.color.setHex(p.hemi[0]);
    this.hemi.groundColor.setHex(p.hemi[1]);
    this.hemi.intensity = p.hemi[2];
    this.dir.color.setHex(p.dir[0]);
    this.dir.intensity = p.dir[1];
    if (p.dirPos) this.dir.position.set(p.dirPos[0], p.dirPos[1], p.dirPos[2]);

    this.accentLight1.color.setHex(p.a1[0]);
    this.accentLight1.intensity = p.a1[1];
    if (p.a1.length > 2) this.accentLight1.position.set(p.a1[2], p.a1[3], p.a1[4]);

    this.accentLight2.color.setHex(p.a2[0]);
    this.accentLight2.intensity = p.a2[1];
    if (p.a2.length > 2) this.accentLight2.position.set(p.a2[2], p.a2[3], p.a2[4]);
  }
}
