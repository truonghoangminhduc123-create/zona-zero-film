import * as THREE from 'three';
import * as ZZPBR from './pbrMaterials';
import {
  makeArchitecturalSignTexture,
  makeBedroomPosterTexture,
  makeCctvScreenTexture,
  makeClockFaceTexture,
  makeLabMonitorTexture,
  makeMinistopFasciaTexture,
  makeMinistopPromoPosterTexture,
  makePosScreenTexture,
  makeWallBoardTexture,
} from './signTextures';

const _stdMatCache = new Map<string, THREE.MeshStandardMaterial>();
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

function makeBeveledBoxGeo(w: number, h: number, d: number, radius = 0.025, bevel = 0.008): THREE.ExtrudeGeometry {
  const key = `${w}|${h}|${d}|${radius}|${bevel}`;
  const cached = _beveledGeoCache.get(key);
  if (cached) return cached;

  const innerW = Math.max(0.01, w - bevel * 2);
  const innerH = Math.max(0.01, h - bevel * 2);
  const innerD = Math.max(0.004, d - bevel * 2);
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

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    bevelEnabled: true,
    bevelSegments: 1,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  geo.center();
  _beveledGeoCache.set(key, geo);
  return geo;
}

function beveledBox(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  radius = 0.025,
  bevel = 0.008,
  shadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(makeBeveledBoxGeo(w, h, d, radius, bevel), mat);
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

function lathe(
  points: Array<[number, number]>,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  segs = 20,
  shadow = true
): THREE.Mesh {
  const vecs = points.map(([r, py]) => new THREE.Vector2(r, py));
  const m = new THREE.Mesh(new THREE.LatheGeometry(vecs, segs), mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}

function makeDisplayPanel(
  w: number,
  h: number,
  tex: THREE.Texture,
  frameColor = 0x0f172a,
  thickness = 0.04,
  emissive = 0.18
): THREE.Group {
  const grp = new THREE.Group();
  const bezel = ZZPBR.createLabMaterial('metal_brushed', { color: frameColor });
  grp.add(beveledBox(w + 0.06, h + 0.06, thickness, bezel, 0, 0, -thickness / 2, 0.02, 0.006, false));
  const screenMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: 0xffffff,
    emissiveIntensity: emissive,
    roughness: 0.12,
    metalness: 0.05,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMat);
  screen.position.z = 0.002;
  grp.add(screen);
  return grp;
}

function makeSwivelChair(seatColor = 0x1e293b): THREE.Group {
  const chair = new THREE.Group();
  const dark = ZZPBR.createLabMaterial('metal_brushed', { color: 0x0f172a });
  const fabric = ZZPBR.makeFabricPhysicalMaterial(seatColor, 0.78);
  const pad = ZZPBR.makeLeatherPhysicalMaterial(seatColor);

  // 5-star caster base with dual wheels
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leg = beveledBox(0.036, 0.034, 0.3, dark, Math.sin(a) * 0.15, 0.048, Math.cos(a) * 0.15, 0.01, 0.004, false);
    leg.rotation.y = a;
    chair.add(leg);
    const wheel = cyl(0.026, 0.026, 0.032, stdMat(0x090d16, 0.85), Math.sin(a) * 0.28, 0.026, Math.cos(a) * 0.28, 10);
    wheel.castShadow = false;
    wheel.rotation.z = Math.PI / 2;
    wheel.rotation.y = a;
    chair.add(wheel);
  }
  chair.add(cyl(0.028, 0.038, 0.38, dark, 0, 0.24, 0, 12));
  // Contoured beveled seat cushion + ergonomic lumbar backrest
  chair.add(beveledBox(0.48, 0.085, 0.46, pad, 0, 0.46, 0, 0.06, 0.018));
  const back = beveledBox(0.44, 0.56, 0.075, fabric, 0, 0.78, 0.22, 0.08, 0.018);
  back.rotation.x = 0.08;
  chair.add(back);
  // Armrest supports + padded tops
  [-0.25, 0.25].forEach((ax) => {
    chair.add(cyl(0.018, 0.018, 0.22, dark, ax, 0.56, 0.02, 8));
    chair.add(beveledBox(0.055, 0.032, 0.28, pad, ax, 0.67, 0.02, 0.015, 0.008, false));
  });
  return chair;
}

function makePlantPot(heightScale = 1.0): THREE.Group {
  const grp = new THREE.Group();
  const potMat = stdMat(0xd6d3d1, 0.36, 0.06);
  const soilMat = stdMat(0x291d14, 0.95, 0.0);
  const leafMat = ZZPBR.createLabMaterial('foliage', { color: 0x15803d });

  // Turned ceramic planter
  grp.add(
    lathe(
      [
        [0, 0],
        [0.18, 0],
        [0.24, 0.38 * heightScale],
        [0.26, 0.43 * heightScale],
        [0.22, 0.43 * heightScale],
      ],
      potMat,
      0,
      0,
      0,
      20
    )
  );
  grp.add(cyl(0.21, 0.21, 0.03, soilMat, 0, 0.39 * heightScale, 0, 16));

  // Curved natural stems & arched leaf blades
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + i * 0.2;
    const h = (0.48 + (i % 3) * 0.16) * heightScale;
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.38 * heightScale, 0),
      new THREE.Vector3(Math.sin(a) * 0.09, 0.38 * heightScale + h * 0.55, Math.cos(a) * 0.09),
      new THREE.Vector3(Math.sin(a) * 0.2, 0.38 * heightScale + h, Math.cos(a) * 0.2),
    ]);
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 8, 0.014, 6, false), ZZPBR.createLabMaterial('bark')));
    const leaf = beveledBox(0.14, 0.014, 0.32, leafMat, Math.sin(a) * 0.22, 0.38 * heightScale + h, Math.cos(a) * 0.22, 0.05, 0.004, false);
    leaf.rotation.set(0.42, a, 0.12);
    grp.add(leaf);
  }
  return grp;
}

function makeWallClock(): THREE.Group {
  const grp = new THREE.Group();
  const rim = ZZPBR.createLabMaterial('metal_brushed', { color: 0x1e293b });
  const rimCyl = cyl(0.24, 0.24, 0.05, rim, 0, 0, 0, 28);
  rimCyl.rotation.x = Math.PI / 2;
  grp.add(rimCyl);
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(0.21, 28),
    new THREE.MeshStandardMaterial({ map: makeClockFaceTexture(), roughness: 0.2, metalness: 0.08 })
  );
  face.position.z = 0.028;
  grp.add(face);
  return grp;
}

function makeCeilingLightStrip(w = 1.4): THREE.Group {
  const grp = new THREE.Group();
  grp.add(beveledBox(w + 0.08, 0.055, 0.24, ZZPBR.createLabMaterial('metal_brushed', { color: 0x334155 }), 0, 0.028, 0, 0.02, 0.008, false));
  grp.add(box(w, 0.022, 0.16, ZZPBR.createLabMaterial('emissive_lamp', { color: 0xe0f2fe, emissive: 0xbae6fd }), 0, 0, 0, false));
  return grp;
}

function makeCeramicMug(colorHex: number, x: number, y: number, z: number): THREE.Group {
  const grp = new THREE.Group();
  const mat = stdMat(colorHex, 0.2, 0.08);
  grp.add(
    lathe(
      [
        [0, 0],
        [0.036, 0],
        [0.042, 0.095],
        [0.036, 0.095],
        [0.034, 0.015],
        [0, 0.015],
      ],
      mat,
      0,
      0,
      0,
      18
    )
  );
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 8, 14, Math.PI), mat);
  handle.rotation.z = -Math.PI / 2;
  handle.position.set(0.038, 0.05, 0);
  grp.add(handle);
  grp.position.set(x, y, z);
  return grp;
}

/**
 * Scene 1: Authentic teenage gamer bedroom details
 */
