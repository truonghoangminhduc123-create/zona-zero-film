import * as THREE from 'three';
import * as ZZPBR from './pbrMaterials';
import {
  makeArchitecturalSignTexture,
  makeHeliAvionicsTexture,
  makeLabMonitorTexture,
  makeVaultDecryptionTexture,
} from './signTextures';

export interface Part3SetTex {
  asphalt: ZZPBR.PBRTextureSet;
  concrete: ZZPBR.PBRTextureSet;
  tileDark: ZZPBR.PBRTextureSet;
  tileLab: ZZPBR.PBRTextureSet;
}

const _matCache = new Map<string, THREE.MeshStandardMaterial>();
const _boxGeoCache = new Map<string, THREE.BoxGeometry>();
const _cylGeoCache = new Map<string, THREE.CylinderGeometry>();
const _beveledGeoCache = new Map<string, THREE.ExtrudeGeometry>();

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
  const cached = _matCache.get(key);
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
  _matCache.set(key, m);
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

function cyl(
  rt: number,
  rb: number,
  h: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  segs = 18
): THREE.Mesh {
  const m = new THREE.Mesh(getCylGeo(rt, rb, h, segs), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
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
  let geo = _beveledGeoCache.get(key);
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
    _beveledGeoCache.set(key, geo);
  }
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

function makeDisplay(w: number, h: number, tex: THREE.Texture, emissive = 0.28): THREE.Group {
  const grp = new THREE.Group();
  const bezel = ZZPBR.createLabMaterial('metal_brushed', { color: 0x0f172a });
  grp.add(makeBeveledBox(w + 0.08, h + 0.08, 0.05, bezel, 0, 0, -0.025, 0.02, 0.006));
  const scr = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: emissive,
      roughness: 0.14,
      metalness: 0.06,
    })
  );
  scr.position.z = 0.004;
  grp.add(scr);
  return grp;
}

function makeSandbagBarrier(x: number, z: number, rotY = 0, len = 2.6): THREE.Group {
  const grp = new THREE.Group();
  const bagMat = ZZPBR.makeFabricPhysicalMaterial(0x9a8465, 0.92);
  const cols = Math.max(3, Math.round(len / 0.56));
  for (let row = 0; row < 3; row++) {
    const count = cols - (row % 2);
    for (let i = 0; i < count; i++) {
      const bx = (i - (count - 1) / 2) * 0.52;
      const by = 0.12 + row * 0.2;
      const bz = (row % 2) * 0.04;
      grp.add(makeBeveledBox(0.48, 0.19, 0.34, bagMat, bx, by, bz, 0.05, 0.02));
    }
  }
  grp.position.set(x, 0, z);
  grp.rotation.y = rotY;
  return grp;
}

function makeCrate(x: number, z: number, color = 0x365314, rotY = 0): THREE.Group {
  const grp = new THREE.Group();
  const body = makeBeveledBox(0.95, 0.65, 0.72, ZZPBR.createLabMaterial('painted_steel', { color }), 0, 0.325, 0, 0.03, 0.01);
  const strapMat = ZZPBR.createLabMaterial('metal_brushed', { color: 0x1e293b });
  grp.add(body, box(0.98, 0.08, 0.75, strapMat, 0, 0.56, 0), box(0.14, 0.06, 0.76, stdMat(0xf59e0b, 0.5), 0, 0.34, 0));
  grp.position.set(x, 0, z);
  grp.rotation.y = rotY;
  return grp;
}

function makeCitySkyline(yBase: number, winColor: number, dist = 36, emberColor?: number): THREE.Group {
  const grp = new THREE.Group();
  const darkMat = ZZPBR.createLabMaterial('concrete', { color: 0x1e293b });
  const winMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.1,
    emissive: winColor,
    emissiveIntensity: 0.9,
  });
  const count = 24;
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const darkInst = new THREE.InstancedMesh(unitBox, darkMat, count);
  const winInst = new THREE.InstancedMesh(unitBox, winMat, count);
  darkInst.castShadow = false;
  darkInst.receiveShadow = false;
  winInst.castShadow = false;
  winInst.receiveShadow = false;

  const dummy = new THREE.Object3D();
  const cWin = new THREE.Color(winColor);
  const cEmber = emberColor ? new THREE.Color(emberColor) : cWin;

  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2;
    const rad = dist + (i % 3) * 7;
    const h = 10 + ((i * 7) % 16);
    const w = 4.2 + (i % 3) * 1.4;
    const bx = Math.cos(ang) * rad;
    const bz = Math.sin(ang) * rad;

    dummy.position.set(bx, yBase + h / 2, bz);
    dummy.rotation.set(0, -ang, 0);
    dummy.scale.set(w, h, w);
    dummy.updateMatrix();
    darkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(bx, yBase + h * 0.72, bz);
    dummy.scale.set(w + 0.08, 0.35, w + 0.08);
    dummy.updateMatrix();
    winInst.setMatrixAt(i, dummy.matrix);
    winInst.setColorAt(i, i % 5 === 0 && emberColor ? cEmber : cWin);
  }
  darkInst.instanceMatrix.needsUpdate = true;
  winInst.instanceMatrix.needsUpdate = true;
  if (winInst.instanceColor) winInst.instanceColor.needsUpdate = true;
  grp.add(darkInst, winInst);
  return grp;
}

