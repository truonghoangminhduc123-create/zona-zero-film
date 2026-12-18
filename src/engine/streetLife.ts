import * as THREE from 'three';
import * as ZZPBR from './pbrMaterials';
import {
  makeApartmentSignTexture,
  makeBillboardTexture,
  makePedestrianSignTexture,
  makeShopFasciaTexture,
} from './signTextures';
import { computeTrafficStopFactor } from './timelineUtils';

const _stdMatCache = new Map<string, THREE.MeshStandardMaterial>();
const _boxGeoCache = new Map<string, THREE.BoxGeometry>();
const _cylGeoCache = new Map<string, THREE.CylinderGeometry>();

function mat(
  color: number,
  rough = 0.72,
  metal = 0.12,
  emissive = 0x000000,
  emInt = 0,
  transparent = false,
  opacity = 1,
  unique = false
) {
  if (unique) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness: rough,
      metalness: metal,
      emissive,
      emissiveIntensity: emInt,
      transparent,
      opacity,
    });
  }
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

function getCylGeo(rt: number, rb: number, h: number, segs: number): THREE.CylinderGeometry {
  const key = `${rt}|${rb}|${h}|${segs}`;
  let geo = _cylGeoCache.get(key);
  if (!geo) {
    geo = new THREE.CylinderGeometry(rt, rb, h, segs);
    _cylGeoCache.set(key, geo);
  }
  return geo;
}