export function buildBedroomInterior(): THREE.Group {
  const grp = new THREE.Group();
  const wood = ZZPBR.createLabMaterial('wood', { color: 0x6b4b32 });
  const woodDark = ZZPBR.createLabMaterial('wood', { color: 0x3b281b });
  const metalDark = ZZPBR.createLabMaterial('metal_brushed', { color: 0x1e293b });

  // Woven bedroom rug
  const rugMat = ZZPBR.makeFabricPhysicalMaterial(0x1e293b, 0.94, {
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  grp.add(box(2.8, 0.015, 2.2, rugMat, 0.2, 0.008, -0.3, false));
  const rugTrimMat = ZZPBR.makeFabricPhysicalMaterial(0x3b82f6, 0.9, {
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  grp.add(box(2.5, 0.016, 1.9, rugTrimMat, 0.2, 0.009, -0.3, false));
  grp.add(box(2.3, 0.017, 1.7, rugMat, 0.2, 0.01, -0.3, false));

  // Detailed Bed with chamfered headboard, quilted mattress, folded duvet & soft beveled pillows
  const bed = new THREE.Group();
  bed.add(beveledBox(1.42, 0.26, 2.22, woodDark, 0, 0.14, 0, 0.03, 0.012));
  bed.add(beveledBox(1.44, 1.05, 0.1, wood, 0, 0.525, -1.08, 0.04, 0.014));
  bed.add(beveledBox(1.34, 0.22, 2.1, ZZPBR.makeFabricPhysicalMaterial(0xe2e8f0, 0.88), 0, 0.38, 0.02, 0.06, 0.02));
  bed.add(beveledBox(1.36, 0.15, 1.42, ZZPBR.makeFabricPhysicalMaterial(0x1e3a8a, 0.86), 0, 0.45, 0.34, 0.07, 0.025));
  bed.add(beveledBox(1.36, 0.16, 0.28, ZZPBR.makeFabricPhysicalMaterial(0x93c5fd, 0.85), 0, 0.46, -0.25, 0.05, 0.02));
  bed.add(beveledBox(0.56, 0.12, 0.36, ZZPBR.makeFabricPhysicalMaterial(0xf8fafc, 0.9), -0.32, 0.55, -0.82, 0.08, 0.028));
  bed.add(beveledBox(0.56, 0.12, 0.36, ZZPBR.makeFabricPhysicalMaterial(0xf8fafc, 0.9), 0.32, 0.55, -0.82, 0.08, 0.028));
  bed.position.set(2.15, 0, -1.55);
  grp.add(bed);

  // Nightstand + Lathe-turned Warm Reading Lamp
  const nightstand = new THREE.Group();
  nightstand.add(beveledBox(0.46, 0.52, 0.44, woodDark, 0, 0.26, 0, 0.02, 0.01));
  nightstand.add(beveledBox(0.4, 0.18, 0.03, wood, 0, 0.36, 0.22, 0.015, 0.006));
  nightstand.add(beveledBox(0.4, 0.18, 0.03, wood, 0, 0.14, 0.22, 0.015, 0.006));
  nightstand.add(
    lathe(
      [
        [0, 0.52],
        [0.09, 0.52],
        [0.075, 0.55],
        [0.02, 0.58],
        [0.015, 0.72],
      ],
      metalDark,
      0,
      0,
      0,
      18
    )
  );
  nightstand.add(
    lathe(
      [
        [0.15, 0.69],
        [0.11, 0.87],
        [0.0, 0.87],
      ],
      stdMat(0xfef3c7, 0.45, 0.05, 0xfbbf24, 0.9),
      0,
      0,
      0,
      20
    )
  );
  nightstand.position.set(3.1, 0, -2.35);
  grp.add(nightstand);

  // Glass-side Gaming PC Tower with RGB dual fans & glass panel
  const pcTower = new THREE.Group();
  pcTower.add(beveledBox(0.22, 0.44, 0.44, metalDark, 0, 0.22, 0, 0.015, 0.008));
  pcTower.add(box(0.02, 0.38, 0.38, ZZPBR.createLabMaterial('glass', { color: 0x38bdf8, opacity: 0.35 }), 0.105, 0.22, 0));
  const fan1 = cyl(0.055, 0.055, 0.02, stdMat(0x0ea5e9, 0.2, 0.2, 0x38bdf8, 1.5), 0.02, 0.32, 0.08, 16);
  fan1.rotation.z = Math.PI / 2;
  const fan2 = cyl(0.055, 0.055, 0.02, stdMat(0x22c55e, 0.2, 0.2, 0x22c55e, 1.3), 0.02, 0.16, 0.08, 16);
  fan2.rotation.z = Math.PI / 2;
  pcTower.add(fan1, fan2);
  pcTower.position.set(-2.08, 0.79, -1.68);
  grp.add(pcTower);

  // Desk RGB Mousepad, Mechanical Keyboard & Sculpted Mouse
  grp.add(beveledBox(0.76, 0.008, 0.34, stdMat(0x0f172a, 0.85, 0.05), -1.36, 0.794, -1.42, 0.02, 0.002, false));
  grp.add(beveledBox(0.36, 0.022, 0.13, metalDark, -1.42, 0.81, -1.42, 0.01, 0.004));
  grp.add(box(0.34, 0.008, 0.11, stdMat(0x22c55e, 0.3, 0.1, 0x38bdf8, 0.9), -1.42, 0.822, -1.42, false));
  grp.add(beveledBox(0.065, 0.032, 0.11, metalDark, -1.14, 0.812, -1.42, 0.024, 0.008));

  // Realistic 27" Monitor Chassis (aperture sits cleanly in front at z=-1.735, 0.72x0.405m)
  const mon = new THREE.Group();
  mon.add(beveledBox(0.24, 0.018, 0.16, metalDark, 0, 0.009, -0.02, 0.02, 0.004));
  mon.add(beveledBox(0.06, 0.28, 0.04, metalDark, 0, 0.15, -0.06, 0.01, 0.004));
  mon.add(beveledBox(0.77, 0.45, 0.024, metalDark, 0, 0.36, -0.035, 0.015, 0.004));
  mon.add(box(0.77, 0.022, 0.036, metalDark, 0, 0.575, -0.012));
  mon.add(box(0.77, 0.03, 0.036, metalDark, 0, 0.145, -0.012));
  mon.add(box(0.025, 0.43, 0.036, metalDark, -0.372, 0.36, -0.012));
  mon.add(box(0.025, 0.43, 0.036, metalDark, 0.372, 0.36, -0.012));
  mon.position.set(-1.4, 0.79, -1.735);
  grp.add(mon);

  // Desk lamp + ceramic mug with handle
  const deskLamp = new THREE.Group();
  deskLamp.add(cyl(0.07, 0.08, 0.02, metalDark, 0, 0.01, 0, 18));
  deskLamp.add(cyl(0.012, 0.012, 0.32, metalDark, 0, 0.17, 0, 12));
  deskLamp.add(beveledBox(0.18, 0.03, 0.05, metalDark, -0.07, 0.33, 0, 0.015, 0.005));
  deskLamp.add(box(0.14, 0.012, 0.04, stdMat(0xfef08a, 0.2, 0, 0xfde047, 1.4), -0.08, 0.312, 0, false));
  deskLamp.position.set(-0.76, 0.79, -1.78);
  grp.add(deskLamp);

  grp.add(makeCeramicMug(0xe11d48, -0.82, 0.79, -1.42));

  // Left wall Bookshelf (24 books batched into 1 InstancedMesh)
  const shelf = new THREE.Group();
  shelf.add(beveledBox(0.42, 1.95, 1.25, woodDark, 0, 0.975, 0, 0.02, 0.01));
  const bookColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xe2e8f0];
  const bookInst = new THREE.InstancedMesh(getBoxGeo(0.24, 1, 0.06), stdMat(0xffffff, 0.65), 24);
  bookInst.castShadow = false;
  bookInst.receiveShadow = false;
  const bookDummy = new THREE.Object3D();
  const bookCol = new THREE.Color();
  let bookIdx = 0;
  for (let sy = 0.42; sy <= 1.65; sy += 0.41) {
    shelf.add(box(0.44, 0.03, 1.21, wood, 0.02, sy, 0, false));
    for (let bi = 0; bi < 6; bi++) {
      const bh = 0.22 + (bi % 3) * 0.04;
      bookDummy.position.set(0.06, sy + 0.015 + bh / 2, -0.45 + bi * 0.085);
      bookDummy.scale.set(1, bh, 1);
      bookDummy.updateMatrix();
      bookInst.setMatrixAt(bookIdx, bookDummy.matrix);
      bookCol.setHex(bookColors[(bi + Math.round(sy * 10)) % bookColors.length]);
      bookInst.setColorAt(bookIdx, bookCol);
      bookIdx++;
    }
  }
  bookInst.instanceMatrix.needsUpdate = true;
  if (bookInst.instanceColor) bookInst.instanceColor.needsUpdate = true;
  shelf.add(bookInst);
  shelf.position.set(-3.14, 0, 1.45);
  grp.add(shelf);

  // Wall posters & clock
  const mcPoster = makeDisplayPanel(0.68, 0.96, makeBedroomPosterTexture('minecraft'), 0x1e293b, 0.03, 0.08);
  mcPoster.position.set(-2.35, 2.02, -2.85);
  grp.add(mcPoster);

  const cityPoster = makeDisplayPanel(0.68, 0.96, makeBedroomPosterTexture('city'), 0x1e293b, 0.03, 0.08);
  cityPoster.position.set(2.15, 2.05, -2.85);
  grp.add(cityPoster);

  const clock = makeWallClock();
  clock.rotation.y = Math.PI / 2;
  clock.position.set(-3.36, 2.25, -0.8);
  grp.add(clock);

  grp.add(makeCeilingLightStrip(1.3).translateY(3.48));

  // #1: Tall 2-Door Wooden Wardrobe with brushed brass handles
  const wardrobe = new THREE.Group();
  wardrobe.add(beveledBox(1.18, 2.15, 0.62, woodDark, 0, 1.075, 0, 0.025, 0.01));
  wardrobe.add(beveledBox(0.54, 1.98, 0.04, wood, -0.29, 1.09, 0.31, 0.015, 0.006));
  wardrobe.add(beveledBox(0.54, 1.98, 0.04, wood, 0.29, 1.09, 0.31, 0.015, 0.006));
  const brass = ZZPBR.createLabMaterial('metal_brushed', { color: 0xd97706 });
  wardrobe.add(cyl(0.012, 0.012, 0.22, brass, -0.06, 1.1, 0.34, 8));
  wardrobe.add(cyl(0.012, 0.012, 0.22, brass, 0.06, 1.1, 0.34, 8));
  wardrobe.position.set(2.85, 0, 0.85);
  wardrobe.rotation.y = -Math.PI / 2;
  grp.add(wardrobe);

  // #2: Split Wall Air Conditioner Unit with louver vent & status LED
  const wallAc = new THREE.Group();
  wallAc.add(beveledBox(1.15, 0.32, 0.24, whiteTrim(0xf1f5f9), 0, 0, 0, 0.04, 0.012));
  wallAc.add(box(0.98, 0.05, 0.04, metalDark, 0, -0.1, 0.11));
  wallAc.add(box(0.03, 0.02, 0.02, stdMat(0x22c55e, 0.2, 0, 0x22c55e, 1.6), 0.42, -0.04, 0.125, false));
  wallAc.position.set(2.15, 3.05, -2.78);
  grp.add(wallAc);

  // #3: Acoustic Guitar on Floor Stand + Backpack next to desk
  const guitar = new THREE.Group();
  guitar.add(cyl(0.18, 0.2, 0.09, ZZPBR.createLabMaterial('wood', { color: 0xb45309 }), 0, 0.26, 0, 16).rotateX(Math.PI / 2));
  guitar.add(cyl(0.13, 0.15, 0.09, ZZPBR.createLabMaterial('wood', { color: 0xb45309 }), 0, 0.46, 0, 16).rotateX(Math.PI / 2));
  guitar.add(cyl(0.045, 0.045, 0.095, metalDark, 0, 0.38, 0.006, 12).rotateX(Math.PI / 2));
  guitar.add(box(0.055, 0.48, 0.03, woodDark, 0, 0.78, 0));
  guitar.position.set(-2.95, 0, -2.35);
  guitar.rotation.set(-0.18, 0.42, 0);
  grp.add(guitar);

  const backpack = new THREE.Group();
  backpack.add(beveledBox(0.32, 0.42, 0.18, ZZPBR.makeFabricPhysicalMaterial(0x1e3a8a, 0.85), 0, 0.21, 0, 0.06, 0.02));
  backpack.add(beveledBox(0.24, 0.2, 0.08, ZZPBR.makeFabricPhysicalMaterial(0x0f172a, 0.88), 0, 0.15, 0.1, 0.04, 0.015));
  backpack.position.set(-0.32, 0, -1.35);
  backpack.rotation.y = 0.35;
  grp.add(backpack);

  // #4: Room Architectural Baseboards & Light Switch Plate by Bedroom Door
  const baseMat = ZZPBR.createLabMaterial('wood', { color: 0x1e293b });
  grp.add(box(7.0, 0.12, 0.04, baseMat, 0, 0.06, -2.87, false));
  grp.add(box(0.04, 0.12, 6.0, baseMat, -3.37, 0.06, 0, false));
  grp.add(box(0.04, 0.12, 6.0, baseMat, 3.37, 0.06, 0, false));
  grp.add(beveledBox(0.11, 0.15, 0.02, whiteTrim(0xf8fafc), 0.96, 1.32, 2.86, 0.01, 0.003, false));

  return grp;
}

/**
 * Scene 2: Realistic MINISTOP 24/7 storefront & convenience store interior
 */
export function buildMinistopExteriorAndInterior(): THREE.Group {
  const grp = new THREE.Group();
  const metal = ZZPBR.createLabMaterial('metal_brushed', { color: 0x334155 });
  const whiteTrimMat = stdMat(0xe2e8f0, 0.28, 0.12);
  const blueBrand = ZZPBR.makeCarPaintMaterial(0x0055a5, 0.28, 0.3);
  const woodCounter = ZZPBR.createLabMaterial('wood', { color: 0x855e3b });

  // 1) Illuminated MINISTOP 24/7 Lightbox Fascia + Tri-color beveled canopy over storefront
  const fascia = makeDisplayPanel(6.6, 1.05, makeMinistopFasciaTexture(), 0x0f172a, 0.16, 0.5);
  fascia.position.set(5.5, 3.25, -5.38);
  grp.add(fascia);

  grp.add(beveledBox(7.8, 0.1, 0.65, blueBrand, 5.5, 2.68, -5.2, 0.03, 0.015));
  grp.add(beveledBox(7.82, 0.05, 0.67, ZZPBR.makeCarPaintMaterial(0xfbbf24, 0.3, 0.2), 5.5, 2.63, -5.2, 0.02, 0.01, false));

  const promo1 = makeDisplayPanel(0.66, 0.98, makeMinistopPromoPosterTexture('KEM TƯƠI VANI', '12.000Đ', '#ec4899'), 0xffffff, 0.02, 0.24);
  promo1.position.set(4.36, 1.5, -5.54);
  const promo2 = makeDisplayPanel(0.66, 0.98, makeMinistopPromoPosterTexture('GÀ RÁN GIÒN', '29.000Đ', '#d97706'), 0xffffff, 0.02, 0.24);
  promo2.position.set(8.88, 1.5, -5.54);
  grp.add(promo1, promo2);

  // Exterior trash bin (LatheGeometry) & yellow safety bollards
  grp.add(
    lathe(
      [
        [0, 0],
        [0.19, 0],
        [0.22, 0.68],
        [0.23, 0.72],
        [0.17, 0.72],
      ],
      metal,
      1.45,
      0,
      -5.05,
      18
    )
  );
  grp.add(cyl(0.07, 0.07, 0.75, ZZPBR.makeCarPaintMaterial(0xfbbf24, 0.28, 0.3), 1.9, 0.375, -4.8, 16));
  grp.add(cyl(0.07, 0.07, 0.75, ZZPBR.makeCarPaintMaterial(0xfbbf24, 0.28, 0.3), 3.7, 0.375, -4.8, 16));

  // 2) Back Wall Illuminated Glass Beverage Coolers (96 Lathe bottles batched into 1 InstancedMesh)
  const coolerFrame = beveledBox(5.8, 2.25, 0.72, metal, 5.4, 1.125, -10.85, 0.03, 0.012, false);
  grp.add(coolerFrame);
  const itemColors = [0xef4444, 0x3b82f6, 0x22c55e, 0xf59e0b, 0xec4899, 0xf8fafc, 0x06b6d4];
  const bottleProfile: Array<[number, number]> = [
    [0, 0],
    [0.038, 0],
    [0.04, 0.13],
    [0.018, 0.18],
    [0.018, 0.22],
    [0, 0.22],
  ];
  const sharedBottleGeo = new THREE.LatheGeometry(
    bottleProfile.map(([r, py]) => new THREE.Vector2(r, py)),
    10
  );
  const bottleInst = new THREE.InstancedMesh(sharedBottleGeo, stdMat(0xffffff, 0.18, 0.08), 96);
  bottleInst.castShadow = false;
  bottleInst.receiveShadow = false;
  const itemDummy = new THREE.Object3D();
  const itemCol = new THREE.Color();
  let bottleIdx = 0;

  for (let bay = 0; bay < 4; bay++) {
    const bx = 3.25 + bay * 1.42;
    grp.add(box(1.24, 1.85, 0.04, stdMat(0xe0f2fe, 0.3, 0, 0xbae6fd, 0.58), bx, 1.15, -10.65, false));
    for (let s = 0; s < 4; s++) {
      const sy = 0.45 + s * 0.42;
      grp.add(box(1.22, 0.03, 0.42, whiteTrimMat, bx, sy, -10.55, false));
      for (let b = 0; b < 6; b++) {
        itemDummy.position.set(bx - 0.46 + b * 0.18, sy + 0.015, -10.48);
        itemDummy.scale.set(1, 1, 1);
        itemDummy.updateMatrix();
        bottleInst.setMatrixAt(bottleIdx, itemDummy.matrix);
        itemCol.setHex(itemColors[(bay * 3 + s + b) % itemColors.length]);
        bottleInst.setColorAt(bottleIdx, itemCol);
        bottleIdx++;
      }
    }
    grp.add(box(1.24, 1.86, 0.03, ZZPBR.createLabMaterial('glass', { color: 0xbae6fd, opacity: 0.24 }), bx, 1.15, -10.32, false));
    grp.add(beveledBox(0.03, 0.46, 0.05, whiteTrimMat, bx + 0.52, 1.18, -10.28, 0.01, 0.004, false));
  }
  bottleInst.instanceMatrix.needsUpdate = true;
  if (bottleInst.instanceColor) bottleInst.instanceColor.needsUpdate = true;
  grp.add(bottleInst);

  // 3) Checkout Counter + POS Touchscreen + Bánh Bao Steamer
  const counter = new THREE.Group();
  counter.add(beveledBox(1.15, 0.94, 2.35, woodCounter, 0, 0.47, 0, 0.03, 0.012, false));
  counter.add(beveledBox(1.22, 0.06, 2.42, whiteTrimMat, 0, 0.97, 0, 0.025, 0.01, false));
  counter.add(beveledBox(0.06, 0.18, 2.35, blueBrand, -0.59, 0.84, 0, 0.015, 0.006, false));
  const posScreen = makeDisplayPanel(0.46, 0.3, makePosScreenTexture(), 0x0f172a, 0.03, 0.55);
  posScreen.rotation.y = -Math.PI / 2;
  posScreen.rotation.x = -0.2;
  posScreen.position.set(-0.22, 1.2, -0.45);
  counter.add(posScreen);
  counter.add(beveledBox(0.32, 0.08, 0.34, metal, -0.1, 1.04, -0.45, 0.015, 0.005, false));
  counter.add(box(0.46, 0.54, 0.48, ZZPBR.createLabMaterial('glass', { color: 0xfef3c7, opacity: 0.35 }), -0.18, 1.27, 0.58, false));
  counter.add(beveledBox(0.48, 0.08, 0.5, stdMat(0xdc2626, 0.35, 0.2), -0.18, 1.04, 0.58, 0.02, 0.008, false));
  counter.add(beveledBox(0.48, 0.06, 0.5, stdMat(0xdc2626, 0.35, 0.2), -0.18, 1.56, 0.58, 0.02, 0.008, false));
  counter.position.set(8.65, 0, -7.85);
  grp.add(counter);

  // 4) Low Snack & Ramen Gondola Island behind actors (64 packs batched into 1 InstancedMesh)
  const gondola = new THREE.Group();
  gondola.add(box(2.1, 1.26, 0.1, metal, 0, 0.63, 0, false));
  const snackGeo = makeBeveledBoxGeo(0.17, 0.2, 0.14, 0.02, 0.006);
  const snackInst = new THREE.InstancedMesh(snackGeo, stdMat(0xffffff, 0.45), 64);
  snackInst.castShadow = false;
  snackInst.receiveShadow = false;
  let snackIdx = 0;
  for (let sy = 0.22; sy <= 1.06; sy += 0.28) {
    gondola.add(box(2.08, 0.03, 0.68, whiteTrimMat, 0, sy, 0, false));
    gondola.add(box(2.08, 0.04, 0.02, stdMat(0xfbbf24, 0.45), 0, sy, 0.35, false));
    for (let px = -0.82; px <= 0.85; px += 0.24) {
      const hex = itemColors[Math.abs(Math.round(px * 10 + sy * 10)) % itemColors.length];
      itemCol.setHex(hex);
      itemDummy.position.set(px, sy + 0.11, 0.2);
      itemDummy.scale.set(1, 1, 1);
      itemDummy.updateMatrix();
      snackInst.setMatrixAt(snackIdx, itemDummy.matrix);
      snackInst.setColorAt(snackIdx, itemCol);
      snackIdx++;

      itemDummy.position.set(px, sy + 0.11, -0.2);
      itemDummy.updateMatrix();
      snackInst.setMatrixAt(snackIdx, itemDummy.matrix);
      snackInst.setColorAt(snackIdx, itemCol);
      snackIdx++;
    }
  }
  snackInst.count = snackIdx;
  snackInst.instanceMatrix.needsUpdate = true;
  if (snackInst.instanceColor) snackInst.instanceColor.needsUpdate = true;
  gondola.add(snackInst);
  gondola.position.set(5.1, 0, -9.35);
  grp.add(gondola);

  [3.4, 7.2].forEach((lx) => {
    [-7.2, -9.6].forEach((lz) => {
      grp.add(makeCeilingLightStrip(1.8).translateX(lx).translateY(3.68).translateZ(lz));
    });
  });

  // #5: Countertop Slushy / Espresso Beverage Dispenser
  const espresso = new THREE.Group();
  espresso.add(beveledBox(0.46, 0.56, 0.44, metal, 0, 1.28, 0, 0.02, 0.008));
  espresso.add(cyl(0.1, 0.1, 0.28, ZZPBR.createLabMaterial('glass', { color: 0xf97316, opacity: 0.7 }), -0.1, 1.7, 0.05, 14));
  espresso.add(cyl(0.1, 0.1, 0.28, ZZPBR.createLabMaterial('glass', { color: 0x38bdf8, opacity: 0.7 }), 0.1, 1.7, 0.05, 14));
  espresso.position.set(8.65, 0, -6.95);
  grp.add(espresso);

  // #6: Ice Cream Chest Freezer with sliding glass lid
  const freezer = new THREE.Group();
  freezer.add(beveledBox(1.55, 0.84, 0.78, whiteTrimMat, 0, 0.42, 0, 0.03, 0.01, false));
  freezer.add(box(1.42, 0.04, 0.66, ZZPBR.createLabMaterial('glass', { color: 0xbae6fd, opacity: 0.4 }), 0, 0.86, 0, false));
  freezer.add(box(1.57, 0.16, 0.8, blueBrand, 0, 0.68, 0, false));
  freezer.position.set(5.4, 0, -6.35);
  grp.add(freezer);

  // #7: Illuminated 24/7 ATM Kiosk inside corner
  const atm = new THREE.Group();
  atm.add(beveledBox(0.68, 1.88, 0.56, blueBrand, 0, 0.94, 0, 0.03, 0.01));
  atm.add(makeDisplayPanel(0.42, 0.32, makeLabMonitorTexture('ATM 24/7 • RÚT TIỀN', '#38bdf8'), 0x0f172a, 0.03, 0.65).translateY(1.36).translateZ(0.29));
  atm.add(beveledBox(0.42, 0.08, 0.18, metal, 0, 1.06, 0.32, 0.01, 0.004));
  atm.position.set(1.62, 0, -10.8);
  grp.add(atm);

  // #8: Magazine & Newspaper Display Stand
  const magRack = new THREE.Group();
  magRack.add(beveledBox(1.1, 1.28, 0.42, metal, 0, 0.64, 0, 0.02, 0.008));
  for (let r = 0; r < 3; r++) {
    magRack.add(box(1.0, 0.28, 0.04, stdMat(itemColors[r], 0.5), 0, 0.42 + r * 0.34, 0.2));
  }
  magRack.position.set(6.8, 0, -6.2);
  grp.add(magRack);

  return grp;
}

/**
 * Scene 3: Alley dumpsters + Apartment Sunrise Lobby interior
 */
export function buildLobbyInterior(): THREE.Group {
  const grp = new THREE.Group();
  const metal = ZZPBR.createLabMaterial('metal_brushed', { color: 0x334155 });
  const darkMetal = ZZPBR.createLabMaterial('metal_brushed', { color: 0x1e293b });
  const wood = ZZPBR.createLabMaterial('wood', { color: 0x62432a });

  // Exterior Alley: ribbed lidded dumpster & AC condensers
  const dumpster = new THREE.Group();
  dumpster.add(beveledBox(1.52, 1.08, 2.08, stdMat(0x14532d, 0.58, 0.25), 0, 0.62, 0, 0.04, 0.015));
  dumpster.add(beveledBox(1.58, 0.09, 2.16, darkMetal, 0, 1.2, 0, 0.03, 0.01));
  dumpster.add(box(1.62, 0.06, 0.12, metal, 0, 1.12, -0.95));
  dumpster.add(box(1.62, 0.06, 0.12, metal, 0, 1.12, 0.95));
  [-0.55, 0.55].forEach((wx) => {
    [-0.78, 0.78].forEach((wz) => {
      dumpster.add(cyl(0.1, 0.1, 0.08, darkMetal, wx, 0.1, wz, 14));
    });
  });
  dumpster.position.set(-1.85, 0, 1.8);
  grp.add(dumpster);

  [0.5, 4.2].forEach((az) => {
    const ac = new THREE.Group();
    ac.add(beveledBox(0.32, 0.56, 0.82, stdMat(0xcbd5e1, 0.45, 0.3), 0, 0, 0, 0.02, 0.008));
    ac.add(cyl(0.2, 0.2, 0.04, darkMetal, 0.16, 0, -0.1, 18).rotateZ(Math.PI / 2));
    ac.position.set(-2.45, 2.5, az);
    grp.add(ac);
  });

  // Lobby Reception Desk with marble top & brass trim
  const desk = new THREE.Group();
  desk.add(beveledBox(2.6, 1.02, 0.85, wood, 0, 0.51, 0, 0.03, 0.01));
  desk.add(
    beveledBox(
      2.7,
      0.07,
      0.96,
      stdMat(0xe2e8f0, 0.18, 0.08),
      0,
      1.05,
      0,
      0.03,
      0.012
    )
  );
  desk.add(beveledBox(2.58, 0.18, 0.04, stdMat(0xf59e0b, 0.25, 0.78), 0, 0.72, 0.44, 0.01, 0.004));
  const recMon = makeDisplayPanel(0.55, 0.34, makeLabMonitorTexture('LỄ TÂN SUNRISE • AN NINH', '#38bdf8'), 0x0f172a, 0.03, 0.38);
  recMon.position.set(-0.35, 1.28, 0.05);
  desk.add(recMon);
  desk.add(makeSwivelChair(0x1e293b).translateZ(-0.68));
  desk.position.set(-4.2, 0, -11.4);
  grp.add(desk);

  // Waiting area beveled leather sofa & throw pillows + glass coffee table
  const sofa = new THREE.Group();
  const leather = ZZPBR.makeLeatherPhysicalMaterial(0x3a2b25);
  const pillowMat = ZZPBR.makeFabricPhysicalMaterial(0x0f766e, 0.85);
  sofa.add(beveledBox(0.85, 0.36, 2.2, leather, 0, 0.22, 0, 0.06, 0.02));
  sofa.add(beveledBox(0.2, 0.72, 2.2, leather, -0.34, 0.54, 0, 0.05, 0.02));
  sofa.add(beveledBox(0.85, 0.54, 0.18, leather, 0, 0.45, -1.01, 0.04, 0.018));
  sofa.add(beveledBox(0.85, 0.54, 0.18, leather, 0, 0.45, 1.01, 0.04, 0.018));
  sofa.add(beveledBox(0.18, 0.28, 0.32, pillowMat, -0.15, 0.52, -0.75, 0.06, 0.022));
  sofa.add(beveledBox(0.18, 0.28, 0.32, pillowMat, -0.15, 0.52, 0.75, 0.06, 0.022));
  sofa.position.set(-5.85, 0, -7.2);
  grp.add(sofa);

  const coffeeTbl = new THREE.Group();
  coffeeTbl.add(beveledBox(0.65, 0.04, 1.15, ZZPBR.createLabMaterial('glass', { color: 0xbae6fd, opacity: 0.45 }), 0, 0.42, 0, 0.04, 0.008));
  coffeeTbl.add(beveledBox(0.56, 0.4, 0.05, darkMetal, 0, 0.2, -0.45, 0.015, 0.006));
  coffeeTbl.add(beveledBox(0.56, 0.4, 0.05, darkMetal, 0, 0.2, 0.45, 0.015, 0.006));
  coffeeTbl.position.set(-4.65, 0, -7.2);
  grp.add(coffeeTbl);

  // Elevator bank on right wall
  [-11.0, -8.0].forEach((ez) => {
    const elev = new THREE.Group();
    elev.add(beveledBox(0.14, 2.5, 1.75, metal, 0, 1.25, 0, 0.02, 0.008));
    elev.add(beveledBox(0.06, 2.38, 0.74, ZZPBR.createLabMaterial('metal_brushed', { color: 0x64748b }), -0.05, 1.19, -0.38, 0.01, 0.004));
    elev.add(beveledBox(0.06, 2.38, 0.74, ZZPBR.createLabMaterial('metal_brushed', { color: 0x64748b }), -0.05, 1.19, 0.38, 0.01, 0.004));
    elev.add(box(0.04, 0.18, 0.34, stdMat(0x0f172a, 0.3, 0.4, 0xef4444, 0.75), -0.08, 2.66, 0));
    elev.position.set(6.55, 0, ez);
    grp.add(elev);
  });

  const dirBoard = makeDisplayPanel(2.1, 1.26, makeWallBoardTexture('lobby'), 0x1e293b, 0.05, 0.25);
  dirBoard.position.set(-2.4, 2.15, -14.74);
  grp.add(dirBoard);

  const mailBank = new THREE.Group();
  mailBank.add(beveledBox(2.2, 1.25, 0.34, metal, 0, 0.92, 0, 0.02, 0.008));
  const mailDoorGeo = makeBeveledBoxGeo(0.36, 0.28, 0.04, 0.01, 0.004);
  const mailInst = new THREE.InstancedMesh(mailDoorGeo, ZZPBR.createLabMaterial('metal_brushed', { color: 0x94a3b8 }), 15);
  mailInst.castShadow = false;
  mailInst.receiveShadow = false;
  const mailDummy = new THREE.Object3D();
  let mailIdx = 0;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 5; c++) {
      mailDummy.position.set(-0.8 + c * 0.4, 0.55 + r * 0.34, 0.18);
      mailDummy.updateMatrix();
      mailInst.setMatrixAt(mailIdx++, mailDummy.matrix);
    }
  }
  mailInst.instanceMatrix.needsUpdate = true;
  mailBank.add(mailInst);
  mailBank.position.set(-5.0, 0, -14.58);
  grp.add(mailBank);

  grp.add(makePlantPot(1.15).translateX(-2.4).translateZ(-4.55));
  grp.add(makePlantPot(1.15).translateX(2.4).translateZ(-4.55));
  grp.add(makePlantPot(1.0).translateX(5.6).translateZ(-5.2));
  grp.add(box(0.06, 0.95, 2.1, metal, 2.68, 1.05, -16.1));

  [-3.2, 0, 3.2].forEach((lx) => {
    [-7.5, -11.5].forEach((lz) => {
      grp.add(makeCeilingLightStrip(1.4).translateX(lx).translateY(4.06).translateZ(lz));
    });
  });

  // #9: Geometric Warm Lobby Chandelier
  const chand = new THREE.Group();
  const brassMat = ZZPBR.createLabMaterial('metal_brushed', { color: 0xf59e0b });
  chand.add(cyl(0.02, 0.02, 0.6, brassMat, 0, 0.3, 0, 8));
  chand.add(new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.028, 10, 28), brassMat).rotateX(Math.PI / 2));
  chand.add(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.018, 8, 28), ZZPBR.createLabMaterial('emissive_lamp', { color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 1.35 })).rotateX(Math.PI / 2).translateY(-0.02));
  chand.position.set(0, 3.55, -9.5);
  grp.add(chand);

  // #10: Dual Stainless Security Turnstile Gates
  [1.0, 2.2, 3.4].forEach((tx, idx) => {
    const ped = new THREE.Group();
    ped.add(beveledBox(0.24, 0.96, 1.35, metal, 0, 0.48, 0, 0.04, 0.012));
    ped.add(box(0.14, 0.04, 0.22, stdMat(0x22c55e, 0.2, 0, 0x22c55e, 1.4), 0, 0.98, 0.52, false));
    if (idx < 2) {
      ped.add(box(0.88, 0.56, 0.04, ZZPBR.createLabMaterial('glass', { color: 0x38bdf8, opacity: 0.45 }), 0.56, 0.62, 0, false));
    }
    ped.position.set(tx, 0, -12.6);
    grp.add(ped);
  });

  // #11: Umbrella Stand & Lobby Architectural Baseboards
  grp.add(cyl(0.16, 0.16, 0.55, metal, -2.05, 0.275, -4.45, 14));
  grp.add(box(0.06, 0.14, 10.6, darkMetal, -6.58, 0.07, -9.5, false));
  grp.add(box(0.06, 0.14, 10.6, darkMetal, 6.58, 0.07, -9.5, false));

  return grp;
}