function addSignPlate(
  parent: THREE.Group,
  title: string,
  sub: string,
  bg: string,
  fg: string,
  accent: string,
  x: number,
  y: number,
  z: number,
  w = 3.2,
  h = 0.72,
  rotY = 0
) {
  const tex = makeArchitecturalSignTexture(title, sub, bg, fg, accent);
  const frame = box(w + 0.1, h + 0.1, 0.08, ZZPBR.createLabMaterial('metal_brushed', { color: 0x0f172a }), 0, 0, -0.04, false);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.42, roughness: 0.3 })
  );
  face.position.z = 0.005;
  const holder = new THREE.Group();
  holder.add(frame, face);
  holder.position.set(x, y, z);
  holder.rotation.y = rotY;
  parent.add(holder);
}

/**
 * S13: South Metro Station Fortified Checkpoint & Blast Gate
 */
export function buildS13(tex: Part3SetTex) {
  const g = new THREE.Group();
  const floorMat = ZZPBR.createLabMaterial('concrete', { color: 0xc2cde0, map: tex.concrete.map, normalMap: tex.concrete.normalMap });
  const tileMat = ZZPBR.createLabMaterial('tile_floor', { color: 0xffffff, map: tex.tileDark.map, normalMap: tex.tileDark.normalMap });
  const wallMat = ZZPBR.createLabMaterial('concrete', { color: 0xaab8cd, map: tex.concrete.map });
  const steelMat = ZZPBR.createLabMaterial('metal_brushed', { color: 0x334155 });
  const darkSteel = ZZPBR.createLabMaterial('metal_brushed', { color: 0x1e293b });
  const yellowMat = stdMat(0xeab308, 0.45, 0.2);

  // Tunnel track approach (z: -16..0) -> Bunker Hall (z: 0..14)
  g.add(box(12, 0.2, 16, ZZPBR.createLabMaterial('asphalt', { map: tex.asphalt.map }), 0, -0.1, -8, false));
  g.add(box(15, 0.2, 15, tileMat, 0, -0.1, 7.5, false));
  g.add(box(15, 0.25, 16, wallMat, 0, 4.3, 7.2, false));

  // Metro tunnel arch shell at north approach with detailed overhead cable trays & conduit runs
  const archShell = new THREE.Mesh(
    new THREE.CylinderGeometry(4.8, 4.8, 16, 28, 1, true, 0, Math.PI),
    ZZPBR.createLabMaterial('concrete', { color: 0x9aa8bd, side: THREE.BackSide })
  );
  archShell.rotation.z = Math.PI / 2;
  archShell.rotation.y = Math.PI / 2;
  archShell.position.set(0, 0.15, -8);
  g.add(archShell);
  for (let z = -14; z <= -2; z += 4) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(4.65, 0.2, 10, 28, Math.PI), darkSteel);
    rib.position.set(0, 0.15, z);
    g.add(rib);
  }
  // Overhead industrial cable trays & conduit pipes along tunnel ceiling
  [-1.2, 1.2].forEach((cx) => {
    const tray = box(0.8, 0.12, 16, darkSteel, cx, 4.1, -8);
    g.add(tray);
    for (let tz = -14; tz <= 0; tz += 3) {
      const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.8, 8), steelMat);
      conduit.rotation.x = Math.PI / 2;
      conduit.position.set(cx + 0.2, 3.8, tz);
      g.add(conduit);
    }
  });

  // Steel rails along tunnel + hazard striping
  g.add(box(0.09, 0.09, 16, steelMat, -0.7, 0.045, -8));
  g.add(box(0.09, 0.09, 16, steelMat, 0.7, 0.045, -8));
  g.add(box(14.8, 0.04, 0.2, yellowMat, 0, 0.02, 0.15, false));

  // Bunker hall perimeter walls with reinforced pillars & junction boxes
  g.add(box(0.35, 4.3, 15, wallMat, -7.3, 2.15, 7.5));
  g.add(box(0.35, 4.3, 15, wallMat, 7.3, 2.15, 7.5));
  g.add(box(15, 4.3, 0.35, wallMat, 0, 2.15, 14.8));

  [-7.1, 7.1].forEach((px) => {
    [2, 8, 13].forEach((pz) => {
      g.add(box(0.45, 4.2, 0.45, steelMat, px, 2.1, pz));
      g.add(box(0.25, 0.4, 0.25, stdMat(0xef4444, 0.3), px, 1.2, pz, false));
    });
  });

  // Double-wall pocket bulkhead at z = 0 for sliding bunker gate
  g.add(box(5.6, 4.2, 0.14, steelMat, -4.5, 2.1, 0.18));
  g.add(box(5.6, 4.2, 0.14, steelMat, -4.5, 2.1, -0.18));
  g.add(box(5.6, 4.2, 0.44, steelMat, 4.5, 2.1, 0));
  g.add(box(0.24, 4.2, 0.5, darkSteel, -1.7, 2.1, 0));
  g.add(box(0.24, 4.2, 0.5, darkSteel, 1.7, 2.1, 0));
  g.add(box(3.6, 1.0, 0.5, darkSteel, 0, 3.7, 0));

  const gate = new THREE.Group();
  gate.add(makeBeveledBox(3.4, 3.18, 0.16, ZZPBR.createLabMaterial('painted_steel', { color: 0x334155 }), 0, 1.59, 0, 0.03, 0.01));
  gate.add(box(1.5, 0.9, 0.18, ZZPBR.createLabMaterial('glass_mirror', { color: 0x38bdf8, opacity: 0.42 }), 0, 1.85, 0, false));
  gate.add(box(3.32, 0.24, 0.18, stdMat(0xeab308, 0.5), 0, 0.32, 0, false));
  gate.position.set(0, 0, 0);
  g.add(gate);

  addSignPlate(g, 'TRẠM PHÍA NAM • METRO 4', 'CỔNG PHÒNG THỦ KHU AN TOÀN', '#064e3b', '#ecfeff', '#10b981', 0, 3.45, -0.32, 3.3, 0.68, Math.PI);
  addSignPlate(g, 'TRẠM PHÍA NAM • LỐI HẦM Z-CORE ↓', 'CHỐT KIỂM SOÁT Y TẾ', '#0f172a', '#fde047', '#f59e0b', 0, 3.45, 0.34, 3.4, 0.68, 0);

  // Sandbag defensive line + stacked military crates inside bunker
  g.add(makeSandbagBarrier(-3.6, 3.8, 0.2, 2.6));
  g.add(makeSandbagBarrier(3.6, 3.8, -0.2, 2.6));
  g.add(makeCrate(-5.2, 5.4, 0x365314, 0.3));
  g.add(makeCrate(-5.4, 6.5, 0x1e3a5f, -0.15));
  g.add(makeCrate(5.2, 5.2, 0x7f1d1d, -0.25));
  g.add(makeCrate(5.6, 6.4, 0x365314, 0.4));

  // Triage medical cots on right wing with IV poles & monitors
  [8.4, 11.2].forEach((cz) => {
    const cot = new THREE.Group();
    cot.add(box(1.95, 0.08, 0.88, darkSteel, 0, 0.52, 0));
    cot.add(box(1.88, 0.12, 0.82, stdMat(0xe2e8f0, 0.85), 0, 0.62, 0));
    cot.add(box(1.2, 0.13, 0.83, stdMat(0x0f766e, 0.8), 0.25, 0.63, 0));
    cot.add(cyl(0.02, 0.02, 1.55, steelMat, -0.85, 0.95, -0.38));
    [-0.85, 0.85].forEach((lx) =>
      [-0.36, 0.36].forEach((lz) => cot.add(cyl(0.03, 0.03, 0.5, darkSteel, lx, 0.25, lz)))
    );
    cot.position.set(4.8, 0, cz);
    g.add(cot);
  });

  // Security comms desk + monitor on left wing
  g.add(makeBeveledBox(2.2, 0.08, 0.9, ZZPBR.createLabMaterial('wood', { color: 0x475569 }), -4.6, 0.78, 9.4, 0.02, 0.01));
  g.add(box(0.12, 0.76, 0.78, darkSteel, -5.55, 0.38, 9.4));
  g.add(box(0.12, 0.76, 0.78, darkSteel, -3.65, 0.38, 9.4));
  const mon = makeDisplay(1.25, 0.72, makeLabMonitorTexture('TRẠM PHÍA NAM • RADAR HẦM', '#10b981'), 0.35);
  mon.position.set(-4.6, 1.24, 9.2);
  mon.rotation.y = 0.25;
  g.add(mon);

  // Bright clinical & tunnel lights
  const lNorth = new THREE.PointLight(0xbae6fd, 5.2, 20, 1.0);
  lNorth.position.set(0, 3.6, -5.0);
  const lMid = new THREE.PointLight(0xfef3c7, 5.5, 22, 1.0);
  lMid.position.set(0, 3.7, 5.0);
  const lMed = new THREE.PointLight(0xdbeafe, 4.8, 20, 1.0);
  lMed.position.set(3.8, 3.6, 10.0);
  g.add(lNorth, lMid, lMed, box(1.8, 0.08, 0.3, stdMat(0xffffff, 0.2, 0, 0xe0f2fe, 2.2), 0, 4.15, 5.0, false));

  const p13 = ZZPBR.makeParticleField(120, 0x93c5fd, 12, 4, 22, 0.05, 'dust');
  g.add(p13);
  return { group: g, gate, particles: p13 };
}

