import * as THREE from 'three';
import { damp, normAngle } from './timelineUtils';
import type { CharacterRig } from './types';

function dampJoint(
  joint: THREE.Object3D | undefined,
  rx: number,
  ry: number,
  rz: number,
  lambda: number,
  dt: number
) {
  if (!joint) return;
  joint.rotation.x = damp(joint.rotation.x, rx, lambda, dt);
  joint.rotation.y = damp(joint.rotation.y, ry, lambda, dt);
  joint.rotation.z = damp(joint.rotation.z, rz, lambda, dt);
}

export function setPose(
  char: CharacterRig,
  poseName: string,
  expression?: string,
  lookTarget?: THREE.Vector3 | null
) {
  const a = char.anim;
  if (a.state !== poseName) {
    a.prevState = a.state;
    a.state = poseName;
  }
  if (expression) a.expression = expression;
  a.lookTarget = lookTarget || null;
}

export function moveTowards(
  char: CharacterRig,
  targetX: number,
  targetZ: number,
  mode: string,
  dt: number,
  soundCallback?: (heavy: boolean) => void
): boolean {
  const root = char.root;
  const a = char.anim;
  const dx = targetX - root.position.x;
  const dz = targetZ - root.position.z;
  const dist = Math.hypot(dx, dz);

  const maxSpeed =
    mode === 'RUN' ? 4.35 : mode === 'ZOMBIE_RUN' ? 3.95 : mode === 'ZOMBIE_WALK' ? 1.45 : 1.95;

  if (dist < 0.08) {
    a.moveSpeed = damp(a.moveSpeed, 0, 12, dt);
    if (a.moveSpeed < 0.12) {
      a.moveSpeed = 0;
      if (
        a.state === 'WALK' ||
        a.state === 'RUN' ||
        a.state === 'TURN' ||
        a.state === 'ZOMBIE_RUN' ||
        a.state === 'ZOMBIE_WALK'
      ) {
        a.state = char.isZombie ? 'ZOMBIE_IDLE' : 'IDLE';
      }
    }
    return true;
  }

  const desiredYaw = Math.atan2(dx, dz);
  const diff = normAngle(desiredYaw - root.rotation.y);
  a.headLeadYaw = THREE.MathUtils.clamp(diff, -0.55, 0.55);

  const turnRate = mode === 'RUN' ? 8.5 : 6.0;
  root.rotation.y = normAngle(root.rotation.y + THREE.MathUtils.clamp(diff, -turnRate * dt, turnRate * dt));

  if (Math.abs(diff) > 0.66) {
    a.moveSpeed = damp(a.moveSpeed, 0.15, 10, dt);
    a.state = 'TURN';
  } else {
    const slowDown = dist < 0.65 ? Math.max(0.35, dist / 0.65) : 1.0;
    const desiredSpeed = maxSpeed * slowDown;
    a.moveSpeed = damp(a.moveSpeed, desiredSpeed, 7.5, dt);
    a.state = mode;
  }

  const stepDist = Math.min(dist, a.moveSpeed * dt);
  root.position.x += Math.sin(root.rotation.y) * stepDist;
  root.position.z += Math.cos(root.rotation.y) * stepDist;

  const strideLen = mode === 'RUN' || mode === 'ZOMBIE_RUN' ? 1.35 : 0.85;
  a.cyclePhase += (stepDist / strideLen) * Math.PI * 2;

  if (soundCallback && a.moveSpeed > 0.45) {
    const half = Math.floor(a.cyclePhase / Math.PI);
    if (half !== a.lastStepHalf) {
      a.lastStepHalf = half;
      soundCallback(mode === 'RUN' || char.id === 'hung');
    }
  }
  return false;
}

export function faceDirection(char: CharacterRig, targetX: number, targetZ: number, dt: number) {
  const dx = targetX - char.root.position.x;
  const dz = targetZ - char.root.position.z;
  if (Math.hypot(dx, dz) < 0.01) return;
  const desiredYaw = Math.atan2(dx, dz);
  const diff = normAngle(desiredYaw - char.root.rotation.y);
  char.anim.headLeadYaw = THREE.MathUtils.clamp(diff, -0.5, 0.5);
  char.root.rotation.y = normAngle(
    char.root.rotation.y + THREE.MathUtils.clamp(diff, -5.5 * dt, 5.5 * dt)
  );
}