function box(
  w: number,
  h: number,
  d: number,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  shadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(getBoxGeo(w, h, d), material);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

function cyl(
  rt: number,
  rb: number,
  h: number,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  segs = 14
): THREE.Mesh {
  const m = new THREE.Mesh(getCylGeo(rt, rb, h, segs), material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function makePanel(
  w: number,
  h: number,
  tex: THREE.Texture,
  frameCol = 0x0f172a,
  thickness = 0.08,
  emissiveInt = 0.45
): THREE.Group {
  const g = new THREE.Group();
  const bezel = ZZPBR.createLabMaterial('metal_brushed', { color: frameCol });
  g.add(box(w + 0.08, h + 0.08, thickness, bezel, 0, 0, -thickness / 2, false));
  const faceMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: 0xffffff,
    emissiveIntensity: emissiveInt,
    roughness: 0.18,
    metalness: 0.05,
  });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
  scr.position.z = 0.012;
  g.add(scr);
  return g;
}

/**
 * Enhanced Residential Apartment Tower:
 * - Ground-floor illuminated Glass Lobby ("Tầng Sảnh") with reflective glass double doors,
 *   metallic canopy, building address plaque & interior lobby desk glow
 * - Upper apartment floors mix ~60% dark/off/curtained rooms and ~40% warm/cool lit rooms
 *   behind real reflective architectural glass.
 */
export function buildEnhancedApartmentTower(
  x: number,
  z: number,
  w = 7.4,
  d = 5.4,
  floors = 6,
  seed = 1
): THREE.Group {
  const grp = new THREE.Group();
  const concreteWall = ZZPBR.createLabMaterial('concrete', { color: 0x7c8ca3 });
  const trimSteel = ZZPBR.createLabMaterial('metal_brushed', { color: 0x64748b });
  const lobbyFloor = ZZPBR.createLabMaterial('tile', { color: 0xd6d3d1 });
  const mirrorGlass = ZZPBR.createLabMaterial('glass_mirror');
  const darkWindowMat = mat(0x090e17, 0.08, 0.25);
  const warmLitMat = mat(0xfde68a, 0.25, 0.0, 0xf59e0b, 0.95);
  const coolLitMat = mat(0xbae6fd, 0.25, 0.0, 0x38bdf8, 0.65);

  const floorH = 2.7;
  const lobbyH = 3.4;
  const totalH = lobbyH + (floors - 1) * floorH;

  // Main upper tower facade core (raised above ground-floor lobby)
  const upperH = totalH - lobbyH;
  grp.add(box(w, upperH, d, concreteWall, 0, lobbyH + upperH / 2, 0));
  grp.add(box(w + 0.28, 0.28, d + 0.28, trimSteel, 0, totalH + 0.14, 0, false));

  // Ground-floor Recessed Illuminated Lobby Interior + Reflective Glass Storefront
  grp.add(box(w - 0.1, 0.08, d - 0.1, lobbyFloor, 0, 0.04, 0, false));
  // Left, right & back masonry walls for ground-floor lobby
  grp.add(box(0.32, lobbyH, d, concreteWall, -w / 2 + 0.16, lobbyH / 2, 0));
  grp.add(box(0.32, lobbyH, d, concreteWall, w / 2 - 0.16, lobbyH / 2, 0));
  grp.add(box(w, lobbyH, 0.32, concreteWall, 0, lobbyH / 2, -d / 2 + 0.16));
  grp.add(box(w, 0.26, d, trimSteel, 0, lobbyH - 0.13, 0, false));
  // Subtle warm lobby interior reception glow wall & chandelier light box
  grp.add(box(w * 0.55, 2.2, 0.15, mat(0x332720, 0.7), 0, 1.3, -d / 2 + 0.42, false));
  grp.add(box(1.8, 0.9, 0.5, mat(0x78350f, 0.45), 0, 0.45, -0.4, false));
  grp.add(box(1.9, 0.08, 0.56, mat(0xe2e8f0, 0.22), 0, 0.93, -0.4, false));
  grp.add(box(2.8, 0.08, 0.8, ZZPBR.createLabMaterial('emissive_lamp', { color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.95 }), 0, lobbyH - 0.34, -0.3, false));

  // Front Reflective Glass Curtain + Double Entry Glass Doors
  const doorGap = 2.0;
  const sideSpan = (w - 0.64 - doorGap) / 2;
  grp.add(box(sideSpan, lobbyH - 0.3, 0.06, mirrorGlass, -w / 2 + 0.32 + sideSpan / 2, (lobbyH - 0.2) / 2, d / 2 - 0.08, false));
  grp.add(box(sideSpan, lobbyH - 0.3, 0.06, mirrorGlass, w / 2 - 0.32 - sideSpan / 2, (lobbyH - 0.2) / 2, d / 2 - 0.08, false));
  // Double reflective doors + steel push handles
  grp.add(box(0.92, 2.35, 0.05, mirrorGlass, -0.48, 1.18, d / 2 - 0.04, false));
  grp.add(box(0.92, 2.35, 0.05, mirrorGlass, 0.48, 1.18, d / 2 - 0.04, false));
  const h1 = cyl(0.018, 0.018, 0.75, trimSteel, -0.14, 1.1, d / 2 + 0.03, 10);
  h1.castShadow = false;
  const h2 = cyl(0.018, 0.018, 0.75, trimSteel, 0.14, 1.1, d / 2 + 0.03, 10);
  h2.castShadow = false;
  grp.add(h1, h2);
  // Exterior Steel Lobby Canopy + Address Plaque
  grp.add(box(3.4, 0.14, 1.35, trimSteel, 0, 2.78, d / 2 + 0.62, false));
  const addrSign = makePanel(3.1, 0.68, makeApartmentSignTexture(), 0x0f172a, 0.06, 0.42);
  addrSign.position.set(0, 3.16, d / 2 + 1.28);
  grp.add(addrSign);

  // Upper Floor Apartments: Batch windows & floor belts into InstancedMeshes (~5 draw calls total)
  const cols = 3;
  const colSpacing = (w - 1.1) / cols;
  const beltMatrices: THREE.Matrix4[] = [];
  const frameMatrices: THREE.Matrix4[] = [];
  const glassMatrices: THREE.Matrix4[] = [];
  const warmMatrices: THREE.Matrix4[] = [];
  const coolMatrices: THREE.Matrix4[] = [];
  const darkMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();

  for (let fl = 1; fl < floors; fl++) {
    const fy = lobbyH + (fl - 1) * floorH + floorH * 0.52;
    dummy.position.set(0, lobbyH + (fl - 1) * floorH, 0);
    dummy.updateMatrix();
    beltMatrices.push(dummy.matrix.clone());

    for (let c = 0; c < cols; c++) {
      const wx = -(w - 1.1) * 0.5 + colSpacing * (c + 0.5);
      const hVal = Math.abs(Math.sin(seed * 17.3 + fl * 5.7 + c * 11.1));
      const isLit = hVal < 0.4;
      const isCool = hVal < 0.14;

      dummy.position.set(wx, fy, d / 2 + 0.02);
      dummy.updateMatrix();
      frameMatrices.push(dummy.matrix.clone());

      dummy.position.set(wx, fy, d / 2 + 0.08);
      dummy.updateMatrix();
      glassMatrices.push(dummy.matrix.clone());

      dummy.position.set(wx, fy, d / 2 + 0.045);
      dummy.updateMatrix();
      if (isLit) {
        (isCool ? coolMatrices : warmMatrices).push(dummy.matrix.clone());
      } else {
        darkMatrices.push(dummy.matrix.clone());
      }

      const backLit = Math.abs(Math.cos(seed * 9.2 + fl * 4.3 + c * 7.7)) < 0.35;
      dummy.position.set(wx, fy, -d / 2 - 0.03);
      dummy.updateMatrix();
      (backLit ? warmMatrices : darkMatrices).push(dummy.matrix.clone());
    }
  }

  const addBatch = (geo: THREE.BufferGeometry, m: THREE.Material, mats: THREE.Matrix4[]) => {
    if (!mats.length) return;
    const inst = new THREE.InstancedMesh(geo, m, mats.length);
    for (let i = 0; i < mats.length; i++) inst.setMatrixAt(i, mats[i]);
    inst.instanceMatrix.needsUpdate = true;
    grp.add(inst);
  };
  addBatch(getBoxGeo(w + 0.12, 0.14, d + 0.12), trimSteel, beltMatrices);
  addBatch(getBoxGeo(1.52, 1.48, 0.12), trimSteel, frameMatrices);
  addBatch(getBoxGeo(1.36, 1.32, 0.02), mirrorGlass, glassMatrices);
  addBatch(getBoxGeo(1.36, 1.32, 0.05), warmLitMat, warmMatrices);
  addBatch(getBoxGeo(1.36, 1.32, 0.05), coolLitMat, coolMatrices);
  addBatch(getBoxGeo(1.36, 1.32, 0.05), darkWindowMat, darkMatrices);

  grp.position.set(x, 0, z);
  return grp;
}

/**
 * Commercial Row across from Sunrise Apartment & Ministop:
 * - Quán Cafe (Luna Coffee Roastery) with outdoor bistro table & canopy
 * - Tiệm Bánh (Aurelia Bakery) with glowing pastry display window
 * - Siêu Thị (Fresh Mart) with reflective glass storefront & product aisles
 * - Illuminated Roadside Advertising Billboard + Crosswalk Signage
 */
export function buildCommercialBlock(x = -6.5, z = 8.4): THREE.Group {
  const grp = new THREE.Group();
  const wall = ZZPBR.createLabMaterial('concrete', { color: 0x6e7d94 });
  const steel = ZZPBR.createLabMaterial('metal_brushed', { color: 0x64748b });
  const wood = ZZPBR.createLabMaterial('wood', { color: 0xb37f54 });
  const mirrorGlass = ZZPBR.createLabMaterial('glass_mirror');
  const shopFloor = ZZPBR.createLabMaterial('tile', { color: 0xe2e8f0 });

  const stores: Array<{
    kind: 'CAFE' | 'BAKERY' | 'SUPERMARKET';
    ox: number;
    w: number;
    canopyCol: number;
    interiorGlow: number;
  }> = [
    { kind: 'CAFE', ox: -6.2, w: 5.4, canopyCol: 0x78350f, interiorGlow: 0xf59e0b },
    { kind: 'BAKERY', ox: 0.0, w: 5.4, canopyCol: 0xb45309, interiorGlow: 0xfde68a },
    { kind: 'SUPERMARKET', ox: 6.4, w: 6.0, canopyCol: 0x059669, interiorGlow: 0xa7f3d0 },
  ];

  const totalW = 19.2;
  const bH = 3.85;
  const bD = 5.2;

  // Shared commercial arcade slab & back/side envelope (facing -Z toward the main road z=0)
  grp.add(box(totalW, 0.08, bD, shopFloor, 0.2, 0.04, 0, false));
  grp.add(box(totalW, bH, 0.28, wall, 0.2, bH / 2, bD / 2 - 0.14, false));
  grp.add(box(totalW, 0.34, bD + 0.4, steel, 0.2, bH - 0.17, -0.1));
  grp.add(box(0.28, bH, bD, wall, -totalW / 2 + 0.34, bH / 2, 0, false));
  grp.add(box(0.28, bH, bD, wall, totalW / 2 + 0.06, bH / 2, 0, false));
  // Partition walls between Cafe / Bakery / Supermarket
  grp.add(box(0.24, bH, bD, wall, -3.2, bH / 2, 0, false));
  grp.add(box(0.24, bH, bD, wall, 3.1, bH / 2, 0, false));

  stores.forEach((st) => {
    // Fascia lightbox facing -Z (rotate Y = Math.PI)
    const sign = makePanel(st.w - 0.5, 0.96, makeShopFasciaTexture(st.kind), 0x0f172a, 0.14, 0.48);
    sign.rotation.y = Math.PI;
    sign.position.set(st.ox, 3.25, -bD / 2 - 0.06);
    grp.add(sign);

    // Striped architectural awning / canopy over shop window
    grp.add(box(st.w - 0.3, 0.12, 1.05, ZZPBR.makeCarPaintMaterial(st.canopyCol, 0.4, 0.15), st.ox, 2.66, -bD / 2 - 0.48));

    // Reflective shopfront display glass + aluminum mullions
    grp.add(box(st.w - 0.7, 2.45, 0.05, mirrorGlass, st.ox, 1.25, -bD / 2 + 0.08, false));
    grp.add(box(0.1, 2.55, 0.1, steel, st.ox - (st.w - 0.7) * 0.5, 1.27, -bD / 2 + 0.08, false));
    grp.add(box(0.1, 2.55, 0.1, steel, st.ox + (st.w - 0.7) * 0.5, 1.27, -bD / 2 + 0.08, false));
    grp.add(box(0.08, 2.55, 0.08, steel, st.ox, 1.27, -bD / 2 + 0.08, false));

    // Interior warm ceiling light strip visible behind reflective glass
    grp.add(box(st.w * 0.6, 0.06, 0.28, ZZPBR.createLabMaterial('emissive_lamp', { color: st.interiorGlow, emissive: st.interiorGlow, emissiveIntensity: 1.0 }), st.ox, bH - 0.42, 0, false));

    if (st.kind === 'CAFE') {
      // Interior espresso bar counter + espresso machine + outdoor bistro table & chairs
      grp.add(box(3.4, 0.98, 0.72, wood, st.ox, 0.49, 0.6, false));
      grp.add(box(0.54, 0.44, 0.44, steel, st.ox - 0.7, 1.2, 0.6, false));
      // Outdoor sidewalk bistro table + 2 chairs + coffee cups
      [-1.1, 1.1].forEach((tx) => {
        const tbl = cyl(0.42, 0.42, 0.04, wood, st.ox + tx, 0.74, -bD / 2 - 1.15, 14);
        const leg = cyl(0.04, 0.04, 0.72, steel, st.ox + tx, 0.36, -bD / 2 - 1.15, 8);
        const c1 = cyl(0.24, 0.24, 0.04, wood, st.ox + tx - 0.62, 0.44, -bD / 2 - 1.15, 10);
        const c2 = cyl(0.24, 0.24, 0.04, wood, st.ox + tx + 0.62, 0.44, -bD / 2 - 1.15, 10);
        tbl.castShadow = false;
        leg.castShadow = false;
        c1.castShadow = false;
        c2.castShadow = false;
        grp.add(tbl, leg, c1, c2);
      });
    } else if (st.kind === 'BAKERY') {
      // Illuminated glass pastry display counter + golden croissants & loaves inside
      grp.add(box(3.6, 0.9, 0.85, wood, st.ox, 0.45, -0.5, false));
      grp.add(box(3.4, 0.68, 0.78, ZZPBR.createLabMaterial('glass', { color: 0xfef3c7, opacity: 0.4 }), st.ox, 1.24, -0.5, false));
      const pastryMat = mat(0xd97706, 0.55, 0.05);
      for (let p = -1.2; p <= 1.2; p += 0.48) {
        grp.add(box(0.26, 0.14, 0.22, pastryMat, st.ox + p, 1.02, -0.5, false));
        grp.add(box(0.22, 0.12, 0.18, mat(0xfbbf24, 0.5), st.ox + p, 1.32, -0.5, false));
      }
    } else {
      // Supermarket shelf gondolas & glowing back chiller visible through reflective window
      grp.add(box(4.8, 2.0, 0.5, steel, st.ox, 1.0, 1.6, false));
      grp.add(box(4.6, 1.6, 0.04, mat(0xd1fae5, 0.2, 0, 0x6ee7b7, 0.55), st.ox, 1.1, 1.32, false));
      [-1.3, 0.2].forEach((gx) => {
        grp.add(box(1.1, 1.35, 2.2, steel, st.ox + gx, 0.68, -0.2, false));
      });
    }
  });

  // Illuminated Street Billboard Pylon on roadside near the commercial plaza
  const billboard = new THREE.Group();
  billboard.add(cyl(0.22, 0.28, 3.8, steel, 0, 1.9, 0, 14));
  const bPanel = makePanel(4.2, 2.1, makeBillboardTexture(0), 0x0f172a, 0.18, 0.52);
  bPanel.rotation.y = Math.PI;
  bPanel.position.set(0, 4.4, 0);
  const bBack = makePanel(4.2, 2.1, makeBillboardTexture(1), 0x0f172a, 0.18, 0.52);
  bBack.position.set(0, 4.4, -0.18);
  billboard.add(bPanel, bBack);
  billboard.position.set(-11.2, 0, -bD / 2 - 0.9);
  grp.add(billboard);

  // Pedestrian Crosswalk Blue Sign Pole near corner
  const pedSign = new THREE.Group();
  pedSign.add(cyl(0.035, 0.04, 2.5, steel, 0, 1.25, 0, 10));
  const pFace = makePanel(0.56, 0.56, makePedestrianSignTexture(), 0x334155, 0.04, 0.25);
  pFace.rotation.y = Math.PI;
  pFace.position.set(0, 2.35, -0.02);
  pedSign.add(pFace);
  pedSign.position.set(9.8, 0, -bD / 2 - 0.5);
  grp.add(pedSign);

  grp.position.set(x, 0, z);
  return grp;
}

export interface TrafficCar {
  group: THREE.Group;
  laneZ: number;
  dir: 1 | -1;
  speed: number;
  maxSpeed: number;
  brakeMats: THREE.MeshStandardMaterial[];
  wheels: THREE.Mesh[];
}

export interface TrafficSystem {
  group: THREE.Group;
  cars: TrafficCar[];
  redLamps: THREE.MeshStandardMaterial[];
  greenLamps: THREE.MeshStandardMaterial[];
  amberLamps: THREE.MeshStandardMaterial[];
  isRedLight: boolean;
}

function buildTrafficCarMesh(colorHex: number, isSuv = false): {
  group: THREE.Group;
  brakeMats: THREE.MeshStandardMaterial[];
  wheels: THREE.Mesh[];
} {
  const g = new THREE.Group();
  const paint = ZZPBR.makeCarPaintMaterial(colorHex, 0.24, 0.52);
  const darkMetal = ZZPBR.createLabMaterial('metal_brushed', { color: 0x0f172a });
  const glass = ZZPBR.createLabMaterial('glass_mirror');
  const tireMat = ZZPBR.createLabMaterial('rubber');
  const headMat = mat(0xfef9c3, 0.1, 0, 0xfef08a, 1.75);
  const brakeMat = mat(0xef4444, 0.2, 0, 0xdc2626, 0.4, false, 1, true);

  const len = isSuv ? 4.3 : 3.9;
  const bodyH = isSuv ? 0.68 : 0.56;
  const cabH = isSuv ? 0.62 : 0.52;

  g.add(box(len, bodyH, 1.72, paint, 0, 0.56, 0));
  g.add(box(len * 0.56, cabH, 1.54, paint, -0.15, 0.56 + bodyH / 2 + cabH / 2 - 0.04, 0, false));
  // Reflective front & rear windshields + side glass
  g.add(box(0.06, cabH * 0.78, 1.38, glass, len * 0.28 - 0.14, 0.56 + bodyH / 2 + cabH * 0.45, 0, false));
  g.add(box(len * 0.5, cabH * 0.7, 1.58, glass, -0.15, 0.56 + bodyH / 2 + cabH * 0.45, 0, false));

  // Front headlights & rear brake lights (car drives along +X in local space)
  [-0.56, 0.56].forEach((lz) => {
    g.add(box(0.06, 0.14, 0.28, headMat, len / 2 + 0.01, 0.64, lz, false));
    g.add(box(0.06, 0.14, 0.3, brakeMat, -len / 2 - 0.01, 0.66, lz, false));
  });

  const wheels: THREE.Mesh[] = [];
  [-len * 0.32, len * 0.32].forEach((wx) => {
    [-0.84, 0.84].forEach((wz) => {
      const w = cyl(0.32, 0.32, 0.2, tireMat, wx, 0.32, wz, 12);
      w.castShadow = false;
      w.rotation.x = Math.PI / 2;
      g.add(w);
      wheels.push(w);
      const rim = cyl(0.18, 0.18, 0.22, darkMetal, wx, 0.32, wz, 8);
      rim.castShadow = false;
      rim.rotation.x = Math.PI / 2;
      g.add(rim);
    });
  });

  return { group: g, brakeMats: [brakeMat], wheels };
}

/**
 * Multi-lane moving vehicle traffic + dual 3D Traffic Light poles stopping cars at zebra crosswalk
 */
export function createTrafficSystem(): TrafficSystem {
  const group = new THREE.Group();
  const steel = ZZPBR.createLabMaterial('metal_brushed', { color: 0x1e293b });
  const redLamps: THREE.MeshStandardMaterial[] = [];
  const amberLamps: THREE.MeshStandardMaterial[] = [];
  const greenLamps: THREE.MeshStandardMaterial[] = [];

  // Two 3D traffic light poles flanking the crosswalk (x = -1.9 and x = 2.0)
  const poles = [
    { x: -2.0, z: -3.2, rotY: 0 },
    { x: 2.1, z: 3.1, rotY: Math.PI },
  ];
  poles.forEach((p) => {
    const pole = new THREE.Group();
    pole.add(cyl(0.08, 0.1, 4.1, steel, 0, 2.05, 0, 12));
    pole.add(box(1.1, 0.09, 0.09, steel, 0.55, 3.95, 0));
    pole.add(box(0.34, 0.92, 0.28, mat(0x0f172a, 0.5, 0.3), 0.95, 3.65, 0));

    const rMat = mat(0xef4444, 0.25, 0.1, 0xef4444, 0.08, false, 1, true);
    const aMat = mat(0xf59e0b, 0.25, 0.1, 0xf59e0b, 0.05, false, 1, true);
    const gMat = mat(0x22c55e, 0.25, 0.1, 0x22c55e, 1.5, false, 1, true);
    redLamps.push(rMat);
    amberLamps.push(aMat);
    greenLamps.push(gMat);

    const makeBulb = (yOff: number, m: THREE.Material) => {
      const b = cyl(0.095, 0.095, 0.08, m, 0.95, 3.65 + yOff, 0.14, 10);
      b.castShadow = false;
      b.rotation.x = Math.PI / 2;
      const bBack = b.clone();
      bBack.position.z = -0.14;
      pole.add(b, bBack);
    };
    makeBulb(0.26, rMat);
    makeBulb(0.0, aMat);
    makeBulb(-0.26, gMat);

    pole.position.set(p.x, 0, p.z);
    pole.rotation.y = p.rotY;
    group.add(pole);
  });

  // 4 flowing traffic cars across 2 road lanes (lane z=-1.35 heading +X, lane z=1.35 heading -X)
  const carSpecs: Array<{ x: number; z: number; dir: 1 | -1; color: number; suv: boolean; speed: number }> = [
    { x: -16, z: -1.35, dir: 1, color: 0x1d4ed8, suv: false, speed: 6.2 },
    { x: -29, z: -1.35, dir: 1, color: 0xcbd5e1, suv: true, speed: 6.0 },
    { x: 15, z: 1.35, dir: -1, color: 0xb91c1c, suv: false, speed: 6.4 },
    { x: 28, z: 1.35, dir: -1, color: 0x0f766e, suv: true, speed: 5.9 },
  ];

  const cars: TrafficCar[] = carSpecs.map((spec) => {
    const built = buildTrafficCarMesh(spec.color, spec.suv);
    built.group.position.set(spec.x, 0, spec.z);
    built.group.rotation.y = spec.dir === 1 ? 0 : Math.PI;
    group.add(built.group);
    return {
      group: built.group,
      laneZ: spec.z,
      dir: spec.dir,
      speed: spec.speed,
      maxSpeed: spec.speed,
      brakeMats: built.brakeMats,
      wheels: built.wheels,
    };
  });

  return { group, cars, redLamps, amberLamps, greenLamps, isRedLight: false };
}

/**
 * Animates traffic vehicles and enforces red traffic light stops before the crosswalk
 * whenever pedestrians are crossing or approaching the curb.
 */
export function updateTrafficSystem(
  sys: TrafficSystem,
  dt: number,
  _time: number,
  pedestrianCrossing: boolean,
  characterPosition?: THREE.Vector3
) {
  sys.isRedLight = pedestrianCrossing;
  sys.redLamps.forEach((m) => (m.emissiveIntensity = pedestrianCrossing ? 2.4 : 0.08));
  sys.greenLamps.forEach((m) => (m.emissiveIntensity = pedestrianCrossing ? 0.06 : 1.7));
  sys.amberLamps.forEach((m) => (m.emissiveIntensity = 0.06));

  sys.cars.forEach((car, idx) => {
    // Stop line: -3.4 for +X lane, +3.4 for -X lane
    const stopLine = car.dir === 1 ? -3.4 : 3.4;
    let factor = computeTrafficStopFactor(car.group.position.x, stopLine, car.dir, pedestrianCrossing, 8.0);

    // Obstacle / Pedestrian avoidance in lane
    if (characterPosition) {
      const dx = (characterPosition.x - car.group.position.x) * car.dir;
      const dz = Math.abs(characterPosition.z - car.laneZ);
      if (dx > 0 && dx < 7.5 && dz < 1.8) {
        factor = Math.min(factor, Math.max(0, (dx - 2.5) / 5.0));
        // Swerve slightly laterally if blocked
        if (dx < 4.0) {
          const targetZ = car.laneZ + (car.dir === 1 ? 1.2 : -1.2);
          car.group.position.z += (targetZ - car.group.position.z) * Math.min(1, dt * 3.0);
        }
      } else {
        // Return smoothly to base laneZ
        car.group.position.z += (car.laneZ - car.group.position.z) * Math.min(1, dt * 2.0);
      }
    }

    // Simple car-following spacing so cars in the same lane don't overlap when queued
    for (let j = 0; j < sys.cars.length; j++) {
      if (j === idx) continue;
      const other = sys.cars[j];
      if (other.dir !== car.dir) continue;
      const gap = (other.group.position.x - car.group.position.x) * car.dir;
      if (gap > 0 && gap < 6.4) {
        factor = Math.min(factor, Math.max(0, (gap - 4.8) / 1.6));
      }
    }

    const targetSpeed = car.maxSpeed * factor;
    car.speed += (targetSpeed - car.speed) * Math.min(1, dt * 6.5);
    car.group.position.x += car.dir * car.speed * dt;

    // Spin wheels proportionally
    car.wheels.forEach((w) => {
      w.rotation.y += (car.speed * dt) / 0.32;
    });

    // Glow brake lights strongly when decelerating or stopped
    const braking = factor < 0.75 || car.speed < car.maxSpeed * 0.45;
    car.brakeMats.forEach((bm) => (bm.emissiveIntensity = braking ? 2.2 : 0.35));

    // Wrap smoothly far off-screen
    if (car.dir === 1 && car.group.position.x > 34) car.group.position.x = -34;
    if (car.dir === -1 && car.group.position.x < -34) car.group.position.x = 34;
  });
}

export interface StreetDogOrCat {
  group: THREE.Group;
  legs: THREE.Object3D[];
  tail: THREE.Object3D;
  head: THREE.Object3D;
  baseZ: number;
  xMin: number;
  xMax: number;
  speed: number;
  dir: 1 | -1;
  phase: number;
}

export interface StreetSparrow {
  group: THREE.Group;
  wingL: THREE.Object3D;
  wingR: THREE.Object3D;
  anchor: THREE.Vector3;
  phase: number;
  radius: number;
}

export interface StreetAnimals {
  group: THREE.Group;
  quadrupeds: StreetDogOrCat[];
  sparrows: StreetSparrow[];
}

function buildQuadruped(species: 'dog' | 'cat', colorHex: number): {
  group: THREE.Group;
  legs: THREE.Object3D[];
  tail: THREE.Object3D;
  head: THREE.Object3D;
} {
  const g = new THREE.Group();
  const coat = ZZPBR.makeClayMaterial('fabric', colorHex);
  const dark = ZZPBR.makeClayMaterial('hair', 0x111827);
  const isDog = species === 'dog';

  const bodyLen = isDog ? 0.56 : 0.42;
  const legH = isDog ? 0.24 : 0.17;
  g.add(box(bodyLen, isDog ? 0.24 : 0.16, isDog ? 0.22 : 0.15, coat, 0, legH + 0.1, 0));

  const head = new THREE.Group();
  head.add(new THREE.Mesh(new THREE.SphereGeometry(isDog ? 0.11 : 0.085, 12, 10), coat));
  // Snout
  head.add(box(isDog ? 0.11 : 0.05, isDog ? 0.075 : 0.048, isDog ? 0.08 : 0.06, coat, isDog ? 0.1 : 0.075, -0.02, 0));
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), dark).translateX(isDog ? 0.155 : 0.1).translateY(-0.005));
  // Ears
  [-0.055, 0.055].forEach((ez) => {
    head.add(box(0.035, isDog ? 0.09 : 0.055, 0.04, coat, -0.01, isDog ? 0.07 : 0.095, ez));
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), dark).translateX(0.07).translateY(0.025).translateZ(ez * 0.72));
  });
  head.position.set(bodyLen * 0.48, legH + (isDog ? 0.22 : 0.17), 0);
  g.add(head);

  const tail = new THREE.Group();
  tail.add(cyl(0.018, 0.025, isDog ? 0.22 : 0.28, coat, -0.09, 0.07, 0, 8).rotateZ(0.75));
  tail.position.set(-bodyLen * 0.46, legH + 0.14, 0);
  g.add(tail);

  const legs: THREE.Object3D[] = [];
  const legPos: Array<[number, number]> = [
    [bodyLen * 0.34, 0.075],
    [bodyLen * 0.34, -0.075],
    [-bodyLen * 0.34, 0.075],
    [-bodyLen * 0.34, -0.075],
  ];
  legPos.forEach(([lx, lz]) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, legH + 0.02, lz);
    legPivot.add(cyl(0.028, 0.024, legH, coat, 0, -legH / 2, 0, 8));
    legPivot.rotation.order = 'XYZ';
    g.add(legPivot);
    legs.push(legPivot);
  });

  return { group: g, legs, tail, head };
}

