export function fmtTime(sec: number): string {
  const s = Math.max(0, Math.min(900, Math.floor(sec)));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
}

export function normAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function damp(cur: number, target: number, lambda: number, dt: number): number {
  return cur + (target - cur) * (1 - Math.exp(-lambda * dt));
}

export function findSceneAtTime<T extends { start: number; end: number }>(
  scenes: T[],
  t: number
): T | undefined {
  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    if (t >= sc.start && (t < sc.end || (i === scenes.length - 1 && t <= sc.end))) {
      return sc;
    }
  }
  return scenes[0];
}

/**
 * Maps Film Part (1, 2, or 3) to the ordered list of 3D environment set IDs needed for that part.
 * Enables instant startup & lazy on-demand part loading without upfront build lag.
 */
export function getSetsForPart(part: 1 | 2 | 3): string[] {
  if (part === 1) return ['s1', 's2', 's3', 's4', 's5', 's6'];
  if (part === 2) return ['s6', 's8', 's9', 's10', 's11', 's12'];
  return ['s13', 's14', 's15', 's16', 's17', 's18'];
}

/**
 * Computes longitudinal speed multiplier [0..1] for traffic vehicles approaching a crosswalk stop line.
 * When `isRedLight` is true and the vehicle is before or near the stop line (`dir * (stopPos - pos) >= -0.6`),
 * smoothly decelerates to 0 ahead of the crosswalk.
 */
export function computeTrafficStopFactor(
  pos: number,
  stopPos: number,
  dir: 1 | -1,
  isRedLight: boolean,
  brakeZone = 6.5
): number {
  if (!isRedLight) return 1;
  const distToLine = (stopPos - pos) * dir;
  if (distToLine < -0.6) return 1; // Already past the stop line, clear the intersection
  if (distToLine <= 0.35) return 0; // Stopped cleanly at the line
  if (distToLine >= brakeZone) return 1;
  return Math.max(0, Math.min(1, (distToLine - 0.35) / (brakeZone - 0.35)));
}

/**
 * Parametric single-manifold human head surface generator.
 * Eliminates the disconnected chin sphere lump and provides smooth cranium,
 * temples, cheekbones, eye sockets, brow ridge, tapered jawline, and chin.
 *
 * v in [0, 1]: 0 = under-chin / neck junction, 0.16 = chin tip, 0.35 = cheeks/mouth,
 *              0.54 = eye line, 0.72 = forehead, 1.0 = crown pole.
 * u in [0, 2*PI]: 0 = +Z (front face), PI/2 = +X (left), PI = -Z (back).
 */
export function headProfilePoint(
  u: number,
  v: number,
  headR: number,
  options: { female?: boolean; broad?: boolean; isZombie?: boolean } = {}
): { x: number; y: number; z: number } {
  const sinU = Math.sin(u);
  const cosU = Math.cos(u);
  const frontness = Math.max(0, cosU); // 1 straight ahead, 0 side/back
  const backness = Math.max(0, -cosU);

  // Height from neck base (0.04*headR) to crown (2.10*headR)
  const y = headR * (0.04 + 2.06 * (1 - Math.cos(v * Math.PI)) * 0.5);

  const theta = v * Math.PI;
  const sinT = Math.sin(theta);

  // Width (X) and Depth (Z) taper naturally at chin (v ~ 0.15..0.32)
  let rx = headR * 0.83 * Math.pow(sinT, 0.78);
  let rz = headR * 0.93 * Math.pow(sinT, 0.82);

  // Jawline & Chin taper
  if (v < 0.45) {
    const jawT = Math.max(0, 1 - v / 0.45);
    const chinFactor = options.female ? 0.42 : options.broad ? 0.28 : 0.34;
    rx *= 1 - jawT * chinFactor * (0.48 + 0.44 * frontness);
    rz *= 1 - jawT * 0.22 * (1 - frontness * 0.40);
  }

  // Cranial fullness at back/upper head (occiput)
  if (v > 0.45 && v < 0.88) {
    const craniumT = Math.sin(((v - 0.45) / 0.43) * Math.PI);
    rx += headR * 0.05 * craniumT;
    rz += headR * 0.07 * craniumT * backness;
  }

  // Subtle cheekbone warmth for clay-sculpted appeal
  const cheekMask = Math.exp(-Math.pow((v - 0.41) / 0.085, 2)) * Math.exp(-Math.pow((Math.abs(u) - 0.52) / 0.40, 2));
  const cheekPush = (options.isZombie ? 0.055 : 0.036) * headR * cheekMask;

  // Hollowed cheeks for zombies
  const hollowMask = Math.exp(-Math.pow((v - 0.28) / 0.08, 2)) * Math.exp(-Math.pow((Math.abs(u) - 0.62) / 0.32, 2));
  const hollowPull = options.isZombie ? -0.055 * headR * hollowMask : 0;

  // Eye socket recess (v ~ 0.52, u ~ +-0.34) so clay eyes sit nested rather than popping outward
  const eyeSocketMask =
    Math.exp(-Math.pow((v - 0.525) / 0.068, 2)) *
    (Math.exp(-Math.pow((u - 0.34) / 0.21, 2)) + Math.exp(-Math.pow((u + 0.34) / 0.21, 2)));
  const socketDepth = -0.058 * headR * eyeSocketMask;

  // Subtle brow ridge (v ~ 0.61, front)
  const browMask = Math.exp(-Math.pow((v - 0.615) / 0.045, 2)) * Math.pow(frontness, 2.5);
  const browPush = 0.036 * headR * browMask;

  // Gentle chin curve
  const chinTipMask = Math.exp(-Math.pow((v - 0.16) / 0.07, 2)) * Math.pow(frontness, 4.0);
  const chinPush = 0.04 * headR * chinTipMask;

  const zOffset = headR * (0.04 * (1 - v) - 0.03 * backness);

  const radialPush = cheekPush + hollowPull + socketDepth + browPush + chinPush;
  const x = sinU * (rx + radialPush * 0.5);
  const z = cosU * (rz + radialPush) + zOffset;

  return { x, y, z };
}