/**
 * Scene 4: Realistic Police / Security Guard Room
 */
export function buildGuardRoomInterior(): THREE.Group {
  const grp = new THREE.Group();
  const darkMetal = ZZPBR.createLabMaterial('metal_brushed', { color: 0x1e293b });
  const steel = ZZPBR.createLabMaterial('metal_brushed', { color: 0x475569 });
  const wood = ZZPBR.createLabMaterial('wood', { color: 0x5c4028 });

  const desk = new THREE.Group();
  desk.add(beveledBox(2.45, 0.06, 1.05, wood, 0, 0.85, 0, 0.025, 0.01));
  desk.add(beveledBox(0.55, 0.82, 0.95, darkMetal, -0.88, 0.41, 0, 0.02, 0.008));
  desk.add(beveledBox(0.55, 0.82, 0.95, darkMetal, 0.88, 0.41, 0, 0.02, 0.008));
  desk.add(box(1.1, 0.72, 0.06, darkMetal, 0, 0.42, 0.44));

  const cctvCenter = makeDisplayPanel(0.95, 0.54, makeCctvScreenTexture('guard'), 0x090d16, 0.03, 0.52);
  cctvCenter.position.set(-0.15, 1.24, -0.18);
  desk.add(cctvCenter);
  desk.add(box(0.08, 0.2, 0.08, darkMetal, -0.15, 0.95, -0.22));

  const cctvSide = makeDisplayPanel(0.62, 0.38, makeLabMonitorTexture('CỬA CUỐN • KHÓA THÉP', '#22c55e'), 0x090d16, 0.03, 0.42);
  cctvSide.rotation.y = -0.35;
  cctvSide.position.set(0.68, 1.16, -0.1);
  desk.add(cctvSide);

  desk.add(beveledBox(0.42, 0.02, 0.14, darkMetal, -0.15, 0.89, 0.15, 0.01, 0.004));
  desk.add(makeCeramicMug(0xf8fafc, 0.38, 0.88, 0.18));
  const guardChair = makeSwivelChair(0x1e3a8a);
  guardChair.rotation.y = Math.PI;
  guardChair.position.set(0, 0, -0.78);
  desk.add(guardChair);

  desk.position.set(1.8, 0, -2.5);
  grp.add(desk);

  const board = makeDisplayPanel(2.6, 1.56, makeWallBoardTexture('police'), 0x1e293b, 0.05, 0.24);
  board.position.set(0.2, 1.98, -5.32);
  grp.add(board);

  const clock = makeWallClock();
  clock.position.set(-2.2, 2.38, -5.31);
  grp.add(clock);

  const lockers = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const lx = -3.6 + i * 0.65;
    lockers.add(beveledBox(0.52, 2.1, 0.62, steel, 0, 1.05, lx, 0.015, 0.006));
    lockers.add(beveledBox(0.03, 1.96, 0.56, ZZPBR.createLabMaterial('metal_brushed', { color: 0x64748b }), 0.26, 1.05, lx, 0.01, 0.004));
    lockers.add(box(0.04, 0.16, 0.04, darkMetal, 0.29, 1.12, lx + 0.2));
  }
  lockers.position.set(-5.55, 0, 0);
  grp.add(lockers);

  for (let f = 0; f < 2; f++) {
    const cab = new THREE.Group();
    cab.add(beveledBox(0.62, 1.45, 0.54, steel, 0, 0.725, 0, 0.015, 0.006));
    for (let d = 0; d < 4; d++) {
      cab.add(beveledBox(0.04, 0.28, 0.48, darkMetal, -0.31, 0.24 + d * 0.33, 0, 0.01, 0.004));
    }
    cab.position.set(5.48, 0, -4.1 + f * 0.62);
    grp.add(cab);
  }

  // Turned water dispenser jug
  const cooler = new THREE.Group();
  cooler.add(beveledBox(0.42, 0.95, 0.42, whiteTrim(0xe2e8f0), 0, 0.475, 0, 0.025, 0.01));
  cooler.add(
    lathe(
      [
        [0.06, 0.95],
        [0.15, 1.02],
        [0.15, 1.32],
        [0.06, 1.39],
        [0, 1.39],
      ],
      ZZPBR.createLabMaterial('glass', { color: 0x38bdf8, opacity: 0.48 }),
      0,
      0,
      0,
      20
    )
  );
  cooler.position.set(5.45, 0, -2.6);
  grp.add(cooler);

  const secSign = makeDisplayPanel(
    2.1,
    0.48,
    makeArchitecturalSignTexture('TRẠM BẢO VỆ TẦNG 1', 'AN NINH KHU VỰC A', '#0f172a', '#fde047', '#3b82f6'),
    0x0f172a,
    0.04,
    0.35
  );
  secSign.rotation.y = Math.PI;
  secSign.position.set(-0.875, 3.22, 1.32);
  grp.add(secSign);

  const frontNotice = makeDisplayPanel(
    1.8,
    0.46,
    makeArchitecturalSignTexture('KHU VỰC PHONG TỎA', 'CỬA CUỐN BẢO VỆ KHẨN CẤP', '#450a0a', '#fecaca', '#ef4444'),
    0x1e293b,
    0.04,
    0.32
  );
  frontNotice.rotation.y = Math.PI;
  frontNotice.position.set(2.85, 3.22, 1.32);
  grp.add(frontNotice);

  const keyBox = new THREE.Group();
  keyBox.add(beveledBox(0.54, 0.68, 0.14, steel, 0, 0, 0, 0.015, 0.005));
  keyBox.add(box(0.42, 0.54, 0.03, ZZPBR.createLabMaterial('glass', { opacity: 0.35 }), 0, 0, -0.075));
  keyBox.position.set(-3.4, 1.65, 1.3);
  grp.add(keyBox);

  // Turned Fire Extinguisher
  const ext = new THREE.Group();
  ext.add(
    lathe(
      [
        [0, 0],
        [0.1, 0],
        [0.1, 0.45],
        [0.04, 0.54],
        [0.025, 0.58],
      ],
      ZZPBR.makeCarPaintMaterial(0xdc2626, 0.25, 0.3),
      0,
      0,
      0,
      18
    )
  );
  ext.position.set(-2.6, 0, 1.2);
  grp.add(ext);

  [-2.5, 2.5].forEach((lx) => {
    grp.add(makeCeilingLightStrip(1.6).translateX(lx).translateY(3.56).translateZ(-2.2));
  });

  // #12: Armored Evidence & Firearm Safe Cabinet
  const safe = new THREE.Group();
  safe.add(beveledBox(0.84, 1.65, 0.68, darkMetal, 0, 0.825, 0, 0.025, 0.01));
  safe.add(cyl(0.08, 0.08, 0.05, ZZPBR.createLabMaterial('metal_brushed', { color: 0x94a3b8 }), -0.43, 0.96, 0.1, 14).rotateZ(Math.PI / 2));
  safe.position.set(5.32, 0, -0.4);
  grp.add(safe);

  // #13: Break-corner Mini Fridge & Microwave
  const fridge = new THREE.Group();
  fridge.add(beveledBox(0.58, 0.92, 0.58, steel, 0, 0.46, 0, 0.025, 0.01));
  fridge.add(beveledBox(0.48, 0.28, 0.36, whiteTrim(0xe2e8f0), 0, 1.07, -0.04, 0.02, 0.008));
  fridge.add(box(0.28, 0.18, 0.03, ZZPBR.createLabMaterial('glass', { opacity: 0.4 }), -0.06, 1.07, 0.15));
  fridge.position.set(-5.35, 0, -4.1);
  fridge.rotation.y = Math.PI / 2;
  grp.add(fridge);

  // #14: Wall First-Aid Kit Cabinet
  const medCab = new THREE.Group();
  medCab.add(beveledBox(0.42, 0.48, 0.14, whiteTrim(0xf8fafc), 0, 0, 0, 0.02, 0.006));
  medCab.add(box(0.2, 0.06, 0.03, stdMat(0xdc2626, 0.4), 0, 0, 0.075));
  medCab.add(box(0.06, 0.2, 0.03, stdMat(0xdc2626, 0.4), 0, 0, 0.075));
  medCab.position.set(-4.2, 1.65, -5.3);
  grp.add(medCab);

  return grp;
}