function computeHeadTrack(char: CharacterRig) {
  const a = char.anim;
  let headRx = 0;
  let headRy = a.headLeadYaw || 0;
  if (a.lookTarget && a.state !== 'FALL' && a.state !== 'ZOMBIE_FROZEN') {
    const dx = a.lookTarget.x - char.root.position.x;
    const dz = a.lookTarget.z - char.root.position.z;
    const dy = (a.lookTarget.y || 1.4) - (char.root.position.y + 1.55);
    const dist2d = Math.hypot(dx, dz);
    if (dist2d > 0.2) {
      const targetYaw = Math.atan2(dx, dz);
      const relYaw = normAngle(targetYaw - char.root.rotation.y);
      headRy = THREE.MathUtils.clamp(relYaw, -0.75, 0.75);
      headRx = THREE.MathUtils.clamp(-Math.atan2(dy, dist2d), -0.4, 0.4);
    }
  }
  return { headRx, headRy };
}

function updateFaceExpressions(char: CharacterRig, dt: number) {
  const a = char.anim;
  // Natural blinking
  a.blinkTimer -= dt;
  if (a.blinkTimer <= 0) {
    a.blinkProgress += dt * 7.5;
    if (a.blinkProgress >= Math.PI) {
      a.blinkProgress = 0;
      a.blinkTimer = 2.2 + Math.random() * 3.2;
    }
  }
  const blinkAmt = a.blinkProgress > 0 ? Math.sin(a.blinkProgress) : 0;

  let lidRest = -0.62;
  let browRz = 0;
  let browY = 0;
  let mouthScaleY = 1.0;

  if (a.expression === 'angry' || a.expression === 'determined') {
    lidRest = -0.52;
    browRz = 0.09;
    browY = -0.0015;
  } else if (a.expression === 'fear') {
    lidRest = -0.84;
    browRz = -0.09;
    browY = 0.003;
    mouthScaleY = 1.45;
  } else if (a.expression === 'sad') {
    lidRest = -0.50;
    browRz = -0.09;
  } else if (char.isZombie) {
    lidRest = -0.78;
    mouthScaleY = 1.55;
  }

  const lidAngle = THREE.MathUtils.lerp(lidRest, 0.05, blinkAmt);
  if (char.eyeL) char.eyeL.lid.rotation.x = damp(char.eyeL.lid.rotation.x, lidAngle, 18, dt);
  if (char.eyeR) char.eyeR.lid.rotation.x = damp(char.eyeR.lid.rotation.x, lidAngle, 18, dt);
  if (char.browL) {
    char.browL.rotation.z = damp(char.browL.rotation.z, -browRz, 10, dt);
    const baseY = typeof char.browL.userData.baseY === 'number' ? char.browL.userData.baseY : 0;
    char.browL.position.y = damp(char.browL.position.y, baseY + browY, 10, dt);
  }
  if (char.browR) {
    char.browR.rotation.z = damp(char.browR.rotation.z, browRz, 10, dt);
    const baseY = typeof char.browR.userData.baseY === 'number' ? char.browR.userData.baseY : 0;
    char.browR.position.y = damp(char.browR.position.y, baseY + browY, 10, dt);
  }
  if (char.mouth) {
    char.mouth.scale.y = damp(char.mouth.scale.y, mouthScaleY, 10, dt);
  }
}

