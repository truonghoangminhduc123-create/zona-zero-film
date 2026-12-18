import * as THREE from 'three';
import { faceDirection, moveTowards, setPose } from '../engine/animation';
import type { SceneDefinition } from '../engine/types';
import { hideAllCast, place } from './sceneHelpers';

const LOOK_S1_STREET = new THREE.Vector3(0, -1.2, -10.5);
const LOOK_S3_EXIT = new THREE.Vector3(3.5, 1.2, -13.5);

function resetCrashVfx(vfx: any) {
  if (!vfx) return;
  vfx.fireFlash.material.opacity = 0;
  vfx.fireFlash.visible = false;
  vfx.fireFlash.scale.setScalar(0.2);
  vfx.boomLight.intensity = 0;
  vfx.sparkMat.opacity = 0;
  vfx.sparkPts.visible = false;
  vfx.burstTriggered = false;
  vfx.burstAge = 0;
  const posAttr = vfx.sparkPts.geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    posAttr.setXYZ(i, vfx.origin.x, vfx.origin.y, vfx.origin.z);
  }
  posAttr.needsUpdate = true;
  vfx.smokePuffs.forEach((p: any, idx: number) => {
    p.age = (idx / vfx.smokePuffs.length) * p.life * 0.8;
    p.mesh.position.copy(vfx.origin);
    p.mesh.scale.setScalar(0.35);
    p.mat.opacity = 0;
    p.mesh.visible = false;
  });
}

function updateCrashVfx(vfx: any, active: boolean, dt: number) {
  if (!vfx || !active) return;
  if (!vfx.burstTriggered) {
    vfx.burstTriggered = true;
    vfx.burstAge = 0;
  }
  vfx.burstAge += dt;
  const ba = vfx.burstAge;

  // Initial orange fireball flash expansion & decay
  if (ba < 1.15) {
    const f = ba / 1.15;
    vfx.fireFlash.visible = true;
    vfx.fireFlash.scale.setScalar(0.5 + f * 3.1);
    vfx.fireFlash.material.opacity = Math.max(0, (1 - f) * 0.88);
    vfx.boomLight.intensity = Math.max(0, (1 - f) * 5.2);
  } else {
    vfx.fireFlash.material.opacity = 0;
    vfx.fireFlash.visible = false;
    vfx.boomLight.intensity = 0;
  }

  // Ballistic orange spark burst
  if (ba < 2.2) {
    vfx.sparkPts.visible = true;
    vfx.sparkMat.opacity = Math.max(0, 1 - ba / 2.2);
    const posAttr = vfx.sparkPts.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const [vx, vy, vz] = vfx.spVel[i];
      const sx = vfx.origin.x + vx * ba;
      const sy = Math.max(0.05, vfx.origin.y + vy * ba - 4.9 * ba * ba);
      const sz = vfx.origin.z + vz * ba;
      posAttr.setXYZ(i, sx, sy, sz);
    }
    posAttr.needsUpdate = true;
  } else {
    vfx.sparkMat.opacity = 0;
    vfx.sparkPts.visible = false;
  }

  // Rising, billowing skyward smoke puffs that dissipate cleanly into the night sky
  for (let i = 0; i < vfx.smokePuffs.length; i++) {
    const p = vfx.smokePuffs[i];
    p.age += dt;
    if (p.age > p.life) p.age = 0;
    const tNorm = p.age / p.life;
    p.mesh.position.set(
      vfx.origin.x + p.vx * p.age + Math.sin(p.age * 2.1 + i) * 0.25,
      vfx.origin.y + p.vy * p.age,
      vfx.origin.z + p.vz * p.age
    );
    p.mesh.scale.setScalar(0.35 + tNorm * 2.25);
    const fadeIn = Math.min(1, tNorm * 5.5);
    const fadeOut = Math.pow(1 - tNorm, 1.65);
    const op = 0.56 * fadeIn * fadeOut;
    p.mat.opacity = op;
    p.mesh.visible = op > 0.01;
  }
}