function whiteTrim(colorHex: number) {
  return stdMat(colorHex, 0.28, 0.12);
}

/**
 * Scene 5: Parking Garage & Ambulance interior medical fittings
 */
export function buildGarageDetails(): THREE.Group {
  const grp = new THREE.Group();
  const darkMetal = ZZPBR.createLabMaterial('metal_brushed', { color: 0x334155 });

  const lineMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.78,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  [-8.5, -5.0, 5.0, 8.5].forEach((px) => {
    grp.add(box(0.12, 0.012, 5.2, lineMat, px, 0.008, -7.2, false));
  });
  [-6.8, 6.8].forEach((sx) => {
    grp.add(beveledBox(1.9, 0.14, 0.2, stdMat(0xeab308, 0.65), sx, 0.07, -9.2, 0.03, 0.01));
  });

  [
    [-4.95, 1.5, -3.48],
    [4.95, 1.5, -3.48],
  ].forEach(([fx, fy, fz]) => {
    const fireCab = new THREE.Group();
    fireCab.add(beveledBox(0.55, 0.78, 0.2, ZZPBR.makeCarPaintMaterial(0xdc2626, 0.3, 0.25), 0, 0, 0, 0.02, 0.008));
    fireCab.add(box(0.42, 0.45, 0.04, ZZPBR.createLabMaterial('glass', { opacity: 0.35 }), 0, 0.08, 0.11));
    fireCab.position.set(fx, fy, fz);
    grp.add(fireCab);
  });

  const crateMat = ZZPBR.createLabMaterial('wood', { color: 0x6b4b32 });
  grp.add(beveledBox(1.4, 0.16, 1.1, crateMat, -9.5, 0.08, -2.5, 0.02, 0.008));
  grp.add(beveledBox(0.75, 0.55, 0.75, stdMat(0x1e3a8a, 0.55), -9.7, 0.43, -2.6, 0.03, 0.01));
  grp.add(beveledBox(0.58, 0.46, 0.58, stdMat(0x991b1b, 0.5), -9.15, 0.39, -2.2, 0.03, 0.01));

  const b1Sign = makeDisplayPanel(
    2.4,
    0.58,
    makeArchitecturalSignTexture('TẦNG HẦM B1 • BÃI XE', 'LỐI LÊN CẦU THANG BỘ ↑', '#111827', '#fbbf24', '#f59e0b'),
    0x0f172a,
    0.04,
    0.3
  );
  b1Sign.rotation.y = Math.PI;
  b1Sign.position.set(0, 3.1, 8.25);
  grp.add(b1Sign);

  grp.add(box(0.45, 0.08, 22, darkMetal, 0, 3.88, -2, false));
  [-4, 2, 7].forEach((lz) => {
    grp.add(makeCeilingLightStrip(2.0).translateY(4.06).translateZ(lz));
  });

  // #15: Red Rolling Mechanic Tool Chest
  const toolChest = new THREE.Group();
  const redPaint = ZZPBR.makeCarPaintMaterial(0xb91c1c, 0.3, 0.45);
  toolChest.add(beveledBox(1.15, 0.96, 0.56, redPaint, 0, 0.54, 0, 0.02, 0.008));
  for (let dr = 0; dr < 4; dr++) {
    toolChest.add(box(1.02, 0.16, 0.03, darkMetal, 0, 0.24 + dr * 0.21, 0.285));
  }
  toolChest.position.set(8.6, 0, -5.2);
  toolChest.rotation.y = -0.5;
  grp.add(toolChest);

  // #16: Heavy Tire Rack & Safety Traffic Cones
  const tireMat = ZZPBR.createLabMaterial('rubber');
  for (let ti = 0; ti < 4; ti++) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.11, 10, 18), tireMat);
    t.position.set(-9.6 + ti * 0.26, 0.42, -7.8);
    grp.add(t);
  }
  const coneMat = ZZPBR.makeCarPaintMaterial(0xf97316, 0.35, 0.1);
  [
    [-4.3, -9.1],
    [4.3, -9.1],
  ].forEach(([cx, cz]) => {
    grp.add(cyl(0.04, 0.18, 0.62, coneMat, cx, 0.31, cz, 12));
  });

  // #17: EV Charger Station Pillar
  const charger = new THREE.Group();
  charger.add(beveledBox(0.42, 1.55, 0.28, ZZPBR.createLabMaterial('metal_brushed', { color: 0xe2e8f0 }), 0, 0.775, 0, 0.03, 0.01));
  charger.add(box(0.28, 0.34, 0.04, stdMat(0x0ea5e9, 0.2, 0.1, 0x38bdf8, 1.1), 0, 1.18, 0.15, false));
  charger.position.set(3.2, 0, -9.2);
  grp.add(charger);

  return grp;
}