/**
 * S14: Core Data Vault & Antidote Centrifuge Bay
 */
export function buildS14(tex: Part3SetTex) {
  const g = new THREE.Group();
  const labFloor = ZZPBR.createLabMaterial('tile_floor', { color: 0xffffff, map: tex.tileLab.map, normalMap: tex.tileLab.normalMap });
  const wallMat = ZZPBR.createLabMaterial('concrete', { color: 0xb8c5d8, map: tex.concrete.map });
  const steelMat = ZZPBR.createLabMaterial('metal_brushed', { color: 0x334155 });

  g.add(box(16, 0.2, 18, labFloor, 0, -0.1, 0, false));
  g.add(box(16, 0.22, 18, wallMat, 0, 4.3, 0, false));
  g.add(box(0.35, 4.3, 18, wallMat, -7.8, 2.15, 0));
  g.add(box(0.35, 4.3, 18, wallMat, 7.8, 2.15, 0));
  g.add(box(16, 4.3, 0.35, wallMat, 0, 2.15, -8.8));
  // South exit doorway
  g.add(box(6.0, 4.3, 0.35, wallMat, -4.9, 2.15, 8.8));
  g.add(box(6.0, 4.3, 0.35, wallMat, 4.9, 2.15, 8.8));
  g.add(box(4.2, 1.3, 0.35, wallMat, 0, 3.65, 8.8));

  addSignPlate(g, 'HẦM DỮ LIỆU GỐC Z-CORE', 'KHU PHÂN TÍCH HUYẾT THANH', '#042f2e', '#5eead4', '#14b8a6', 0, 3.45, -8.55, 4.4, 0.76, 0);

  // Central Raised Dais & Spinning Antidote Decryption Core
  g.add(cyl(2.1, 2.3, 0.18, steelMat, 0, 0.09, -1.2, 32));
  g.add(cyl(1.45, 1.55, 0.14, ZZPBR.createLabMaterial('painted_steel', { color: 0x0f766e }), 0, 0.25, -1.2, 32));
  const glassPod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 0.88, 2.9, 24),
    new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      roughness: 0.1,
      metalness: 0.18,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    })
  );
  glassPod.position.set(0, 1.75, -1.2);
  g.add(
    glassPod,
    cyl(0.98, 0.98, 0.2, steelMat, 0, 3.25, -1.2, 28),
    cyl(0.98, 0.98, 0.2, steelMat, 0, 0.36, -1.2, 28)
  );

  const coreSpinner = new THREE.Group();
  const coreGlowMat = stdMat(0x5eead4, 0.15, 0.1, 0x14b8a6, 2.2);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 10, 28), coreGlowMat);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.038, 10, 24), stdMat(0x38bdf8, 0.15, 0.1, 0x0ea5e9, 2.0));
  ring2.rotation.x = Math.PI / 3;
  const serumCore = cyl(0.14, 0.14, 1.15, coreGlowMat, 0, 0, 0, 16);
  coreSpinner.add(ring1, ring2, serumCore);
  coreSpinner.position.set(0, 1.75, -1.2);
  g.add(coreSpinner);

  // Server Racks along both flanks
  [-5.6, 5.6].forEach((sx) => {
    [-5.5, -2.5, 0.5, 3.5].forEach((sz, idx) => {
      const rack = new THREE.Group();
      rack.add(makeBeveledBox(1.15, 2.65, 1.35, steelMat, 0, 1.325, 0, 0.03, 0.01));
      const stripCol = idx % 2 === 0 ? 0x38bdf8 : 0x14b8a6;
      const strip = box(0.08, 2.2, 1.05, stdMat(stripCol, 0.2, 0, stripCol, 1.5), sx < 0 ? 0.56 : -0.56, 1.35, 0, false);
      rack.add(strip);
      rack.position.set(sx, 0, sz);
      g.add(rack);
    });
  });

  // Main Lab Decryption Bench & Wide Terminal Screen
  g.add(makeBeveledBox(4.2, 0.92, 1.15, steelMat, 0, 0.46, -5.2, 0.03, 0.012));
  g.add(makeBeveledBox(4.35, 0.08, 1.25, stdMat(0xe2e8f0, 0.35, 0.1), 0, 0.95, -5.2, 0.02, 0.01));
  const bigScreen = makeDisplay(3.2, 1.72, makeVaultDecryptionTexture(), 0.45);
  bigScreen.position.set(0, 2.15, -6.2);
  g.add(bigScreen);

  // Centrifuge & glowing sample vials on desk
  g.add(cyl(0.24, 0.28, 0.26, stdMat(0xf8fafc, 0.3, 0.2), -1.1, 1.12, -5.1, 18));
  [-0.5, -0.38, -0.26].forEach((vx) => {
    g.add(cyl(0.032, 0.032, 0.18, stdMat(0x2dd4bf, 0.15, 0.1, 0x14b8a6, 1.4), vx, 1.08, -5.05, 10));
  });

  const lCore = new THREE.PointLight(0x2dd4bf, 5.4, 22, 1.0);
  lCore.position.set(0, 3.6, -1.2);
  const lDesk = new THREE.PointLight(0xe0f2fe, 5.2, 22, 1.0);
  lDesk.position.set(0, 3.7, -4.8);
  const lRear = new THREE.PointLight(0xbae6fd, 4.6, 20, 1.0);
  lRear.position.set(0, 3.7, 4.8);
  g.add(lCore, lDesk, lRear);

  const p14 = ZZPBR.makeParticleField(140, 0x2dd4bf, 14, 4, 16, 0.055, 'dust');
  g.add(p14);
  return { group: g, coreSpinner, particles: p14 };
}

