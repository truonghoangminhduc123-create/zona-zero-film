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

  constructor() {
    this.camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 240);
  }

  cutTo(px: number, py: number, pz: number, lx: number, ly: number, lz: number, fov = 42) {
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
    this.camera.lookAt(this.look);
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

    this.camera.position.copy(this.pos);
    if (time > 0) {
      this.camera.position.x += Math.sin(time * 0.95) * 0.014;
      this.camera.position.y += Math.cos(time * 0.72) * 0.011;
    }
    if (this.shake > 0.002) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake * 0.7;
      this.shake *= Math.exp(-6.5 * dt);
    } else {
      this.shake = 0;
    }

    this.camera.lookAt(this.look);
  }
}