function buildSparrow(): StreetSparrow {
  const g = new THREE.Group();
  const feather = ZZPBR.makeClayMaterial('fabric', 0x78553a);
  const belly = ZZPBR.makeClayMaterial('fabric', 0xd6d3d1);
  const beakMat = mat(0xf59e0b, 0.4);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), feather);
  body.scale.set(1.4, 0.9, 0.85);
  g.add(body);
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), belly).translateY(-0.015).translateX(0.01));
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), feather).translateX(0.07).translateY(0.035));
  g.add(cyl(0.002, 0.012, 0.03, beakMat, 0.11, 0.035, 0, 6).rotateZ(-Math.PI / 2));

  const wingL = new THREE.Group();
  wingL.add(box(0.06, 0.012, 0.09, feather, -0.01, 0, 0.045));
  wingL.position.set(0.01, 0.02, 0.035);

  const wingR = new THREE.Group();
  wingR.add(box(0.06, 0.012, 0.09, feather, -0.01, 0, -0.045));
  wingR.position.set(0.01, 0.02, -0.035);

  g.add(wingL, wingR);
  return {
    group: g,
    wingL,
    wingR,
    anchor: new THREE.Vector3(),
    phase: Math.random() * Math.PI * 2,
    radius: 2.2,
  };
}