/**
 * S15: Freight Elevator Hall H-2 & Security Airlock
 */
export function buildS15(tex: Part3SetTex) {
  const g = new THREE.Group();
  const floorMat = ZZPBR.createLabMaterial('concrete', { color: 0xbac6d8, map: tex.concrete.map, normalMap: tex.concrete.normalMap });
  const wallMat = ZZPBR.createLabMaterial('concrete', { color: 0x9aa8bd, map: tex.concrete.map });
  const steelMat = ZZPBR.createLabMaterial('metal_brushed', { color: 0x334155 });
  const yellowMat = stdMat(0xeab308, 0.45, 0.2);

  g.add(box(14, 0.2, 18, floorMat, 0, -0.1, 0, false));
  g.add(box(14, 0.25, 18, wallMat, 0, 4.6, 0, false));
  g.add(box(0.35, 4.6, 18, wallMat, -6.8, 2.3, 0));
  g.add(box(0.35, 4.6, 18, wallMat, 6.8, 2.3, 0));
  g.add(box(14, 4.6, 0.35, wallMat, 0, 2.3, -8.8));
  g.add(box(4.8, 4.6, 0.35, wallMat, -4.4, 2.3, 8.8));
  g.add(box(4.8, 4.6, 0.35, wallMat, 4.4, 2.3, 8.8));
  g.add(box(4.4, 1.3, 0.35, wallMat, 0, 3.95, 8.8));

  // Heavy structural pillars + yellow safety stripes
  [-4.2, 4.2].forEach((px) => {
    [-3.2, 3.2].forEach((pz) => {
      g.add(box(0.7, 4.6, 0.7, steelMat, px, 2.3, pz));
      g.add(box(0.74, 0.55, 0.74, yellowMat, px, 0.28, pz));
    });
  });

  // Heavy Freight Elevator Cage H-2 at north wall
  const liftCage = new THREE.Group();
  liftCage.add(box(4.6, 0.16, 3.6, steelMat, 0, 0.08, 0));
  liftCage.add(box(4.6, 0.14, 3.6, steelMat, 0, 3.35, 0));
  [-2.2, 2.2].forEach((cx) =>
    [-1.7, 1.7].forEach((cz) => liftCage.add(box(0.16, 3.35, 0.16, steelMat, cx, 1.7, cz)))
  );
  liftCage.add(box(4.5, 3.2, 0.14, ZZPBR.createLabMaterial('painted_steel', { color: 0x475569 }), 0, 1.7, -1.72));
  const liftGate = new THREE.Group();
  liftGate.add(box(4.3, 2.6, 0.08, ZZPBR.createLabMaterial('glass', { color: 0xfef08a, opacity: 0.28 }), 0, 1.35, 0, false));
  for (let gx = -1.8; gx <= 1.8; gx += 0.45) {
    liftGate.add(box(0.05, 2.6, 0.1, yellowMat, gx, 1.35, 0));
  }
  liftGate.position.set(0, 0, 1.72);
  liftCage.add(liftGate);
  liftCage.position.set(0, 0, -6.0);
  g.add(liftCage);

  addSignPlate(g, 'THANG MÁY TẢI H-2 ↑', 'LỐI LÊN KHU CÁCH LY QUÂN SỰ', '#451a03', '#fde047', '#f59e0b', 0, 3.85, -4.1, 3.8, 0.7, 0);

  // Side maintenance vent shaft on left wall (infected ambush)
  g.add(box(0.24, 2.4, 2.6, ZZPBR.createLabMaterial('metal_brushed', { color: 0x0f172a }), -6.55, 1.2, 0.8));
  g.add(box(0.28, 0.3, 2.6, yellowMat, -6.52, 2.45, 0.8));

  // Biohazard drums & security kiosk
  [
    [5.2, -1.2],
    [5.4, 0.1],
    [4.7, 0.6],
  ].forEach(([dx, dz]) => {
    g.add(cyl(0.32, 0.32, 0.96, stdMat(0xd97706, 0.45, 0.3), dx, 0.48, dz, 16));
  });
  g.add(makeCrate(-4.8, 4.8, 0x334155, 0.2));

  const beaconL = new THREE.PointLight(0xef4444, 4.5, 16, 1.0);
  beaconL.position.set(-2.6, 3.8, -4.0);
  const beaconR = new THREE.PointLight(0xf59e0b, 4.8, 18, 1.0);
  beaconR.position.set(2.6, 3.8, 2.0);
  const hallLamp = new THREE.PointLight(0xe2e8f0, 5.5, 22, 1.0);
  hallLamp.position.set(0, 4.1, 2.5);
  g.add(beaconL, beaconR, hallLamp);

  const p15 = ZZPBR.makeParticleField(120, 0xfbbf24, 12, 4.2, 16, 0.055, 'ember');
  g.add(p15);
  return { group: g, liftCage, liftGate, beaconL, beaconR, particles: p15 };
}