/**
 * Scene 6/7: Rooftop Industrial HVAC Chillers, Water Tank & Telecom Mast
 */
export function buildRooftopDetails(): THREE.Group {
  const grp = new THREE.Group();
  const steel = ZZPBR.createLabMaterial('metal_brushed', { color: 0x475569 });
  const darkMetal = ZZPBR.createLabMaterial('metal_brushed', { color: 0x1e293b });

  // #18: Dual HVAC Chiller Units + Galvanized Exhaust Ductwork
  const hvac = new THREE.Group();
  hvac.add(beveledBox(2.4, 1.35, 1.55, steel, 0, 0.675, 0, 0.03, 0.01));
  [-0.58, 0.58].forEach((fx) => {
    hvac.add(cyl(0.42, 0.42, 0.12, darkMetal, fx, 1.38, 0, 16));
  });
  hvac.add(box(1.8, 0.46, 0.46, steel, -1.9, 0.75, 0));
  hvac.position.set(6.5, 0, 2.0);
  grp.add(hvac);

  // #19: Elevated Stainless Water Tank + Caged Maintenance Ladder
  const tank = new THREE.Group();
  [
    [-0.75, -0.75],
    [0.75, -0.75],
    [-0.75, 0.75],
    [0.75, 0.75],
  ].forEach(([lx, lz]) => {
    tank.add(cyl(0.06, 0.07, 1.2, darkMetal, lx, 0.6, lz, 10));
  });
  tank.add(cyl(1.15, 1.15, 2.3, ZZPBR.createLabMaterial('metal_brushed', { color: 0x94a3b8 }), 0, 2.35, 0, 22));
  tank.add(cyl(0.25, 1.15, 0.45, ZZPBR.createLabMaterial('metal_brushed', { color: 0x94a3b8 }), 0, 3.72, 0, 22));
  tank.position.set(-8.6, 0, -5.2);
  grp.add(tank);

  // #20: Rooftop Telecom Antenna Tower + Red Aviation Beacon
  const mast = new THREE.Group();
  mast.add(cyl(0.07, 0.18, 5.2, steel, 0, 2.6, 0, 12));
  mast.add(cyl(0.32, 0.32, 0.14, whiteTrim(0xf8fafc), 0.28, 3.9, 0, 14).rotateZ(Math.PI / 2));
  mast.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), stdMat(0xef4444, 0.1, 0, 0xef4444, 2.4)).translateY(5.3));
  mast.position.set(9.4, 0, 6.2);
  grp.add(mast);

  return grp;
}