export function updateCharacter(char: CharacterRig, dt: number, time: number) {
  if (!char.root.visible) return;
  const a = char.anim;
  const st = a.state;
  const lambda = 18;
  const seed = (char.id.charCodeAt(0) || 1) * 1.37;

  let hipY = char.hipY;
  let hipRx = 0,
    hipRy = 0,
    hipRz = 0;
  let spineRx = 0,
    spineRy = 0,
    spineRz = 0;
  let chestRx = 0,
    chestRy = 0,
    chestRz = 0;
  let headRx = 0,
    headRy = a.headLeadYaw || 0,
    headRz = 0;
  let lThighX = 0,
    lShinX = 0,
    lFootX = 0;
  let rThighX = 0,
    rShinX = 0,
    rFootX = 0;
  let lArmX = 0,
    lArmZ = 0.08,
    lForeX = -0.15;
  let rArmX = 0,
    rArmZ = -0.08,
    rForeX = -0.15;

  a.headLeadYaw = damp(a.headLeadYaw || 0, 0, 6, dt);

  if (st === 'ZOMBIE_FROZEN') {
    chestRx = 0.14;
    headRx = -0.12;
    lArmX = -0.45;
    rArmX = -0.45;
    lForeX = -0.4;
    rForeX = -0.4;
  } else if (st === 'WALK' || st === 'RUN' || st === 'ZOMBIE_WALK' || st === 'ZOMBIE_RUN') {
    const isRun = st === 'RUN' || st === 'ZOMBIE_RUN';
    const p = a.cyclePhase;
    const s = Math.sin(p);
    const c = Math.cos(p);
    const legAmp = isRun ? 0.94 : 0.58;
    const armAmp = isRun ? 1.05 : 0.52;
    const limpOffset = a.limp ? Math.max(0, s) * 0.09 : 0;

    // Organic vertical bounce & hip drop
    const bob = (isRun ? 0.075 : 0.038) * Math.abs(s);
    hipY = char.hipY - (isRun ? 0.055 : 0.018) + bob - limpOffset;
    hipRy = s * (isRun ? 0.16 : 0.09); // Pelvic yaw into swing leg
    hipRz = c * (isRun ? 0.065 : 0.035) + (a.limp ? 0.08 : 0); // Pelvic roll

    // Kinetic torso forward lean & torque counter-rotation
    const lean = isRun ? 0.24 : char.isZombie ? 0.19 : 0.05;
    spineRx = lean * 0.65;
    chestRx = lean * 0.35;
    chestRy = -hipRy * 0.92; // Torque counter-rotation for athletic balance

    // Thighs & Knees (double flexion for natural ground clearance)
    lThighX = -s * legAmp;
    lShinX = Math.max(0, c * (isRun ? 1.25 : 0.74)) + (isRun ? 0.18 : 0.06);
    // Foot strike and push-off: dorsiflex on heel strike, plantarflex on push-off
    lFootX = s > 0.25 ? 0.34 : s < -0.25 ? -0.26 : s * 0.15;

    rThighX = s * legAmp;
    rShinX = Math.max(0, -c * (isRun ? 1.25 : 0.74)) + (isRun ? 0.18 : 0.06);
    rFootX = -s > 0.25 ? 0.34 : -s < -0.25 ? -0.26 : -s * 0.15;

    if (char.isZombie) {
      lArmX = -1.18 + s * 0.22;
      rArmX = -1.18 - s * 0.22;
      lForeX = -0.38;
      rForeX = -0.38;
      headRz = Math.sin(time * 3.8) * 0.16;
    } else {
      // Natural arm swing with elbow flexing during forward swing
      lArmX = s * armAmp;
      rArmX = -s * armAmp;
      lForeX = isRun ? -1.35 : -0.22 - Math.max(0, -s) * 0.45;
      rForeX = isRun ? -1.35 : -0.22 - Math.max(0, s) * 0.45;
    }
  } else if (st === 'TURN') {
    const p = time * 8;
    hipY = char.hipY - 0.01 + Math.abs(Math.sin(p)) * 0.015;
    lThighX = Math.sin(p) * 0.14;
    rThighX = -Math.sin(p) * 0.14;
    lShinX = 0.15;
    rShinX = 0.15;
  } else if (st === 'SIT_DESK') {
    hipY = char.hipY * 0.62;
    lThighX = -1.45;
    lShinX = 1.45;
    rThighX = -1.45;
    rShinX = 1.45;
    spineRx = 0.10;
    lArmX = -0.72;
    lForeX = -0.68 + Math.sin(time * 10) * 0.06;
    rArmX = -0.72;
    rForeX = -0.68 + Math.cos(time * 10) * 0.06;
  } else if (st === 'BANDAGE_ARM') {
    // Linh standing close, leaning slightly forward, hands actively wrapping Hung's injured forearm at chest level (~1.15m)
    hipY = char.hipY - 0.02;
    spineRx = 0.12 + Math.sin(time * 3.0 + seed) * 0.015;
    chestRx = 0.08;
    headRx = 0.24; // gentle caring gaze down at the forearm
    lThighX = -0.16;
    lShinX = 0.14;
    rThighX = 0.14;
    rShinX = 0.08;
    // Both arms raised up to chest level directly wrapping the gauze around Hung's right forearm
    rArmX = -0.92;
    rArmZ = -0.22;
    rForeX = -0.78 + Math.sin(time * 5.5) * 0.06; // delicate wrapping / winding motion
    lArmX = -0.88;
    lArmZ = 0.18;
    lForeX = -0.75 + Math.cos(time * 5.5) * 0.05; // steadying the wounded limb
  } else if (st === 'WOUNDED_ARM') {
    // Hung clutching bleeding right forearm across his chest, standing upright but wincing in pain
    hipY = char.hipY - 0.035;
    spineRx = 0.18 + Math.sin(time * 2.2 + seed) * 0.02; // heavy breathing through pain
    chestRx = 0.10;
    headRx = 0.18;
    headRz = -0.08;
    lThighX = -0.12;
    lShinX = 0.12;
    rThighX = 0.18;
    rShinX = 0.18;
    // Injured right arm cradled across chest
    rArmX = -0.72;
    rArmZ = -0.36;
    rForeX = -1.18;
    // Left arm wrapped around to support and grasp injured elbow/forearm
    lArmX = -0.76;
    lArmZ = 0.40;
    lForeX = -1.02;
  } else if (st === 'CROUCH' || st === 'KNEEL_COLLAPSE') {
    hipY = char.hipY * 0.56 + Math.sin(time * 3.5 + seed) * 0.01;
    spineRx = 0.30 + Math.sin(time * 2.5 + seed) * 0.03;
    lThighX = -1.22;
    lShinX = 1.82;
    lFootX = -0.58;
    rThighX = -0.85;
    rShinX = 1.42;
    rFootX = -0.55;
    headRx = st === 'KNEEL_COLLAPSE' ? 0.35 : -0.1;
    lArmX = -0.5;
    lForeX = -0.8;
    rArmX = -0.5;
    rForeX = -0.8;
  } else if (st === 'FALL') {
    hipY = 0.18;
    hipRx = -1.35;
    lThighX = 0.25;
    lShinX = 0.35;
    rThighX = -0.15;
    rShinX = 0.55;
    lArmX = -0.7;
    lArmZ = 0.5;
    rArmX = -0.5;
    rArmZ = -0.4;
    headRx = 0.45;
  } else if (st === 'KICK') {
    hipY = char.hipY - 0.04;
    spineRx = -0.18;
    rThighX = -1.35;
    rShinX = 0.15;
    lThighX = 0.12;
    lShinX = 0.1;
    lArmX = -0.4;
    rArmX = 0.35;
  } else if (st === 'SHOOT') {
    const rec = Math.sin(time * 3.5) * 0.025;
    spineRx = 0.05;
    rArmX = -1.48 + rec;
    rArmZ = -0.02;
    rForeX = -0.08;
    lArmX = -1.25 + rec;
    lArmZ = 0.28;
    lForeX = -0.55;
    lThighX = -0.18;
    rThighX = 0.22;
    rShinX = 0.15;
  } else if (st === 'CROWBAR_SWING') {
    const sw = Math.sin(time * 9);
    chestRy = sw * 0.55;
    rArmX = -1.4 + sw * 0.85;
    rForeX = -0.35;
    lArmX = -0.7;
  } else if (st === 'PUSH_DOOR') {
    const hv = Math.sin(time * 7.5) * 0.07;
    spineRx = 0.28 + hv * 0.5;
    lArmX = -1.35 + hv;
    lForeX = -0.25;
    rArmX = -1.35 - hv;
    rForeX = -0.25;
    lThighX = -0.35;
    rThighX = 0.35;
    rShinX = 0.2;
  } else if (st === 'PHONE_LOOK' || st === 'TABLET_USE') {
    chestRx = Math.sin(time * 2.1) * 0.02;
    headRx = 0.26 + Math.sin(time * 1.7) * 0.025;
    if (st === 'PHONE_LOOK') {
      rArmX = -0.85;
      rForeX = -0.95 + Math.sin(time * 4) * 0.03;
    } else {
      lArmX = -0.85;
      lForeX = -0.85;
      rArmX = -0.72;
      rForeX = -0.75 + Math.sin(time * 4) * 0.04;
    }
  } else {
    const breath = Math.sin(time * 2.2 + seed) * 0.024;
    hipY = char.hipY + breath * 0.25;
    hipRz = Math.sin(time * 1.0 + seed) * 0.015;
    chestRx = breath + (char.isZombie ? 0.16 : 0);
    chestRy = Math.sin(time * 0.8 + seed) * 0.035;
    headRx = Math.sin(time * 1.3 + seed) * 0.03 + (char.isZombie ? 0.12 : 0);
    if (char.isZombie) {
      lArmX = -0.85 + Math.sin(time * 2.6 + seed) * 0.14;
      rArmX = -0.85 - Math.sin(time * 2.6 + seed) * 0.14;
      lForeX = -0.45;
      rForeX = -0.45;
      headRz = Math.sin(time * 4.0 + seed) * 0.14;
    } else if (a.expression === 'fear') {
      lArmX = -0.35 + breath;
      lForeX = -0.95;
      rArmX = -0.35 - breath;
      rForeX = -0.95;
      chestRx = 0.08;
    } else {
      lArmX = Math.sin(time * 1.2 + seed) * 0.04;
      rArmX = -Math.sin(time * 1.2 + seed) * 0.04;
    }
  }

  // ---- Organic secondary motion layer (applies on top of every pose) ----
  const seedB = seed * 1.73;
  const breathWave = Math.sin(time * 1.75 + seedB);
  if (st !== 'FALL' && st !== 'ZOMBIE_FROZEN') {
    // Slow weight shifts through the spine + gentle ribcage breathing
    spineRz += Math.sin(time * 0.9 + seedB) * 0.022;
    chestRz += Math.sin(time * 1.2 + seedB * 0.6) * 0.016;
    chestRx += breathWave * 0.012;
    lArmZ += 0.025 + breathWave * 0.012;
    rArmZ -= 0.025 + breathWave * 0.012;
    // Arms lag a touch behind the torso (follow-through)
    lArmX += Math.sin(time * 1.65 + seedB + 0.5) * 0.018;
    rArmX += Math.sin(time * 1.65 + seedB + 0.9) * 0.018;
  }
  if (st === 'WALK' || st === 'RUN' || st === 'ZOMBIE_WALK' || st === 'ZOMBIE_RUN') {
    // Stride-locked head stabilisation and shoulder counter-sway
    const p2 = a.cyclePhase;
    headRx += Math.sin(p2 * 2) * 0.022;
    chestRz += Math.cos(p2) * 0.03;
  }

  const tracked = computeHeadTrack(char);
  if (a.lookTarget && st !== 'FALL' && st !== 'ZOMBIE_FROZEN') {
    headRy = tracked.headRy;
    headRx = tracked.headRx;
  } else if (st !== 'FALL' && st !== 'ZOMBIE_FROZEN') {
    // Natural eye/head micro-saccades when not locked on a target
    headRy += Math.sin(time * 0.67 + seedB) * 0.035 + Math.sin(time * 1.9 + seedB * 2.2) * 0.008;
    headRx += Math.sin(time * 0.53 + seedB * 0.4) * 0.015;
    headRz += Math.sin(time * 0.81 + seedB * 1.3) * 0.012;
  }

  if (char.hips) {
    char.hips.position.y = damp(char.hips.position.y, hipY, lambda, dt);
    dampJoint(char.hips, hipRx, hipRy, hipRz, lambda, dt);
  }
  dampJoint(char.spine, spineRx, spineRy, spineRz, lambda, dt);
  dampJoint(char.chest, chestRx, chestRy, chestRz, lambda, dt);
  dampJoint(char.head, headRx, headRy, headRz, lambda, dt);

  dampJoint(char.legL.thigh, lThighX, 0, 0, lambda, dt);
  dampJoint(char.legL.shin, lShinX, 0, 0, lambda, dt);
  dampJoint(char.legL.foot, lFootX, 0, 0, lambda, dt);

  dampJoint(char.legR.thigh, rThighX, 0, 0, lambda, dt);
  dampJoint(char.legR.shin, rShinX, 0, 0, lambda, dt);
  dampJoint(char.legR.foot, rFootX, 0, 0, lambda, dt);

  dampJoint(char.armL.upperArm, lArmX, 0, lArmZ, lambda, dt);
  dampJoint(char.armL.forearm, lForeX, 0, 0, lambda, dt);
  dampJoint(char.armR.upperArm, rArmX, 0, rArmZ, lambda, dt);
  dampJoint(char.armR.forearm, rForeX, 0, 0, lambda, dt);

  updateFaceExpressions(char, dt);

  if (char.isZ00 && char.props.sonicAura) {
    const r1 = char.props.sonicAura;
    const r2 = char.props.sonicAura2;
    const r3 = (char.props as any).sonicAura3 as THREE.Mesh | undefined;
    const cone = (char.props as any).sonicCone as THREE.Mesh | undefined;

    if (a.sonicActive) {
      // 1. Front acoustic ripple 1 (small, subtle, highly transparent)
      const p1 = (time * 2.2) % 1;
      r1.position.z = 0.15 + p1 * 2.4;
      r1.scale.setScalar(0.4 + p1 * 1.6);
      (r1.material as THREE.MeshBasicMaterial).opacity = Math.sin(p1 * Math.PI) * 0.14;
      r1.visible = true;

      // 2. Front acoustic ripple 2
      if (r2) {
        const p2 = (time * 2.2 + 0.33) % 1;
        r2.position.z = 0.15 + p2 * 2.4;
        r2.scale.setScalar(0.4 + p2 * 1.6);
        (r2.material as THREE.MeshBasicMaterial).opacity = Math.sin(p2 * Math.PI) * 0.12;
        r2.visible = true;
      }

      // 3. Front acoustic ripple 3
      if (r3) {
        const p3 = (time * 2.2 + 0.66) % 1;
        r3.position.z = 0.15 + p3 * 2.4;
        r3.scale.setScalar(0.4 + p3 * 1.6);
        (r3.material as THREE.MeshBasicMaterial).opacity = Math.sin(p3 * Math.PI) * 0.10;
        r3.visible = true;
      }

      // 4. Horizontal sonic shockwave cone (compact, extremely transparent, non-obtrusive)
      if (cone) {
        const cp = (time * 3.0) % 1;
        (cone.material as THREE.MeshBasicMaterial).opacity = (0.06 + Math.sin(time * 16) * 0.03) * (1 - cp * 0.35);
        cone.visible = true;
      }
    } else {
      (r1.material as THREE.MeshBasicMaterial).opacity = 0;
      r1.visible = false;
      if (r2) {
        (r2.material as THREE.MeshBasicMaterial).opacity = 0;
        r2.visible = false;
      }
      if (r3) {
        (r3.material as THREE.MeshBasicMaterial).opacity = 0;
        r3.visible = false;
      }
      if (cone) {
        (cone.material as THREE.MeshBasicMaterial).opacity = 0;
        cone.visible = false;
      }
    }
  }
}