export const SCENES_P1: SceneDefinition[] = [
  // =========================================================================
  // CẢNH 1: MỘT NGÀY BÌNH THƯỜNG | 00:00 – 00:42 (0–42s)
  // =========================================================================
  {
    id: 1,
    part: 1,
    partLabel: 'PHẦN 1: BÙNG PHÁT & SỤP ĐỔ',
    title: 'CẢNH 1: MỘT NGÀY BÌNH THƯỜNG',
    location: 'Đại lộ thành phố & Phòng ngủ của Minh • 2029',
    start: 0,
    end: 42,
    envId: 's1',
    ambience: 'dawn',
    subs: [
      [2, 10, 'Radio', 'Chính quyền vừa xác nhận thêm một số trường hợp kích động hành vi. Người dân tránh tiếp xúc với người có biểu hiện bất thường.'],
      [12, 18, 'Nam', 'Ê Minh! Xuống mua đồ ăn không? Tao đói chết rồi!'],
      [18.5, 24, 'Minh', 'Đợi tí, trận này sắp thắng!'],
      [28, 36, 'Hệ thống', 'Bên ngoài đại lộ, tiếng còi xe cứu thương hú vang giữa dòng người hỗn loạn...'],
    ],
    onEnter(ctx) {
      hideAllCast(ctx.cast);
      const { minh, z1, civ1 } = ctx.cast;
      place(minh, -1.4, -0.96, Math.PI, 'SIT_DESK');
      place(civ1, 4.0, -10.5, -Math.PI / 2, 'RUN');
      civ1.root.position.y = -2.1;
      place(z1, 7.5, -10.5, -Math.PI / 2, 'ZOMBIE_RUN');
      z1.root.position.y = -2.1;
      (['crowd1', 'crowd2'] as const).forEach((k, idx) => {
        const c = ctx.cast[k];
        if (c) {
          place(c, -8 + idx * 14, -9.2 - idx * 2.5, idx ? -Math.PI / 2 : Math.PI / 2, 'WALK');
          c.root.position.y = -2.1;
        }
      });

      ctx.env.props.s1Amb.position.set(-16, -2.1, -11);
      if (ctx.env.props.s1Door) ctx.env.props.s1Door.rotation.y = 0;
      ctx.cam.cutTo(0.8, 1.8, 1.8, -1.2, 1.1, -1.8, 42);
    },
    onUpdate(ctx, t, dt) {
      const { minh, z1, civ1 } = ctx.cast;
      const step = (h: boolean) => ctx.audio.step(h);

      const amb = ctx.env.props.s1Amb;
      amb.position.x = -16 + ((t * 4.2) % 36);
      ctx.env.props.s1Siren.intensity = Math.sin(t * 14) > 0 ? 5.8 : 0.8;

      if (t < 10) {
        ctx.once('s1_siren1', () => ctx.audio.siren(0.28));
        ctx.once('s1_rad', () => ctx.audio.radioStatic());
        ctx.cam.glideTo(0.4, 1.65, 1.1, -1.3, 1.15, -1.7, 40, 1.5);
      } else if (t < 24) {
        if (t > 12) ctx.once('s1_ring', () => ctx.audio.phonePing());
        setPose(minh, 'SIT_DESK', 'neutral');
        ctx.cam.glideTo(-0.2, 1.55, 0.45, -1.4, 1.18, -1.6, 38, 2.5);
      } else if (t < 36) {
        ctx.once('s1_siren2', () => ctx.audio.siren(0.45));
        if (t < 26.2) moveTowards(minh, -0.65, -0.96, 'WALK', dt, step);
        else moveTowards(minh, 0.0, -2.2, 'WALK', dt, step);
        minh.anim.lookTarget = LOOK_S1_STREET;
        civ1.root.position.x = 4.0 - (t - 24) * 1.1;
        z1.root.position.x = 7.2 - (t - 24) * 1.15;
        setPose(civ1, 'RUN', 'fear');
        setPose(z1, 'ZOMBIE_RUN', 'zombie');
        if (ctx.cast.crowd1) {
          ctx.cast.crowd1.root.position.x = -8 + (t - 20) * 1.4;
          setPose(ctx.cast.crowd1, 'RUN', 'fear');
        }
        if (ctx.cast.crowd2) {
          ctx.cast.crowd2.root.position.x = 6 - (t - 20) * 1.5;
          setPose(ctx.cast.crowd2, 'RUN', 'fear');
        }
        ctx.cam.glideTo(0.9, 1.75, -0.6, 0.0, 0.7, -6.5, 44, 2.2);
      } else {
        // Continuity exit: Minh swings open his bedroom door & steps into the lit hallway to meet Nam
        if (ctx.env.props.s1Door) {
          ctx.env.props.s1Door.rotation.y = THREE.MathUtils.lerp(
            ctx.env.props.s1Door.rotation.y,
            -1.35,
            dt * 4.5
          );
        }
        if (t < 38.8) {
          moveTowards(minh, 1.7, 2.5, 'WALK', dt, step);
        } else {
          moveTowards(minh, 1.7, 4.3, 'WALK', dt, step);
        }
        ctx.cam.glideTo(0.4, 1.65, 0.2, 1.7, 1.35, 3.8, 40, 2.6);
      }
    },
  },

  // =========================================================================
  // CẢNH 2: DẤU HIỆU ĐẦU TIÊN | 00:42 – 01:28 (42–88s)
  // =========================================================================
  {
    id: 2,
    part: 1,
    partLabel: 'PHẦN 1: BÙNG PHÁT & SỤP ĐỔ',
    title: 'CẢNH 2: DẤU HIỆU ĐẦU TIÊN',
    location: 'Ngã tư đường phố & Cửa hàng tiện lợi',
    start: 42,
    end: 88,
    envId: 's2',
    ambience: 'panic',
    subs: [
      [49, 55, 'Người dân', 'Anh ơi! Anh có nghe tôi nói không?'],
      [60, 65, 'Nam', 'Khoan... cái quái gì vậy?'],
      [66, 73, 'Minh', 'Chạy mau vào cửa hàng tiện lợi!'],
      [77, 87, 'Hệ thống', 'CẢNH BÁO KHẨN CẤP: TOÀN BỘ NGƯỜI DÂN HÃY Ở TRONG NHÀ. KHÔNG TIẾP XÚC VỚI NGƯỜI BỊ NHIỄM BỆNH.'],
    ],
    onEnter(ctx) {
      hideAllCast(ctx.cast);
      const { minh, nam, z1, civ1 } = ctx.cast;
      place(minh, 0.5, 2.5, Math.PI, 'WALK');
      place(nam, 1.6, 2.8, Math.PI, 'WALK');
      place(civ1, -1.5, -1.8, -Math.PI / 2, 'IDLE');
      place(z1, -4.4, -2.5, Math.PI / 2, 'ZOMBIE_IDLE');
      z1.root.visible = false;
      const cPos: Array<[number, number, number]> = [
        [-9.5, -1.2, 1.4],
        [-2.5, -5.0, -1.2],
        [1.8, -4.4, 2.2],
        [-7.2, 1.5, 0.8],
        [9.0, -3.2, -1.5],
        [-4.5, -6.2, 1.8],
      ];
      cPos.forEach(([cx, cz, cyaw], i) => {
        const cr = ctx.cast['crowd' + (i + 1)];
        if (cr) place(cr, cx, cz, cyaw, 'WALK');
      });

      ctx.env.props.s2Sedan.position.set(-9.5, 0, -3.5);
      ctx.env.props.s2Sedan.rotation.set(0, 0.12, 0);
      ctx.env.props.s2Spark.intensity = 0;
      ctx.env.s2PedestrianCrossing = false;
      resetCrashVfx(ctx.env.props.s2CrashVfx);
      ctx.env.props.s2StoreDoor.position.x = 4.2;

      // Dutch angle opens the intersection panic (Scene 2 action beat)
      ctx.cam.cutTo(3.8, 2.1, 6.2, -1.2, 1.2, -2.5, 44, -0.13);
    },
    onUpdate(ctx, t, dt) {
      const lt = t - 42;
      const { minh, nam, z1, civ1 } = ctx.cast;
      const step = (h: boolean) => ctx.audio.step(h);

      // Red traffic light automatically stops cars ahead of the crosswalk while heroes cross or flee
      ctx.env.s2PedestrianCrossing = lt < 5.0 || (lt >= 19.0 && lt < 27.5);
      updateCrashVfx(ctx.env.props.s2CrashVfx, lt > 3.7, dt);

      const scatter = [
        [-16, 4],
        [14, -3],
        [16, 3],
        [-15, 6],
        [15, -4],
        [-14, -6],
      ];
      for (let i = 0; i < 6; i++) {
        const cr = ctx.cast['crowd' + (i + 1)];
        if (!cr) continue;
        if (lt < 14) {
          moveTowards(cr, i % 2 === 0 ? 4 : -5, -3.5 + i * 0.6, 'WALK', dt);
        } else {
          moveTowards(cr, scatter[i][0], scatter[i][1], 'RUN', dt);
          cr.anim.expression = 'fear';
        }
      }
      if (lt < 5.5) {
        const p = Math.min(1, lt / 3.8);
        ctx.env.props.s2Sedan.position.x = -12 + p * 6.5;
        ctx.env.props.s2Sedan.rotation.y = 0.12 + p * 0.25;
        moveTowards(minh, 0.2, 0.5, 'WALK', dt, step);
        moveTowards(nam, 1.3, 0.8, 'WALK', dt, step);
        if (lt > 3.7) {
          ctx.once('s2_crash', () => {
            ctx.audio.crash();
            ctx.cam.addShake(0.32);
          });
          ctx.env.props.s2Spark.intensity = Math.sin(lt * 35) > 0 ? 6.5 : 0.5;
        }
        ctx.cam.glideTo(2.8, 2.0, 5.0, -3.5, 1.1, -2.8, 44, 3.0);
        ctx.cam.setRoll(lt > 3.7 ? -0.19 : -0.13);
      } else if (lt < 14) {
        z1.root.visible = true;
        ctx.env.props.s2Spark.intensity = Math.sin(lt * 20) > 0.4 ? 4.2 : 0;
        setPose(minh, 'IDLE', 'fear', z1.root.position);
        setPose(nam, 'IDLE', 'fear', z1.root.position);
        moveTowards(civ1, -3.4, -2.3, 'WALK', dt, step);
        setPose(z1, 'ZOMBIE_IDLE', 'zombie', civ1.root.position);
        ctx.cam.glideTo(-0.5, 1.75, 1.2, -3.6, 1.3, -2.3, 38, 2.8);
        ctx.cam.setRoll(-0.1);
      } else if (lt < 21) {
        ctx.once('s2_growl', () => ctx.audio.growl(85));
        moveTowards(z1, -3.1, -2.3, 'ZOMBIE_RUN', dt, step);
        setPose(civ1, 'FALL', 'fear');
        setPose(nam, 'IDLE', 'fear', z1.root.position);
        ctx.cam.glideTo(0.2, 1.65, 2.4, -2.2, 1.2, -1.8, 40, 3.5);
        ctx.cam.setRoll(-0.18);
      } else if (lt < 34) {
        if (lt < 25.5) {
          moveTowards(minh, 2.8, -6.2, 'RUN', dt, step);
          moveTowards(nam, 2.9, -5.8, 'RUN', dt, step);
        } else {
          moveTowards(minh, 5.2, -7.4, 'RUN', dt, step);
          moveTowards(nam, 6.1, -7.5, 'RUN', dt, step);
          ctx.env.props.s2StoreDoor.position.x = THREE.MathUtils.lerp(
            ctx.env.props.s2StoreDoor.position.x,
            2.8,
            dt * 7
          );
        }
        moveTowards(z1, 5.8, -4.9, 'ZOMBIE_RUN', dt, step);
        if (lt > 27) {
          ctx.once('s2_glass', () => {
            ctx.audio.glass();
            ctx.cam.addShake(0.18);
          });
        }
        ctx.cam.glideTo(3.0, 1.9, -2.2, 5.5, 1.4, -6.5, 44, 3.2);
        ctx.cam.setRoll(-0.13);
      } else {
        ctx.once('s2_alert', () => ctx.audio.phonePing());
        ctx.showPhoneAlert(
          'CẢNH BÁO KHẨN CẤP TOÀN THÀNH PHỐ',
          'TOÀN BỘ NGƯỜI DÂN HÃY Ở TRONG NHÀ. KHÔNG TIẾP XÚC VỚI NGƯỜI BỊ NHIỄM BỆNH.'
        );
        if (minh.props.phone) minh.props.phone.visible = true;
        setPose(minh, 'PHONE_LOOK', 'fear');
        setPose(nam, 'IDLE', 'fear', z1.root.position);
        setPose(z1, 'ZOMBIE_IDLE', 'zombie', minh.root.position);
        ctx.cam.glideTo(4.6, 1.6, -5.9, 5.3, 1.35, -7.2, 34, 3.5);
        ctx.cam.setRoll(0);
      }
    },
  },

  // =========================================================================
  // CẢNH 3: THÀNH PHỐ SỤP ĐỔ | 01:28 – 02:18 (88–138s)
  // =========================================================================
  {
    id: 3,
    part: 1,
    partLabel: 'PHẦN 1: BÙNG PHÁT & SỤP ĐỔ',
    title: 'CẢNH 3: THÀNH PHỐ SỤP ĐỔ',
    location: 'Đường phố hỗn loạn, Con hẻm tối & Sảnh chung cư',
    start: 88,
    end: 138,
    envId: 's3',
    ambience: 'dark',
    subs: [
      [98, 103, 'Nam', 'Á! Có con quái vật sau thùng rác!'],
      [114, 119, 'Linh', 'Hai người cũng đang tìm chỗ trú à?'],
      [120, 125, 'Minh', 'Chuyện gì đang xảy ra vậy?'],
      [125.5, 132, 'Linh', 'Tôi không biết... nhưng người bị cắn sẽ biến đổi.'],
      [133, 138, 'Hệ thống', 'Toàn bộ tòa nhà mất điện! Tiếng bước chân nặng nề vang lên từ tầng dưới...'],
    ],
    onEnter(ctx) {
      hideAllCast(ctx.cast);
      const { minh, nam, linh, z1 } = ctx.cast;
      place(minh, -0.4, 5.5, Math.PI, 'RUN');
      place(nam, 0.6, 6.2, Math.PI, 'RUN');
      place(z1, -0.85, 0.8, Math.PI / 2, 'ZOMBIE_IDLE');
      place(linh, -1.8, -10.8, 0, 'IDLE');
      if (ctx.cast.crowd1) place(ctx.cast.crowd1, -9, 7.2, Math.PI / 2, 'RUN');
      if (ctx.cast.crowd2) place(ctx.cast.crowd2, 9, 8.2, -Math.PI / 2, 'RUN');
      ctx.env.props.s3LobbyLight.intensity = 4.8;
      ctx.env.props.s3ExitLight.intensity = 1.6;
      // Dutch tilt for the city collapse / alley attack (Scene 3 action beat)
      ctx.cam.cutTo(0.2, 1.9, 8.2, 0, 1.2, 1.5, 44, 0.1);
    },
    onUpdate(ctx, t, dt) {
      const lt = t - 88;
      const { minh, nam, linh, z1 } = ctx.cast;
      const step = (h: boolean) => ctx.audio.step(h);

      if (ctx.cast.crowd1) moveTowards(ctx.cast.crowd1, 11, 7.2, 'RUN', dt);
      if (ctx.cast.crowd2) moveTowards(ctx.cast.crowd2, -11, 8.2, 'RUN', dt);
      if (lt < 9) {
        moveTowards(minh, -0.3, 1.2, 'RUN', dt, step);
        moveTowards(nam, 0.5, 1.4, 'RUN', dt, step);
        ctx.cam.glideTo(0.0, 1.75, 4.8, 0, 1.2, 0.5, 44, 3.2);
        ctx.cam.setRoll(0.08);
      } else if (lt < 16) {
        ctx.once('s3_growl', () => ctx.audio.growl(80));
        moveTowards(z1, 0.3, 1.2, 'ZOMBIE_RUN', dt, step);
        setPose(nam, 'FALL', 'fear', z1.root.position);
        faceDirection(minh, z1.root.position.x, z1.root.position.z, dt);
        ctx.cam.glideTo(1.8, 1.4, 3.2, 0.1, 0.85, 1.2, 38, 4.0);
        ctx.cam.setRoll(0.17);
      } else if (lt < 21) {
        ctx.once('s3_kick', () => {
          ctx.audio.doorSlam();
          ctx.cam.addShake(0.22);
        });
        setPose(minh, 'KICK', 'angry', z1.root.position);
        z1.root.position.x = THREE.MathUtils.lerp(z1.root.position.x, -2.0, dt * 4);
        setPose(z1, 'FALL', 'zombie');
        setPose(nam, 'CROUCH', 'fear');
        ctx.cam.glideTo(1.9, 1.5, 2.8, -0.3, 1.0, 1.2, 38, 4.5);
        ctx.cam.setRoll(0.22);
      } else if (lt < 29) {
        moveTowards(minh, -0.3, -8.5, 'RUN', dt, step);
        moveTowards(nam, 0.8, -8.3, 'RUN', dt, step);
        ctx.cam.glideTo(1.2, 2.0, -5.0, -0.6, 1.3, -9.8, 44, 3.0);
        ctx.cam.setRoll(0.11);
      } else if (lt < 44) {
        moveTowards(linh, -0.9, -9.6, 'WALK', dt, step);
        setPose(minh, 'IDLE', 'determined', linh.root.position);
        setPose(nam, 'IDLE', 'fear', linh.root.position);
        faceDirection(minh, linh.root.position.x, linh.root.position.z, dt);
        faceDirection(linh, minh.root.position.x, minh.root.position.z, dt);
        ctx.cam.glideTo(1.8, 1.65, -7.2, -0.6, 1.35, -9.6, 36, 3.0);
        ctx.cam.setRoll(0);
      } else {
        ctx.once('s3_powerout', () => ctx.audio.doorSlam());
        ctx.env.props.s3LobbyLight.intensity = 0.25;
        ctx.env.props.s3ExitLight.intensity = 6.5;
        setPose(minh, 'IDLE', 'fear', LOOK_S3_EXIT);
        setPose(linh, 'IDLE', 'determined', LOOK_S3_EXIT);
        ctx.cam.glideTo(-1.5, 1.6, -7.8, 2.2, 1.4, -12.5, 42, 3.0);
        ctx.cam.setRoll(-0.09);
      }
    },
  },

  // =========================================================================
  // CẢNH 4: NGƯỜI BẢO VỆ | 02:18 – 03:02 (138–182s)
  // =========================================================================
  {
    id: 4,
    part: 1,
    partLabel: 'PHẦN 1: BÙNG PHÁT & SỤP ĐỔ',
    title: 'CẢNH 4: NGƯỜI BẢO VỆ',
    location: 'Cầu thang bộ & Phòng bảo vệ tầng trên',
    start: 138,
    end: 182,
    envId: 's4',
    ambience: 'dark',
    subs: [
      [140, 145, 'Ông Hùng', 'Nhanh lên! Vào đây!'],
      [147, 152, 'Minh', 'Chú biết chuyện gì đang xảy ra đúng không?'],
      [154, 165, 'Radio', 'Đơn vị kiểm soát dịch bệnh đang mất quyền kiểm soát. Khu vực phía Bắc đã bị phong tỏa. Không có cứu hộ nào được phép tiến vào.'],
      [166, 171, 'Nam', 'Vậy là... chúng ta bị bỏ lại?'],
      [172, 181, 'Ông Hùng', 'Không. Chúng ta phải rời khỏi đây trước khi trời tối.'],
    ],
    onEnter(ctx) {
      hideAllCast(ctx.cast);
      const { minh, nam, linh, hung, z1 } = ctx.cast;
      place(hung, -0.2, 0.2, 0, 'IDLE');
      place(minh, -1.2, 3.6, Math.PI, 'RUN');
      place(nam, -0.5, 4.4, Math.PI, 'RUN');
      place(linh, -1.5, 4.1, Math.PI, 'RUN');
      place(z1, 2.2, 3.8, -Math.PI * 0.7, 'ZOMBIE_IDLE');
      ctx.env.props.s4Shutter.position.y = 2.8;
      ctx.cam.cutTo(2.4, 1.85, -1.2, -0.8, 1.3, 1.5, 44);
    },
    onUpdate(ctx, t, dt) {
      const lt = t - 138;
      const { minh, nam, linh, hung, z1 } = ctx.cast;
      const step = (h: boolean) => ctx.audio.step(h);

      if (lt < 9) {
        moveTowards(minh, -1.0, -1.5, 'RUN', dt, step);
        moveTowards(linh, -2.0, -1.8, 'RUN', dt, step);
        moveTowards(nam, 0.0, -1.4, 'RUN', dt, step);
        if (lt > 5.2) {
          ctx.once('s4_shutter', () => {
            ctx.audio.doorSlam();
            ctx.cam.addShake(0.2);
          });
          ctx.env.props.s4Shutter.position.y = THREE.MathUtils.lerp(
            ctx.env.props.s4Shutter.position.y,
            1.4,
            dt * 6
          );
        }
        ctx.cam.glideTo(1.8, 1.75, -3.2, -0.8, 1.3, 0.2, 42, 3.0);
      } else if (lt < 27) {
        ctx.once('s4_rad', () => ctx.audio.radioStatic());
        moveTowards(hung, 1.4, -1.6, 'WALK', dt, step);
        faceDirection(minh, hung.root.position.x, hung.root.position.z, dt);
        faceDirection(linh, hung.root.position.x, hung.root.position.z, dt);
        faceDirection(nam, hung.root.position.x, hung.root.position.z, dt);
        setPose(minh, 'IDLE', 'determined', hung.root.position);
        setPose(nam, 'IDLE', 'fear', hung.root.position);
        ctx.cam.glideTo(-0.5, 1.65, -3.5, 1.2, 1.25, -1.8, 36, 2.5);
      } else {
        moveTowards(hung, 2.8, 0.4, 'WALK', dt, step);
        faceDirection(hung, 2.8, 3.0, dt);
        moveTowards(z1, 2.6, 2.9, 'ZOMBIE_WALK', dt, step);
        setPose(hung, 'IDLE', 'determined', z1.root.position);
        ctx.cam.glideTo(0.8, 1.7, -1.8, 2.7, 1.45, 2.4, 36, 2.6);
      }
    },
  },

  // =========================================================================
  // CẢNH 5: BÍ MẬT TRONG TẦNG HẦM | 03:02 – 04:05 (182–245s)
  // =========================================================================
  {
    id: 5,
    part: 1,
    partLabel: 'PHẦN 1: BÙNG PHÁT & SỤP ĐỔ',
    title: 'CẢNH 5: BÍ MẬT TRONG TẦNG HẦM',
    location: 'Tầng hầm đỗ xe & Xe cứu thương bỏ hoang',
    start: 182,
    end: 245,
    envId: 's5',
    ambience: 'dark',
    subs: [
      [195, 206, 'Nhân viên y tế', 'Đây không phải virus thông thường. Những người nhiễm bệnh đang phản ứng với âm thanh... và chúng đang thay đổi.'],
      [213, 219, 'Ông Hùng', 'CHẠY ĐI!'],
      [222, 228, 'Minh', 'Chú Hùng! Đi thôi chú!'],
      [234, 243, 'Hệ thống', 'Một tiếng súng chói tai vang lên trong tầng hầm tối rồi toàn bộ khung hình tắt lịm...'],
    ],
    onEnter(ctx) {
      hideAllCast(ctx.cast);
      const { minh, nam, linh, hung, z2 } = ctx.cast;
      place(hung, -0.5, 3.5, Math.PI, 'WALK');
      place(minh, 0.6, 4.2, Math.PI, 'WALK');
      place(linh, -1.2, 4.5, Math.PI, 'WALK');
      place(nam, 1.4, 4.8, Math.PI, 'WALK');
      place(z2, -4.6, -3.5, Math.PI / 2, 'ZOMBIE_IDLE');
      ctx.env.props.s5Tablet.visible = true;
      // Dutch angle for the parking-garage chase and gunshot (Scene 5 action beat)
      ctx.cam.cutTo(2.8, 1.9, 6.8, -0.8, 1.1, -2.5, 44, -0.06);
    },
    onUpdate(ctx, t, dt) {
      const lt = t - 182;
      const { minh, nam, linh, hung, z2 } = ctx.cast;
      const step = (h: boolean) => ctx.audio.step(h);

      if (lt < 12) {
        moveTowards(hung, -1.2, 0.4, 'WALK', dt, step);
        moveTowards(minh, 0.9, 0.6, 'WALK', dt, step);
        moveTowards(linh, 0.2, -0.3, 'WALK', dt, step);
        moveTowards(nam, 1.8, 1.2, 'WALK', dt, step);
        ctx.cam.glideTo(2.4, 1.75, 2.5, -0.6, 1.1, -2.0, 42, 2.8);
        ctx.cam.setRoll(-0.05);
      } else if (lt < 27) {
        ctx.env.props.s5Tablet.visible = false;
        if (linh.props.tablet) linh.props.tablet.visible = true;
        setPose(linh, 'TABLET_USE', 'sad');
        setPose(minh, 'IDLE', 'determined', linh.root.position);
        setPose(hung, 'IDLE', 'determined', linh.root.position);
        ctx.cam.glideTo(1.2, 1.45, 1.0, 0.2, 1.15, -0.4, 34, 3.0);
        ctx.cam.setRoll(0);
      } else if (lt < 39) {
        ctx.once('s5_roar', () => ctx.audio.growl(72));
        moveTowards(z2, -1.1, -0.2, 'ZOMBIE_RUN', dt, step);
        faceDirection(hung, z2.root.position.x, z2.root.position.z, dt);
        setPose(hung, 'PUSH_DOOR', 'angry', z2.root.position);
        moveTowards(nam, 4.5, 5.5, 'RUN', dt, step);
        moveTowards(linh, 3.8, 5.5, 'RUN', dt, step);
        moveTowards(minh, -0.2, 1.2, 'WALK', dt, step);
        ctx.cam.glideTo(2.5, 1.6, 2.8, -1.0, 1.2, -0.2, 42, 3.5);
        ctx.cam.setRoll(-0.14);
      } else if (lt < 52) {
        moveTowards(minh, 3.5, 5.2, 'RUN', dt, step);
        if (hung.props.pistol) hung.props.pistol.visible = true;
        faceDirection(hung, z2.root.position.x, z2.root.position.z, dt);
        setPose(hung, 'SHOOT', 'angry', z2.root.position);
        setPose(z2, 'ZOMBIE_RUN', 'zombie', hung.root.position);
        ctx.cam.glideTo(0.9, 1.5, 2.2, -1.1, 1.25, -0.3, 35, 3.8);
        ctx.cam.setRoll(-0.21);
      } else {
        ctx.once('s5_shot', () => {
          ctx.audio.gunshot();
          ctx.cam.addShake(0.38);
          if (hung.props.muzzle) hung.props.muzzle.intensity = 6;
        });
        if (lt > 53 && hung.props.muzzle) hung.props.muzzle.intensity = 0;
        setPose(z2, 'FALL', 'zombie');
        ctx.cam.glideTo(0.6, 1.45, 2.5, -1.1, 1.2, -0.3, 32, 3.0);
        ctx.cam.setRoll(-0.16);
      }
    },
  },

  // =========================================================================
  // CẢNH 6: KHỞI ĐẦU CỦA ÁC MỘNG | 04:05 – 05:00 (245–300s, HẾT PHẦN 1)
  // =========================================================================
  {
    id: 6,
    part: 1,
    partLabel: 'PHẦN 1: BÙNG PHÁT & SỤP ĐỔ',
    title: 'CẢNH 6: KHỞI ĐẦU CỦA ÁC MỘNG',
    location: 'Sân thượng chung cư (Kết thúc Phần 1)',
    start: 245,
    end: 300,
    envId: 's6',
    ambience: 'rooftop',
    subs: [
      [252, 257, 'Nam', 'Chúng ta... còn sống không vậy?'],
      [260, 270, 'Hệ thống', 'Thử nghiệm giai đoạn một đã thất bại. Đối tượng Z-00 đã vượt khỏi khu vực kiểm soát. Tất cả đơn vị phải rút lui.'],
      [271, 276, 'Minh', 'Z-00 là cái gì?'],
      [280, 290, 'Hệ thống', 'TIN NHẮN MỚI: "MINH. ĐỪNG TIN NGƯỜI ĐI CÙNG BẠN."'],
      [292, 299, 'Hệ thống', 'Cánh cửa thép sân thượng kẽo kẹt hé mở trong ánh đèn đỏ...'],
    ],
    onEnter(ctx) {
      hideAllCast(ctx.cast);
      const { minh, nam, linh, hung } = ctx.cast;
      place(minh, -0.4, -5.5, Math.PI, 'IDLE');
      place(nam, 1.2, -5.2, Math.PI, 'KNEEL_COLLAPSE');
      place(linh, -1.8, -5.0, Math.PI * 0.85, 'TABLET_USE');
      if (linh.props.tablet) linh.props.tablet.visible = true;
      place(hung, -3.7, 4.4, Math.PI, 'IDLE');
      hung.anim.limp = true;
      ctx.env.props.s6Door.rotation.y = 0;
      ctx.env.props.s7Bar.visible = false;
      ctx.cam.cutTo(2.8, 2.2, -1.2, -0.5, 1.3, -8.5, 45);
    },
    onUpdate(ctx, t, dt) {
      const lt = t - 245;
      const { minh, nam, linh, hung } = ctx.cast;
      ctx.env.props.s6Heli.position.x = -6 + lt * 0.45;
      ctx.env.props.s6Heli.position.z = -22 - lt * 0.35;

      if (lt < 14) {
        setPose(minh, 'IDLE', 'sad');
        setPose(nam, 'KNEEL_COLLAPSE', 'fear');
        setPose(linh, 'TABLET_USE', 'determined');
        ctx.cam.glideTo(1.8, 1.8, -1.8, -0.6, 1.3, -8.0, 44, 2.0);
      } else if (lt < 32) {
        ctx.once('s6_rad', () => ctx.audio.radioStatic());
        faceDirection(minh, linh.root.position.x, linh.root.position.z, dt);
        setPose(minh, 'IDLE', 'angry', linh.root.position);
        ctx.cam.glideTo(0.2, 1.55, -3.0, -1.1, 1.35, -5.2, 35, 3.0);
      } else if (lt < 44) {
        ctx.once('s6_sms', () => ctx.audio.phonePing());
        ctx.showPhoneAlert('TIN NHẮN TỪ SỐ KHÔNG XÁC ĐỊNH', 'MINH. ĐỪNG TIN NGƯỜI ĐI CÙNG BẠN.');
        if (minh.props.phone) minh.props.phone.visible = true;
        setPose(minh, 'PHONE_LOOK', 'fear');
        ctx.cam.glideTo(-0.4, 1.5, -3.5, -0.4, 1.35, -5.5, 32, 3.5);
      } else {
        ctx.once('s6_door_roar', () => ctx.audio.growl(68));
        ctx.env.props.s6Door.rotation.y = THREE.MathUtils.lerp(
          ctx.env.props.s6Door.rotation.y,
          0.75,
          dt * 1.4
        );
        faceDirection(minh, -3.7, 4.0, dt);
        faceDirection(linh, -3.7, 4.0, dt);
        setPose(hung, 'IDLE', 'determined');
        ctx.cam.glideTo(-1.2, 1.5, 0.5, -3.7, 1.35, 3.9, 34, 2.8);
      }
    },
  },
];