/**
 * Scene 9: Tower B Surveillance Command Room
 */
export function buildCommandRoomInterior(): THREE.Group {
  const grp = new THREE.Group();
  const darkMetal = ZZPBR.createLabMaterial('metal_brushed', { color: 0x0f172a });
  const steel = ZZPBR.createLabMaterial('metal_brushed', { color: 0x334155 });

  const consoleGrp = new THREE.Group();
  consoleGrp.add(beveledBox(4.8, 0.06, 1.08, darkMetal, 0, 0.9, 0, 0.04, 0.01));
  consoleGrp.add(beveledBox(4.5, 0.86, 0.85, stdMat(0x1e293b, 0.45, 0.55), 0, 0.43, 0, 0.03, 0.01));

  const leftMon = makeDisplayPanel(0.85, 0.5, makeLabMonitorTexture('TRẠM Z-04 • TÍN HIỆU', '#38bdf8'), 0x0f172a, 0.03, 0.44);
  leftMon.rotation.y = 0.28;
  leftMon.position.set(-1.55, 1.24, -0.1);
  consoleGrp.add(leftMon);

  const rightMon = makeDisplayPanel(0.85, 0.5, makeLabMonitorTexture('KHÓA AN NINH THÁP B', '#f43f5e'), 0x0f172a, 0.03, 0.44);
  rightMon.rotation.y = -0.28;
  rightMon.position.set(1.55, 1.24, -0.1);
  consoleGrp.add(rightMon);

  [-0.95, 0.95].forEach((kx) => {
    consoleGrp.add(beveledBox(0.48, 0.025, 0.16, steel, kx, 0.94, 0.2, 0.01, 0.004));
  });
  consoleGrp.position.set(0, 0, -3.5);
  grp.add(consoleGrp);

  const c1 = makeSwivelChair(0x1e293b);
  c1.rotation.y = Math.PI + 0.25;
  c1.position.set(-1.75, 0, -2.65);
  const c2 = makeSwivelChair(0x1e293b);
  c2.rotation.y = Math.PI - 0.25;
  c2.position.set(1.75, 0, -2.65);
  grp.add(c1, c2);

  const mainCctv = makeDisplayPanel(3.2, 1.68, makeCctvScreenTexture('command'), 0x090d16, 0.06, 0.58);
  mainCctv.position.set(0, 2.02, -4.56);
  grp.add(mainCctv);

  [-4.3, 4.3].forEach((sx, ri) => {
    const rack = new THREE.Group();
    rack.add(beveledBox(0.95, 2.45, 0.92, darkMetal, 0, 1.225, 0, 0.025, 0.01));
    rack.add(box(0.84, 2.25, 0.04, ZZPBR.createLabMaterial('glass', { color: 0x38bdf8, opacity: 0.28 }), 0, 1.22, 0.47));
    for (let u = 0; u < 6; u++) {
      const uy = 0.4 + u * 0.32;
      rack.add(beveledBox(0.76, 0.14, 0.06, steel, 0, uy, 0.42, 0.01, 0.004));
      rack.add(box(0.08, 0.04, 0.02, stdMat(ri === 0 ? 0x22c55e : 0x38bdf8, 0.2, 0, ri === 0 ? 0x22c55e : 0x38bdf8, 1.5), -0.26, uy, 0.455));
      rack.add(box(0.08, 0.04, 0.02, stdMat(0xf59e0b, 0.2, 0, 0xf59e0b, 1.2), -0.14, uy, 0.455));
    }
    rack.position.set(sx, 0, -3.9);
    grp.add(rack);
  });

  const wallBoard = makeDisplayPanel(2.2, 1.32, makeWallBoardTexture('police'), 0x0f172a, 0.04, 0.25);
  wallBoard.rotation.y = Math.PI / 2;
  wallBoard.position.set(-5.2, 1.95, -0.5);
  grp.add(wallBoard);

  const ac = beveledBox(0.28, 0.34, 1.25, whiteTrim(0xe2e8f0), -5.12, 3.05, 1.8, 0.03, 0.01);
  grp.add(ac);

  [-2.5, 2.5].forEach((lx) => {
    grp.add(makeCeilingLightStrip(1.8).translateX(lx).translateY(3.56).translateZ(-1.0));
  });

  // #21: Tactical Floorplan Holo-Table in Command Center
  const holoTable = new THREE.Group();
  holoTable.add(beveledBox(2.2, 0.86, 1.35, darkMetal, 0, 0.43, 0, 0.04, 0.012));
  holoTable.add(box(1.9, 0.04, 1.08, stdMat(0x0ea5e9, 0.15, 0.1, 0x38bdf8, 0.95), 0, 0.88, 0, false));
  holoTable.add(box(0.35, 0.35, 0.35, stdMat(0x38bdf8, 0.1, 0, 0x38bdf8, 1.2, true, 0.45), -0.35, 1.08, 0, false));
  holoTable.add(box(0.28, 0.48, 0.28, stdMat(0xf43f5e, 0.1, 0, 0xf43f5e, 1.2, true, 0.45), 0.45, 1.14, 0.1, false));
  holoTable.position.set(0, 0, -0.35);
  grp.add(holoTable);

  // #22: Overhead Cable Trays + Red Emergency Wall Intercom Phone
  grp.add(box(9.6, 0.08, 0.36, steel, 0, 3.35, -3.5, false));
  grp.add(beveledBox(0.24, 0.38, 0.12, ZZPBR.makeCarPaintMaterial(0xdc2626, 0.3, 0.2), 5.16, 1.55, -2.9, 0.02, 0.006));

  return grp;
}