/**
 * S16: Breached Military Quarantine Courtyard (Outdoors Night)
 */
export function buildS16(tex: Part3SetTex) {
  const g = new THREE.Group();
  const asphaltMat = ZZPBR.createLabMaterial('asphalt', { map: tex.asphalt.map, normalMap: tex.asphalt.normalMap });
  const concMat = ZZPBR.createLabMaterial('concrete', { color: 0x9aa8bd, map: tex.concrete.map });
  const steelMat = ZZPBR.createLabMaterial('metal_brushed', { color: 0x334155 });

  // Ground courtyard + extended night terrain so no void
  g.add(box(52, 0.2, 46, asphaltMat, 0, -0.1, 0, false));
  g.add(ZZPBR.makeSkyDome('#0b1629', '#162d50', '#2b4a78'));
  g.add(ZZPBR.makeStarfield(240));
  g.add(ZZPBR.makeMoon(24, 28, -56, 3.2, 0xe2e8f0, 0x93c5fd));
  g.add(ZZPBR.makeTerrain(180, -0.45, 24, 0x1e293b, tex.asphalt.bumpMap));
  g.add(makeCitySkyline(-0.3, 0xf59e0b, 42, 0xef4444));
  const clouds = ZZPBR.makeClouds(22, 22, 120);
  g.add(clouds);

  // Perimeter barbed-wire concrete barrier walls & breached North Gate at z = -14
  g.add(box(12, 2.6, 0.45, concMat, -9.5, 1.3, -14));
  g.add(box(12, 2.6, 0.45, concMat, 9.5, 1.3, -14));
  g.add(box(0.45, 2.6, 28, concMat, -15.2, 1.3, 0));
  g.add(box(0.45, 2.6, 28, concMat, 15.2, 1.3, 0));

  const northGate = new THREE.Group();
  northGate.add(box(7.0, 2.5, 0.2, steelMat, 0, 1.25, 0));
  northGate.add(box(6.8, 0.22, 0.24, stdMat(0xeab308, 0.5), 0, 1.1, 0));
  northGate.position.set(0, 0, -14);
  g.add(northGate);

  addSignPlate(g, 'KHU CÁCH LY QUÂN SỰ • CỔNG BẮC', 'CẢNH BÁO AN NINH CẤP ĐỎ', '#450a0a', '#fecaca', '#ef4444', 0, 3.3, -13.6, 4.8, 0.84, 0);

  // Watchtowers with searchlight cones
  [-13.2, 13.2].forEach((wx) => {
    const tower = new THREE.Group();
    [
      [-1.0, -1.0],
      [1.0, -1.0],
      [-1.0, 1.0],
      [1.0, 1.0],
    ].forEach(([lx, lz]) => tower.add(box(0.24, 5.2, 0.24, steelMat, lx, 2.6, lz)));
    tower.add(box(2.8, 0.2, 2.8, steelMat, 0, 5.2, 0));
    tower.add(box(2.6, 1.8, 2.6, ZZPBR.createLabMaterial('painted_steel', { color: 0x3f4f63 }), 0, 6.2, 0));
    const lamp = stdMat(0xfef08a, 0.2, 0, 0xfef08a, 2.4);
    tower.add(box(0.45, 0.35, 0.35, lamp, wx < 0 ? 1.1 : -1.1, 6.5, 1.1, false));
    tower.position.set(wx, 0, -12.2);
    g.add(tower);
  });

  // Medical decontamination tent on left + Armored Ambulance on right (tight composite)
  const tent = new THREE.Group();
  const tentMat = ZZPBR.makeFabricPhysicalMaterial(0xdbeafe, 0.85);
  tent.add(makeBeveledBox(5.2, 2.5, 4.0, tentMat, 0, 1.25, 0, 0.14, 0.04));
  tent.add(box(0.26, 0.9, 0.08, stdMat(0xdc2626, 0.4), 0, 1.5, 2.04, false));
  tent.add(box(0.9, 0.26, 0.08, stdMat(0xdc2626, 0.4), 0, 1.5, 2.04, false));
  tent.position.set(-9.2, 0, 1.5);
  tent.rotation.y = Math.PI / 5;
  g.add(tent);

  // Armored Quarantine Ambulance (flush cab + cargo box + wheels)
  const amb = new THREE.Group();
  const ambPaint = ZZPBR.makeCarPaintMaterial(0xf8fafc, 0.22, 0.3);
  amb.add(makeBeveledBox(2.2, 1.45, 1.58, ambPaint, -0.6, 0.9, 0, 0.08, 0.03));
  amb.add(makeBeveledBox(1.5, 1.35, 1.56, ambPaint, 0.75, 0.88, 0, 0.08, 0.03));
  amb.add(box(3.5, 0.22, 1.62, ZZPBR.makeCarPaintMaterial(0xdc2626, 0.28, 0.25), 0.0, 0.85, 0));
  [-1.0, 1.0].forEach((wx) =>
    [-0.76, 0.76].forEach((wz) => {
      const w = cyl(0.28, 0.28, 0.22, stdMat(0x0f172a, 0.85), wx, 0.28, wz, 14);
      w.rotation.x = Math.PI / 2;
      amb.add(w);
    })
  );
  amb.position.set(8.6, 0, -2.5);
  amb.rotation.y = -0.45;
  g.add(amb);

  // Steel evacuation ramp/stairs at south-east leading up to Helipad H-01
  const stair = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    stair.add(box(2.8, 0.24, 0.55, steelMat, 0, 0.12 + i * 0.28, i * 0.55));
  }
  stair.position.set(5.4, 0, 8.6);
  g.add(stair);
  addSignPlate(g, 'SÂN ĐÁP TRỰC THĂNG H-01 ↑', 'ĐIỂM DI TẢN KHẨN CẤP', '#064e3b', '#34d399', '#10b981', 5.4, 2.7, 10.2, 3.0, 0.62, Math.PI);

  g.add(makeSandbagBarrier(-4.2, -7.2, 0.15, 3.0));
  g.add(makeSandbagBarrier(4.2, -7.2, -0.15, 3.0));

  const floodN = new THREE.PointLight(0xfef08a, 5.8, 32, 1.0);
  floodN.position.set(0, 6.2, -8.5);
  const floodS = new THREE.PointLight(0xbae6fd, 5.4, 30, 1.0);
  floodS.position.set(0, 6.0, 5.5);
  g.add(floodN, floodS);

  const p16 = ZZPBR.makeParticleField(160, 0xf97316, 26, 6, 26, 0.065, 'ember');
  g.add(p16);
  return { group: g, northGate, clouds, particles: p16 };
}

