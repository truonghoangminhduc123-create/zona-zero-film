import * as THREE from 'three';

export class CinemaCamera {
  public camera: THREE.PerspectiveCamera;
  public pos = new THREE.Vector3(0, 2.2, 8);
  public targetPos = new THREE.Vector3(0, 2.2, 8);
  public look = new THREE.Vector3(0, 1.3, 0);
  public targetLook = new THREE.Vector3(0, 1.3, 0);
  public fov = 42;
  public targetFov = 42;
  public shake = 0;
  public smoothPos = 4.5;
  public smoothLook = 5.5;
  public focusDist = 6.0;
  public roll = 0;
  public targetRoll = 0;

  constructor() {
    this.camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 240);
  }

  cutTo(px: number, py: number, pz: number, lx: number, ly: number, lz: number, fov = 42, roll = 0) {
    this.pos.set(px, Math.max(0.35, py), pz);
    this.targetPos.copy(this.pos);
    this.look.set(lx, ly, lz);
    this.targetLook.copy(this.look);
    this.fov = fov;
    this.targetFov = fov;
    this.focusDist = Math.max(1.2, this.pos.distanceTo(this.look));
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.camera.position.copy(this.pos);
    this.roll = THREE.MathUtils.clamp(roll, -0.28, 0.28);
    this.targetRoll = this.roll;
    this.camera.lookAt(this.look);
    if (this.roll !== 0) this.camera.rotateZ(this.roll);
  }

  /** Gentle cinematic dutch angle for dramatic beats (radians, max ±16°). */
  setRoll(radians: number) {
    this.targetRoll = THREE.MathUtils.clamp(radians, -0.28, 0.28);
  }

  glideTo(px: number, py: number, pz: number, lx: number, ly: number, lz: number, fov = 42, speed = 3.8) {
    this.targetPos.set(px, Math.max(0.35, py), pz);
    this.targetLook.set(lx, ly, lz);
    this.targetFov = fov;
    this.smoothPos = speed;
    this.smoothLook = speed + 1.2;
  }

  addShake(amount: number) {
    this.shake = Math.min(0.45, Math.max(this.shake, amount));
  }

  update(dt: number, time = 0) {
    const kp = 1 - Math.exp(-this.smoothPos * dt);
    const kl = 1 - Math.exp(-this.smoothLook * dt);
    this.pos.lerp(this.targetPos, kp);
    this.look.lerp(this.targetLook, kl);
    const targetFocus = Math.max(1.2, this.pos.distanceTo(this.look));
    this.focusDist += (targetFocus - this.focusDist) * (1 - Math.exp(-6.0 * dt));

    if (Math.abs(this.fov - this.targetFov) > 0.05) {
      this.fov += (this.targetFov - this.fov) * (1 - Math.exp(-4 * dt));
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    this.roll += (this.targetRoll - this.roll) * (1 - Math.exp(-3.2 * dt));
    this.camera.position.copy(this.pos);
    if (time > 0) {
      // Organic handheld operator breathing (two layered frequencies so it never loops mechanically)
      this.camera.position.x += Math.sin(time * 0.95) * 0.014 + Math.sin(time * 2.3 + 1.1) * 0.0045;
      this.camera.position.y += Math.cos(time * 0.72) * 0.011 + Math.sin(time * 1.7 + 0.4) * 0.0038;
      this.camera.position.z += Math.sin(time * 0.53 + 2.1) * 0.008;
    }
    if (this.shake > 0.002) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake * 0.7;
      this.shake *= Math.exp(-6.5 * dt);
    } else {
      this.shake = 0;
    }

    this.camera.lookAt(this.look);
    if (time > 0) {
      const driftRoll = this.roll + Math.sin(time * 0.41) * 0.0045 + Math.sin(time * 0.77 + 1.3) * 0.0018;
      this.camera.rotateZ(driftRoll);
      // Subtle micro-pitch so the frame feels held by a human operator
      this.camera.rotateX(Math.sin(time * 0.62 + 0.7) * 0.0016);
      this.camera.rotateY(Math.sin(time * 0.48 + 2.4) * 0.0014);
    } else if (Math.abs(this.roll) > 0.0001) {
      this.camera.rotateZ(this.roll);
    }
  }
}