/**
 * Animated dogs, cats & sparrows on the street sidewalks and tree canopies
 */
export function createStreetAnimals(): StreetAnimals {
  const group = new THREE.Group();
  const quadrupeds: StreetDogOrCat[] = [];

  // Golden street dog trotting along north sidewalk near Sunrise Apartment & Cafe
  const dog = buildQuadruped('dog', 0xc28538);
  dog.group.position.set(-4.5, 0, -3.55);
  group.add(dog.group);
  quadrupeds.push({
    ...dog,
    baseZ: -3.55,
    xMin: -9.5,
    xMax: 1.5,
    speed: 1.55,
    dir: 1,
    phase: 0,
  });

  // Calico street cat strolling past Cafe / Bakery sidewalk
  const cat = buildQuadruped('cat', 0xe2e8f0);
  cat.group.position.set(6.0, 0, 3.65);
  group.add(cat.group);
  quadrupeds.push({
    ...cat,
    baseZ: 3.65,
    xMin: -6.5,
    xMax: 9.5,
    speed: 1.05,
    dir: -1,
    phase: 1.4,
  });

  // 4 animated sparrows (2 hopping on pavement, 2 gliding/fluttering overhead between trees & lamps)
  const sparrows: StreetSparrow[] = [];
  const anchors = [
    new THREE.Vector3(-4.2, 0.06, -4.1),
    new THREE.Vector3(3.4, 2.8, 3.6),
    new THREE.Vector3(-7.5, 3.1, -4.4),
    new THREE.Vector3(8.2, 0.06, 3.5),
  ];
  anchors.forEach((anch, i) => {
    const sp = buildSparrow();
    sp.anchor.copy(anch);
    sp.phase = i * 1.7;
    sp.radius = i === 0 || i === 3 ? 1.1 : 2.6;
    sp.group.position.copy(anch);
    group.add(sp.group);
    sparrows.push(sp);
  });

  return { group, quadrupeds, sparrows };
}