/**
 * S17: Rooftop Helipad H-01 & Final Showdown + Fuel Barrel Explosion
 */
export function buildS17(tex: Part3SetTex) {
  const g = new THREE.Group();
  const padMat = ZZPBR.createLabMaterial('concrete', { color: 0xaab8cd, map: tex.concrete.map, normalMap: tex.concrete.normalMap });
  const steelMat = ZZPBR.createLabMaterial('metal_brushed', { color: 0x334155 });

  // Elevated helipad deck
  g.add(box(22, 0.6, 22, padMat, 0, -0.3, 0, false));
  g.add(ZZPBR.makeSkyDome('#0d1b33', '#1a365d', '#335c81'));
  g.add(ZZPBR.makeStarfield(220));
  g.add(ZZPBR.makeMoon(-24, 26, -54, 3.2, 0xe2e8f0, 0x93c5fd));
  g.add(ZZPBR.makeTerrain(180, -18, 28, 0x111827, tex.asphalt.bumpMap));
  g.add(makeCitySkyline(-16, 0xf59e0b, 38, 0xef4444));
  const clouds = ZZPBR.makeClouds(18, 22, 110);
  g.add(clouds);

  // Painted yellow landing circle + H emblem
  const padRing = new THREE.Mesh(
    new THREE.RingGeometry(4.4, 4.75, 48),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
  );
  padRing.rotation.x = -Math.PI / 2;
  padRing.position.set(0, 0.018, -1.5);
  g.add(padRing);
  g.add(box(0.45, 0.02, 3.4, stdMat(0xfacc15, 0.5), -1.1, 0.02, -1.5, false));
  g.add(box(0.45, 0.02, 3.4, stdMat(0xfacc15, 0.5), 1.1, 0.02, -1.5, false));
  g.add(box(2.2, 0.02, 0.45, stdMat(0xfacc15, 0.5), 0, 0.02, -1.5, false));

  // Perimeter helipad strobe lights & safety railings
  [-9.8, 9.8].forEach((edge) => {
    for (let k = -8; k <= 8; k += 4) {
      g.add(box(0.18, 0.16, 0.18, stdMat(0x38bdf8, 0.2, 0, 0x38bdf8, 2.0), edge, 0.08, k, false));
      g.add(box(0.18, 0.16, 0.18, stdMat(0xf59e0b, 0.2, 0, 0xf59e0b, 2.0), k, 0.08, edge, false));
    }
  });
  g.add(box(21, 0.9, 0.12, steelMat, 0, 0.45, -10.8));
  g.add(box(0.12, 0.9, 21, steelMat, -10.8, 0.45, 0));
  g.add(box(0.12, 0.9, 21, steelMat, 10.8, 0.45, 0));

  // Stairwell bulkhead at south edge
  g.add(makeBeveledBox(4.2, 2.8, 3.0, padMat, 0, 1.4, 9.2, 0.05, 0.02));
  addSignPlate(g, 'SÂN ĐÁP H-01', 'CỬA THOÁT HIỂM THÁP CÁCH LY', '#0f172a', '#fde047', '#f59e0b', 0, 2.3, 7.65, 2.8, 0.58, 0);

  // Red Explosive Fuel Barrel Cluster near stairwell
  const barrels = new THREE.Group();
  const drumMat = ZZPBR.makeCarPaintMaterial(0xdc2626, 0.35, 0.45);
  [
    [-0.45, 0],
    [0.45, 0],
    [0, -0.55],
  ].forEach(([dx, dz]) => {
    barrels.add(cyl(0.32, 0.32, 0.96, drumMat, dx, 0.48, dz, 16));
    barrels.add(cyl(0.34, 0.34, 0.08, stdMat(0xfacc15, 0.4), dx, 0.52, dz, 16));
  });
  barrels.position.set(-3.2, 0, 5.2);
  g.add(barrels);

  const blast = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 20, 18),
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.0, depthWrite: false })
  );
  blast.position.set(-3.2, 1.6, 5.2);
  blast.visible = false;
  g.add(blast);

  // Multi-part Sculpted Rescue Helicopter grounded at (0, 0, -2.5)
  const heli = new THREE.Group();
  const heliBodyMat = ZZPBR.makeCarPaintMaterial(0x1e3a5f, 0.24, 0.42);
  const heliStripeMat = ZZPBR.makeCarPaintMaterial(0xf59e0b, 0.24, 0.35);
  const glassMat = ZZPBR.createLabMaterial('glass', { color: 0xbae6fd, opacity: 0.45 });

  // Skids sitting cleanly on pad (y = 0)
  [-1.15, 1.15].forEach((sx) => {
    heli.add(box(0.14, 0.12, 4.4, steelMat, sx, 0.06, 0.1));
    heli.add(box(0.1, 0.56, 0.14, steelMat, sx, 0.34, -0.9));
    heli.add(box(0.1, 0.56, 0.14, steelMat, sx, 0.34, 1.1));
  });
  // Main cabin fuselage + bright rescue stripe + nose canopy
  heli.add(makeBeveledBox(2.4, 1.9, 4.6, heliBodyMat, 0, 1.48, 0.2, 0.28, 0.08));
  heli.add(box(2.46, 0.26, 4.5, heliStripeMat, 0, 1.1, 0.2));
  heli.add(makeBeveledBox(2.05, 1.15, 1.35, glassMat, 0, 1.56, 2.65, 0.24, 0.06, false));
  // Turbine cowling
  heli.add(makeBeveledBox(1.5, 0.72, 2.8, steelMat, 0, 2.65, 0.0, 0.16, 0.04));
  // Tail boom + fin
  heli.add(makeBeveledBox(0.55, 0.58, 4.4, heliBodyMat, 0, 1.72, -3.9, 0.08, 0.03));
  heli.add(makeBeveledBox(0.18, 1.4, 0.9, heliStripeMat, 0, 2.3, -5.85, 0.05, 0.02));
  // Nose searchlight cone
  const searchCone = ZZPBR.makeVolumetricCone(0xfef08a, 0.25, 2.2, 6.2, 0.08);
  searchCone.rotation.x = Math.PI / 2 - 0.35;
  searchCone.position.set(0, 0.65, 5.4);
  heli.add(searchCone);

  const mainRotor = new THREE.Group();
  mainRotor.add(cyl(0.22, 0.22, 0.32, steelMat, 0, 0.16, 0, 14));
  mainRotor.add(box(8.8, 0.04, 0.28, stdMat(0x0f172a, 0.4, 0.6), 0, 0.24, 0));
  mainRotor.add(box(0.28, 0.04, 8.8, stdMat(0x0f172a, 0.4, 0.6), 0, 0.24, 0));
  mainRotor.position.set(0, 3.05, 0.1);
  heli.add(mainRotor);

  const tailRotor = new THREE.Group();
  tailRotor.add(box(0.06, 1.45, 0.16, stdMat(0xf59e0b, 0.4, 0.3), 0, 0, 0));
  tailRotor.add(box(0.06, 0.16, 1.45, stdMat(0xf59e0b, 0.4, 0.3), 0, 0, 0));
  tailRotor.position.set(0.22, 2.35, -5.85);
  heli.add(tailRotor);

  heli.position.set(0, 0, -2.5);
  heli.rotation.y = 0.28;
  g.add(heli);

  const lPad = new THREE.PointLight(0xe0f2fe, 5.6, 30, 1.0);
  lPad.position.set(0, 7.2, 1.5);
  const lWarm = new THREE.PointLight(0xfbbf24, 4.4, 24, 1.0);
  lWarm.position.set(-4.5, 4.2, 4.5);
  g.add(lPad, lWarm);

  const p17 = ZZPBR.makeParticleField(160, 0xfbbf24, 20, 6, 20, 0.065, 'ember');
  g.add(p17);
  return { group: g, heli, mainRotor, tailRotor, barrels, blast, clouds, particles: p17 };
}