/**
 * Scene 10: Detailed Z-LAB Bio-Outpost Equipment, Pods & Console
 */
export function buildBioLabInterior(): { group: THREE.Group; terminalGroup: THREE.Group } {
  const grp = new THREE.Group();
  const steel = ZZPBR.createLabMaterial('metal_brushed', { color: 0x475569 });
  const darkMetal = ZZPBR.createLabMaterial('metal_brushed', { color: 0x1e293b });

  const term = new THREE.Group();
  term.add(beveledBox(1.32, 0.98, 0.86, darkMetal, 0, 0.49, 0, 0.03, 0.012));
  term.add(beveledBox(1.36, 0.08, 0.92, steel, 0, 0.99, 0, 0.025, 0.01));
  term.add(beveledBox(0.56, 0.03, 0.2, steel, 0, 1.04, 0.22, 0.01, 0.004));
  const mainScreen = makeDisplayPanel(0.98, 0.58, makeLabMonitorTexture('GIẢI MÃ HỒ SƠ Z-ZERO', '#ef4444'), 0x0f172a, 0.04, 0.68);
  mainScreen.position.set(0, 1.38, -0.18);
  term.add(mainScreen);
  term.add(cyl(0.06, 0.06, 0.1, stdMat(0xef4444, 0.2, 0.2, 0xef4444, 1.7), 0.52, 1.08, -0.25, 14));
  term.position.set(-1.2, 0, -4.2);
  grp.add(term);

  // Bio-Containment Pods Structural Ribs, Torus Flange Rings & Curved Umbilical Conduits
  [
    [-5.2, -5.0],
    [-5.2, -1.5],
  ].forEach(([px, pz]) => {
    const rig = new THREE.Group();
    for (let r = 0; r < 4; r++) {
      const a = (r / 4) * Math.PI * 2 + Math.PI / 4;
      rig.add(cyl(0.04, 0.04, 2.8, steel, Math.cos(a) * 0.72, 1.45, Math.sin(a) * 0.72, 10));
    }
    [0.24, 1.45, 2.82].forEach((ry) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.045, 10, 28), steel);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      rig.add(ring);
    });
    const pipeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 2.95, 0),
      new THREE.Vector3(-0.3, 3.55, 0),
      new THREE.Vector3(-1.2, 3.95, 0),
    ]);
    rig.add(new THREE.Mesh(new THREE.TubeGeometry(pipeCurve, 12, 0.11, 10, false), darkMetal));
    const podUi = makeDisplayPanel(0.46, 0.3, makeLabMonitorTexture('BUỒNG MẪU Z-00', '#38bdf8'), 0x0f172a, 0.03, 0.52);
    podUi.rotation.y = Math.PI / 2;
    podUi.position.set(0.76, 1.45, 0);
    rig.add(podUi);
    rig.position.set(px, 0, pz);
    grp.add(rig);
  });

  // Stainless Steel Wet-Lab Workbench with Lathe Erlenmeyer Flasks & Microscope
  const bench = new THREE.Group();
  bench.add(beveledBox(1.05, 0.88, 3.6, steel, 0, 0.44, 0, 0.025, 0.01));
  bench.add(beveledBox(1.12, 0.06, 3.66, stdMat(0x0f172a, 0.3, 0.25), 0, 0.91, 0, 0.02, 0.008));
  bench.add(beveledBox(0.22, 0.04, 0.28, whiteTrim(0xe2e8f0), 0.1, 0.96, -1.0, 0.015, 0.005));
  bench.add(cyl(0.03, 0.03, 0.28, darkMetal, 0.04, 1.1, -1.0, 12));

  const flaskProfile: Array<[number, number]> = [
    [0, 0],
    [0.068, 0],
    [0.072, 0.04],
    [0.024, 0.16],
    [0.024, 0.23],
    [0.03, 0.24],
  ];
  [0x38bdf8, 0x22c55e, 0xf59e0b, 0xa855f7].forEach((col, i) => {
    bench.add(
      lathe(
        flaskProfile,
        stdMat(col, 0.12, 0.08, col, 0.35, true, 0.82),
        0.12,
        0.94,
        -0.2 + i * 0.24,
        16,
        false
      )
    );
  });
  bench.add(beveledBox(0.42, 0.24, 0.38, whiteTrim(0xe2e8f0), 0.08, 1.06, 1.05, 0.02, 0.008));
  bench.position.set(-7.1, 0, 3.2);
  grp.add(bench);

  const stool = new THREE.Group();
  stool.add(cyl(0.2, 0.2, 0.06, ZZPBR.makeLeatherPhysicalMaterial(0x1e293b), 0, 0.56, 0, 18));
  stool.add(cyl(0.03, 0.03, 0.52, steel, 0, 0.28, 0, 12));
  stool.add(beveledBox(0.42, 0.04, 0.42, steel, 0, 0.02, 0, 0.04, 0.008));
  stool.position.set(-6.1, 0, 3.1);
  grp.add(stool);

  // Ribbed Yellow Biohazard Drums (LatheGeometry)
  const drumProfile: Array<[number, number]> = [
    [0, 0],
    [0.3, 0],
    [0.3, 0.26],
    [0.32, 0.28],
    [0.3, 0.3],
    [0.3, 0.58],
    [0.32, 0.6],
    [0.3, 0.62],
    [0.3, 0.88],
    [0, 0.88],
  ];
  [-7.2, -6.4].forEach((dz, i) => {
    grp.add(lathe(drumProfile, ZZPBR.makeCarPaintMaterial(0xeab308, 0.38, 0.25), -6.95 + i * 0.65, 0, dz, 20));
  });

  const exam = new THREE.Group();
  exam.add(beveledBox(1.9, 0.08, 0.85, steel, 0, 0.82, 0, 0.03, 0.01));
  exam.add(beveledBox(1.8, 0.12, 0.78, ZZPBR.makeLeatherPhysicalMaterial(0x334155), 0, 0.91, 0, 0.04, 0.015));
  exam.add(cyl(0.045, 0.045, 0.82, steel, -0.82, 0.41, -0.34, 10));
  exam.add(cyl(0.045, 0.045, 0.82, steel, 0.82, 0.41, -0.34, 10));
  exam.add(cyl(0.045, 0.045, 0.82, steel, -0.82, 0.41, 0.34, 10));
  exam.add(cyl(0.045, 0.045, 0.82, steel, 0.82, 0.41, 0.34, 10));
  exam.position.set(5.8, 0, -5.8);
  grp.add(exam);

  const zlabSign = makeDisplayPanel(
    2.6,
    0.62,
    makeArchitecturalSignTexture('Z-LAB • KHU SINH HỌC', 'MỨC AN TOÀN SINH HỌC CẤP 4', '#042f2e', '#bae6fd', '#38bdf8'),
    0x0f172a,
    0.04,
    0.35
  );
  zlabSign.position.set(0, 3.25, -8.3);
  grp.add(zlabSign);

  [-3.8, 0, 5.2].forEach((lx) => {
    [-4.5, 1.5].forEach((lz) => {
      grp.add(makeCeilingLightStrip(1.6).translateX(lx).translateY(3.96).translateZ(lz));
    });
  });

  // #23: Benchtop Centrifuge & Micro-Pipette Carousel on Lab Bench
  const centrifuge = new THREE.Group();
  centrifuge.add(beveledBox(0.4, 0.26, 0.42, whiteTrim(0xf8fafc), 0, 0.13, 0, 0.04, 0.01));
  centrifuge.add(box(0.28, 0.04, 0.12, stdMat(0x38bdf8, 0.2, 0.1, 0x38bdf8, 1.1), 0, 0.26, 0.08, false));
  centrifuge.position.set(-7.05, 0.94, 4.15);
  grp.add(centrifuge);

  // #24: Biosafety Laminar Flow Hood Cabinet
  const hood = new THREE.Group();
  hood.add(beveledBox(1.8, 2.05, 0.92, whiteTrim(0xe2e8f0), 0, 1.025, 0, 0.025, 0.01));
  hood.add(box(1.62, 0.72, 0.04, ZZPBR.createLabMaterial('glass', { color: 0xbae6fd, opacity: 0.38 }), 0, 1.25, 0.45, false));
  hood.add(box(1.5, 0.04, 0.5, stdMat(0xe0f2fe, 0.2, 0, 0x7dd3fc, 0.95), 0, 1.72, 0.1, false));
  hood.position.set(5.8, 0, 1.6);
  hood.rotation.y = -Math.PI / 2;
  grp.add(hood);

  // #25: Frosty Liquid Nitrogen (LN2) Cryo Dewar Tank
  const ln2 = new THREE.Group();
  ln2.add(cyl(0.36, 0.36, 1.38, ZZPBR.createLabMaterial('metal_brushed', { color: 0xcbd5e1 }), 0, 0.69, 0, 20));
  ln2.add(new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 8, 18), steel).rotateX(Math.PI / 2).translateY(1.48));
  ln2.add(cyl(0.08, 0.1, 0.2, stdMat(0x38bdf8, 0.3, 0.2, 0x38bdf8, 0.6), 0, 1.48, 0, 12));
  ln2.position.set(-6.9, 0, -4.4);
  grp.add(ln2);

  return { group: grp, terminalGroup: term };
}