export function updateStreetAnimals(animals: StreetAnimals, dt: number, time: number) {
  animals.quadrupeds.forEach((q) => {
    q.group.position.x += q.dir * q.speed * dt;
    if (q.group.position.x > q.xMax) q.dir = -1;
    if (q.group.position.x < q.xMin) q.dir = 1;
    q.group.rotation.y = q.dir === 1 ? 0 : Math.PI;

    q.phase += dt * q.speed * 5.2;
    const s = Math.sin(q.phase);
    q.legs[0].rotation.z = s * 0.55;
    q.legs[1].rotation.z = -s * 0.55;
    q.legs[2].rotation.z = -s * 0.55;
    q.legs[3].rotation.z = s * 0.55;
    q.group.position.y = Math.abs(s) * 0.025;
    q.tail.rotation.y = Math.sin(time * 9 + q.phase) * 0.35;
    q.head.rotation.y = Math.sin(time * 2.1 + q.phase) * 0.2;
  });

  animals.sparrows.forEach((sp, i) => {
    if (sp.anchor.y < 0.5) {
      // Pavement hopping sparrows
      const hopPhase = (time * 3.8 + sp.phase) % 1;
      const hopArc = Math.sin(hopPhase * Math.PI);
      const wander = time * 0.8 + sp.phase;
      const nx = sp.anchor.x + Math.sin(wander) * sp.radius;
      const nz = sp.anchor.z + Math.cos(wander * 0.7) * 0.55;
      sp.group.position.set(nx, sp.anchor.y + hopArc * 0.14, nz);
      sp.group.rotation.y = Math.atan2(Math.cos(wander) * sp.radius, -Math.sin(wander * 0.7) * 0.55) + Math.PI / 2;
      const flap = Math.sin(time * 22) * (hopArc > 0.2 ? 0.55 : 0.1);
      sp.wingL.rotation.x = flap;
      sp.wingR.rotation.x = -flap;
    } else {
      // Flying sparrows soaring in gentle figure-8 circles
      const ang = time * (1.2 + i * 0.15) + sp.phase;
      const nx = sp.anchor.x + Math.cos(ang) * sp.radius;
      const nz = sp.anchor.z + Math.sin(ang * 2) * (sp.radius * 0.55);
      const ny = sp.anchor.y + Math.sin(ang * 3) * 0.55;
      const vx = -Math.sin(ang) * sp.radius;
      const vz = 2 * Math.cos(ang * 2) * (sp.radius * 0.55);
      sp.group.position.set(nx, ny, nz);
      sp.group.rotation.y = Math.atan2(-vz, vx);
      const flap = Math.sin(time * 24 + sp.phase) * 0.72;
      sp.wingL.rotation.x = flap;
      sp.wingR.rotation.x = -flap;
    }
  });
}