/**
 * S18: Dawn Rescue Helicopter Cabin Interior & Sunrise City Horizon
 */
export function buildS18(tex: Part3SetTex) {
  const g = new THREE.Group();
  const steelMat = ZZPBR.createLabMaterial('metal_brushed', { color: 0x334155 });
  const cabinWallMat = ZZPBR.createLabMaterial('painted_steel', { color: 0x475569 });
  const seatMat = ZZPBR.makeLeatherPhysicalMaterial(0x1e293b);

  // Golden Dawn Sky Dome + Rising Sun Sphere + Moving Clouds + City Silhouette far below
  g.add(ZZPBR.makeSkyDome('#1e3a5f', '#b45309', '#f59e0b'));
  g.add(ZZPBR.makeMoon(26, 6, -58, 4.2, 0xfef08a, 0xf97316));
  g.add(ZZPBR.makeTerrain(190, -18, 28, 0x1e293b, tex.asphalt.bumpMap));
  g.add(makeCitySkyline(-16, 0xfde68a, 42, 0xf97316));
  const clouds = ZZPBR.makeClouds(22, 6, 110);
  g.add(clouds);

  // Open-bay Helicopter Cabin interior deck (allows hero camera from outside/open door!)
  g.add(makeBeveledBox(4.2, 0.16, 5.6, steelMat, 0, -0.08, 0, 0.04, 0.01));
  g.add(makeBeveledBox(4.2, 0.18, 5.6, cabinWallMat, 0, 2.55, 0, 0.04, 0.01));
  // Left wall & forward cockpit bulkhead (right wall open for panoramic sunrise view!)
  g.add(box(0.18, 2.5, 5.6, cabinWallMat, -2.02, 1.25, 0));
  g.add(box(4.0, 2.5, 0.18, cabinWallMat, 0, 1.25, -2.72));
  // Cabin structural ribs on right doorway frame
  g.add(box(0.16, 2.5, 0.22, steelMat, 2.0, 1.25, -2.6));
  g.add(box(0.16, 2.5, 0.22, steelMat, 2.0, 1.25, 2.6));
  g.add(box(0.16, 0.42, 5.2, steelMat, 2.0, 0.21, 0));

  // Troop bench along left wall
  g.add(makeBeveledBox(0.68, 0.12, 3.6, seatMat, -1.55, 0.48, -0.2, 0.03, 0.01));
  g.add(makeBeveledBox(0.12, 0.62, 3.6, seatMat, -1.84, 0.85, -0.2, 0.03, 0.01));

  // Avionics & City Broadcast Console at forward bulkhead
  g.add(makeBeveledBox(2.4, 0.92, 0.72, steelMat, -0.4, 0.46, -2.2, 0.03, 0.01));
  const avScreen = makeDisplay(1.72, 0.86, makeHeliAvionicsTexture(), 0.55);
  avScreen.position.set(-0.4, 1.38, -2.42);
  g.add(avScreen);

  // Overhead spinning rotor disc hint
  const rotorBlur = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 4.4, 32),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide, transparent: true, opacity: 0.28 })
  );
  rotorBlur.rotation.x = -Math.PI / 2;
  rotorBlur.position.set(0, 2.85, 0);
  g.add(rotorBlur);

  const lSun = new THREE.PointLight(0xfde68a, 5.8, 22, 1.0);
  lSun.position.set(3.2, 2.2, 1.5);
  const lCabin = new THREE.PointLight(0xbae6fd, 4.6, 16, 1.0);
  lCabin.position.set(-0.6, 2.2, -0.8);
  g.add(lSun, lCabin);

  const p18 = ZZPBR.makeParticleField(120, 0xfef08a, 14, 5, 14, 0.05, 'dust');
  g.add(p18);
  return { group: g, rotorBlur, clouds, particles: p18 };
}