/**
 * Scene 11: Industrial Gas / Thermal Incineration Airlock Chamber
 * Features pressurized gas bottle racks, pipe manifolds, overhead burner nozzles,
 * perforated floor exhaust grates, pressure dials, and hazard markings.
 */
export function buildAirlockDetails(): THREE.Group {
  const grp = new THREE.Group();
  const steel = ZZPBR.createLabMaterial('metal_brushed', { color: 0x475569 });
  const darkMetal = ZZPBR.createLabMaterial('metal_brushed', { color: 0x1e293b });
  const redEm = stdMat(0xef4444, 0.25, 0.2, 0xf97316, 1.75);
  const gasOlive = ZZPBR.makeCarPaintMaterial(0x14532d, 0.35, 0.35);
  const gasRed = ZZPBR.makeCarPaintMaterial(0xb91c1c, 0.3, 0.4);
  const brass = ZZPBR.createLabMaterial('metal_brushed', { color: 0xd97706 });

  const consoleBox = new THREE.Group();
  consoleBox.add(beveledBox(0.55, 1.35, 0.9, steel, 0, 0.675, 0, 0.03, 0.01));
  const scr = makeDisplayPanel(0.68, 0.42, makeLabMonitorTexture('KHOANG ĐỐT KHÍ ÁP SUẤT', '#f97316'), 0x0f172a, 0.03, 0.6);
  scr.rotation.y = Math.PI / 2;
  scr.position.set(0.28, 1.15, 0);
  consoleBox.add(scr);
  consoleBox.position.set(-4.0, 0, 2.2);
  grp.add(consoleBox);

  // #26: Pressurized Industrial Gas Cylinder Banks along chamber walls
  [
    [-4.02, -3.9, gasRed],
    [-4.02, -3.25, gasRed],
    [-4.02, -2.6, gasOlive],
    [-4.02, -1.95, gasOlive],
    [4.02, -3.9, gasRed],
    [4.02, -3.25, gasOlive],
    [4.02, -2.6, gasRed],
    [4.02, -1.95, gasOlive],
  ].forEach(([gx, gz, gMat]) => {
    const bottle = new THREE.Group();
    bottle.add(cyl(0.2, 0.2, 1.48, gMat as THREE.Material, 0, 0.74, 0, 14));
    bottle.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), gMat as THREE.Material).translateY(1.48));
    bottle.add(cyl(0.04, 0.05, 0.16, brass, 0, 1.72, 0, 10));
    bottle.position.set(gx as number, 0, gz as number);
    grp.add(bottle);
  });
  // Steel safety retention bars & manifolds connecting gas tanks
  grp.add(box(0.58, 0.08, 2.8, darkMetal, -3.95, 1.02, -2.92));
  grp.add(box(0.58, 0.08, 2.8, darkMetal, 3.95, 1.02, -2.92));
  grp.add(cyl(0.05, 0.05, 14, brass, -4.15, 2.1, -1.0, 12).rotateX(Math.PI / 2));
  grp.add(cyl(0.05, 0.05, 14, brass, 4.15, 2.1, -1.0, 12).rotateX(Math.PI / 2));

  // Analog pressure gauges & shutoff valve handwheels
  [-4.1, 4.1].forEach((vx) => {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.024, 8, 16), gasRed);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(vx, 1.45, -1.25);
    grp.add(wheel);
    grp.add(cyl(0.12, 0.12, 0.05, steel, vx, 2.1, -1.25, 14).rotateZ(Math.PI / 2));
  });

  // #27: Perforated Steel Floor Exhaust Grates + Yellow/Black Thermal Hazard Strip
  [-3.8, -1.2, 1.6].forEach((gz) => {
    grp.add(beveledBox(5.2, 0.03, 0.92, darkMetal, 0, 0.015, gz, 0.02, 0.005));
    for (let s = -2.2; s <= 2.2; s += 0.35) {
      grp.add(box(0.14, 0.038, 0.84, steel, s, 0.02, gz, false));
    }
  });
  grp.add(box(8.4, 0.02, 0.28, stdMat(0xeab308, 0.6), 0, 0.012, -0.35, false));
  grp.add(box(8.4, 0.02, 0.28, stdMat(0xeab308, 0.6), 0, 0.012, 0.35, false));

  grp.add(cyl(0.035, 0.035, 14, steel, -4.2, 1.05, 0, 12).rotateX(Math.PI / 2));
  grp.add(cyl(0.035, 0.035, 14, steel, 4.2, 1.05, 0, 12).rotateX(Math.PI / 2));

  // Overhead Gas Burner Nozzles + Ceiling Industrial Lights + Piping
  grp.add(cyl(0.06, 0.06, 7.6, darkMetal, 0, 3.62, -4.5, 12).rotateZ(Math.PI / 2));
  grp.add(cyl(0.06, 0.06, 7.6, darkMetal, 0, 3.62, -2.0, 12).rotateZ(Math.PI / 2));
  [-4.5, -2.0, 2.2].forEach((nz) => {
    [-2.5, 0, 2.5].forEach((nx) => {
      grp.add(cyl(0.16, 0.24, 0.2, steel, nx, 3.7, nz, 14));
      grp.add(cyl(0.11, 0.14, 0.14, redEm, nx, 3.55, nz, 14));
    });
  });
  [-2.6, 2.6].forEach((lz) => {
    grp.add(makeCeilingLightStrip(2.2).translateY(3.78).translateZ(lz));
  });

  return grp;
}

export function buildMetroDetails(): THREE.Group {
  const grp = new THREE.Group();
  const conc = ZZPBR.createLabMaterial('concrete', { color: 0x262d38 });
  const steel = ZZPBR.createLabMaterial('metal_brushed', { color: 0x475569 });

  grp.add(beveledBox(2.1, 0.36, 26, conc, -3.25, 0.18, -4, 0.02, 0.01));
  grp.add(box(0.16, 0.02, 26, stdMat(0xfbbf24, 0.65), -2.28, 0.365, -4, false));

  const bench = new THREE.Group();
  bench.add(beveledBox(0.52, 0.06, 2.2, steel, 0, 0.48, 0, 0.03, 0.01));
  bench.add(beveledBox(0.06, 0.42, 2.2, steel, -0.22, 0.72, 0, 0.03, 0.01));
  bench.add(beveledBox(0.45, 0.45, 0.08, steel, 0, 0.225, -0.85, 0.02, 0.008));
  bench.add(beveledBox(0.45, 0.45, 0.08, steel, 0, 0.225, 0.85, 0.02, 0.008));
  bench.position.set(-3.3, 0.36, 1.2);
  grp.add(bench);

  const sos = new THREE.Group();
  sos.add(beveledBox(0.32, 1.65, 0.32, ZZPBR.makeCarPaintMaterial(0xea580c, 0.32, 0.25), 0, 0.825, 0, 0.03, 0.01));
  sos.add(box(0.24, 0.32, 0.04, stdMat(0x0f172a, 0.3, 0.2, 0x38bdf8, 0.7), 0.17, 1.25, 0));
  sos.position.set(-3.2, 0.36, -3.6);
  grp.add(sos);

  // #28: Metro Platform Automated Ticket Gates
  [-3.8, -2.95].forEach((gx, idx) => {
    const gate = new THREE.Group();
    gate.add(beveledBox(0.22, 0.96, 1.28, steel, 0, 0.48, 0, 0.03, 0.01));
    gate.add(box(0.14, 0.04, 0.2, stdMat(0x10b981, 0.2, 0, 0x10b981, 1.5), 0, 0.98, 0.48, false));
    if (idx === 0) {
      gate.add(box(0.68, 0.52, 0.04, stdMat(0xef4444, 0.2, 0, 0xef4444, 0.8, true, 0.65), 0.44, 0.62, 0, false));
    }
    gate.position.set(gx, 0.36, 5.2);
    grp.add(gate);
  });

  const metroBoard = makeDisplayPanel(
    2.65,
    0.62,
    makeArchitecturalSignTexture('TUYẾN METRO 4 • TRẠM PHÍA NAM', 'ĐI BỘ DỌC ĐƯỜNG RAY 4.2 KM →', '#042f2e', '#34d399', '#10b981'),
    0x0f172a,
    0.06,
    0.55
  );
  metroBoard.position.set(-2.45, 2.45, -1.8);
  metroBoard.rotation.y = 0.45;
  grp.add(metroBoard);

  for (let z = 6; z >= -20; z -= 4) {
    grp.add(box(0.18, 0.12, 0.45, stdMat(0xfef08a, 0.2, 0, 0xfbbf24, 1.25), 4.15, 2.2, z, false));
  }

  return grp;
}
