import * as THREE from 'three';
import { faceDirection, moveTowards, setPose } from '../engine/animation';
import type { SceneDefinition } from '../engine/types';
import { hideAllCast, place } from './sceneHelpers';

const LOOK_S9_CCTV = new THREE.Vector3(0, 1.7, -3.9);

export const SCENES_P2: SceneDefinition[] = [
  // =========================================================================
  // CẢNH 7: BÓNG NGƯỜI SAU CÁNH CỬA | 05:00 – 05:50 (300–350s)
  // =========================================================================
  {
    id: 7,
    part: 2,
    partLabel: 'PHẦN 2: BÓNG TỐI TRONG ĐỘI HÌNH',
    title: 'CẢNH 7: BÓNG NGƯỜI SAU CÁNH CỬA',
    location: 'Cửa thép sân thượng & Lối sang cầu nối mái',
    start: 300,
    end: 350,
    envId: 's6',
    ambience: 'rooftop',
    subs: [
      [304, 309, 'Minh', 'Chú Hùng! Chú vẫn còn sống sao?'],
      [310, 319, 'Ông Hùng', 'Tôi chỉ kịp bắn gục con dưới hầm... Nhưng thứ vừa gầm dưới cầu thang nhanh hơn nhiều. Đóng cửa lại ngay!'],
      [326, 336, 'Ông Hùng', 'Đó là dấu hiệu của trạm Z-LAB... Cánh cửa không giữ được lâu đâu, qua cầu nối sang Tháp B thôi!'],
      [337, 344, 'Nam', 'Khoan đã, băng qua cái cầu đó thật hả chú?!'],
    ],
    onEnter(ctx) {
      hideAllCast(ctx.cast);
      const { minh, nam, linh, hung } = ctx.cast;
      place(hung, -3.7, 3.6, Math.PI, 'WALK');
      hung.anim.limp = true;
      if (hung.props.pistol) hung.props.pistol.visible = true;
      place(minh, -1.0, -3.2, 0, 'IDLE');
      place(nam, 0.8, -3.5, 0, 'IDLE');
      place(linh, -1.9, -3.4, 0, 'TABLET_USE');
      if (linh.props.tablet) linh.props.tablet.visible = true;

      ctx.env.props.s6Door.rotation.y = 0.75;
      ctx.env.props.s7Bar.visible = false;
      ctx.cam.cutTo(-0.5, 1.75, -1.2, -3.5, 1.35, 3.2, 40);
    },
    onUpdate(ctx, t, dt) {
      const lt = t - 300;
      const { minh, nam, linh, hung } = ctx.cast;
      const step = (h: boolean) => ctx.audio.step(h);

      if (lt < 11) {
        moveTowards(hung, -2.8, 1.8, 'WALK', dt, step);
        moveTowards(minh, -2.0, 0.8, 'RUN', dt, step);
        ctx.cam.glideTo(-0.4, 1.65, -0.5, -2.5, 1.35, 1.5, 38, 2.8);
      } else if (lt < 25) {
        moveTowards(hung, -3.6, 3.4, 'RUN', dt, step);
        moveTowards(nam, -2.9, 3.3, 'RUN', dt, step);
        if (lt > 15) {
          ctx.once('s7_slam', () => {
            ctx.audio.doorSlam();
            ctx.cam.addShake(0.24);
          });
          ctx.env.props.s6Door.rotation.y = THREE.MathUtils.lerp(
            ctx.env.props.s6Door.rotation.y,
            0,
            dt * 8
          );
          ctx.env.props.s7Bar.visible = true;
          setPose(hung, 'PUSH_DOOR', 'angry');
          setPose(nam, 'PUSH_DOOR', 'fear');
        }
        if (lt > 19) ctx.once('s7_bang', () => ctx.audio.growl(75));
        ctx.cam.glideTo(-1.0, 1.65, 1.0, -3.4, 1.35, 3.5, 38, 3.2);
      } else if (lt < 38) {
        moveTowards(hung, -2.2, -2.2, 'WALK', dt, step);
        moveTowards(minh, -1.2, -2.4, 'WALK', dt, step);
        moveTowards(nam, -0.3, -2.5, 'WALK', dt, step);
        setPose(linh, 'TABLET_USE', 'determined', hung.root.position);
        ctx.cam.glideTo(0.4, 1.6, -0.6, -1.8, 1.35, -2.8, 36, 3.0);
      } else {
        moveTowards(hung, 7.0, -14.2, 'RUN', dt, step);
        moveTowards(linh, 7.4, -13.2, 'RUN', dt, step);
        moveTowards(minh, 6.6, -12.4, 'RUN', dt, step);
        moveTowards(nam, 7.2, -11.5, 'RUN', dt, step);
        ctx.cam.glideTo(3.0, 2.6, -3.5, 7.0, 1.3, -12.5, 46, 2.8);
      }
    },
  },

  // =========================================================================
  // CẢNH 8: CÂY CẦU SINH TỬ | 05:50 – 06:40 (350–400s)
  // =========================================================================
  {
    id: 8,
    part: 2,
    partLabel: 'PHẦN 2: BÓNG TỐI TRONG ĐỘI HÌNH',
    title: 'CẢNH 8: CÂY CẦU SINH TỬ',
    location: 'Cầu nối thép trên cao (Skybridge) giữa hai tòa nhà',
    start: 350,
    end: 400,
    envId: 's8',
    ambience: 'rooftop',
    subs: [
      [360, 367, 'Nam', 'Á! Thanh sắt gãy rồi, cứu tao với Minh!'],
      [368, 375, 'Minh', 'Nắm chặt tay tao! Đứng dậy mau, cầu sắp sập rồi!'],
      [385, 392, 'Ông Hùng', 'Vào cửa Tháp B mau! Tôi hết sạch đạn rồi!'],
      [393, 399.5, 'Nam', 'Cầu... sập rồi! Toàn bộ lũ quái vật rơi xuống vực rồi!'],
    ],
    onEnter(ctx) {
      hideAllCast(ctx.cast);
      const { minh, nam, linh, hung, z1, z2, z3, civ1 } = ctx.cast;
      place(hung, -0.4, 6.0, Math.PI, 'RUN');
      hung.anim.limp = true;
      if (hung.props.pistol) hung.props.pistol.visible = true;
      place(linh, 0.5, 6.8, Math.PI, 'RUN');
      place(minh, -0.5, 7.6, Math.PI, 'RUN');
      place(nam, 0.6, 8.4, Math.PI, 'RUN');

      place(z1, -0.5, 11.5, Math.PI, 'ZOMBIE_RUN');
      place(z2, 0.5, 12.6, Math.PI, 'ZOMBIE_RUN');
      place(z3, -0.9, 13.8, Math.PI, 'ZOMBIE_RUN');
      place(civ1, 0.7, 14.5, Math.PI, 'ZOMBIE_RUN');
      z1.root.visible = false;
      z2.root.visible = false;
      z3.root.visible = false;
      civ1.root.visible = false;

      if (ctx.env.props.s8BridgeSpan) {
        ctx.env.props.s8BridgeSpan.position.set(0, 0, 0);
        ctx.env.props.s8BridgeSpan.rotation.set(0, 0, 0);
        ctx.env.props.s8BridgeSpan.visible = true;
      }
      if (ctx.env.props.s8PlankBroken) {
        ctx.env.props.s8PlankBroken.position.set(0.35, -0.02, 1.5);
        ctx.env.props.s8PlankBroken.rotation.set(0, 0, 0);
      }
      ctx.env.props.s8Pipe.position.set(-0.4, 0.05, 1.5);
      ctx.env.props.s8Pipe.rotation.set(0, 0, 0);
      ctx.env.props.s8Door.position.x = 1.6;

      // Dutch angle for the skybridge set-piece (Scene 8 action beat)
      ctx.cam.cutTo(2.4, 2.2, 2.0, 0, 1.2, 6.5, 45, 0.13);
    },
    onUpdate(ctx, t, dt) {
      const lt = t - 350;
      const { minh, nam, linh, hung, z1, z2, z3, civ1 } = ctx.cast;
      const step = (h: boolean) => ctx.audio.step(h);
      const span = ctx.env.props.s8BridgeSpan as THREE.Group | undefined;
      const plank = ctx.env.props.s8PlankBroken as THREE.Group | undefined;

      if (lt < 10) {
        // Survivors run forward onto the bridge from Tower A
        moveTowards(hung, -0.4, -2.5, 'RUN', dt, step);
        moveTowards(linh, 0.4, -1.8, 'RUN', dt, step);
        moveTowards(minh, -0.4, 0.5, 'RUN', dt, step);
        moveTowards(nam, 0.45, 1.5, 'RUN', dt, step);
        if (lt > 4) {
          ctx.once('s8_burst', () => {
            ctx.audio.doorSlam();
            ctx.audio.growl(95);
          });
          z1.root.visible = true;
          z2.root.visible = true;
          z3.root.visible = true;
          civ1.root.visible = true;
          moveTowards(z1, -0.2, 6.2, 'ZOMBIE_RUN', dt, step);
          moveTowards(z2, 0.5, 7.2, 'ZOMBIE_RUN', dt, step);
          moveTowards(z3, -0.6, 8.5, 'ZOMBIE_RUN', dt, step);
          moveTowards(civ1, 0.4, 9.2, 'ZOMBIE_RUN', dt, step);
        }
        ctx.cam.glideTo(2.2, 2.0, -3.5, 0, 1.2, 3.0, 44, 3.0);
        ctx.cam.setRoll(0.1);
      } else if (lt < 20) {
        // Metal plank fractures & sags, Nam's foot drops into gap ("hụt chân xuống")
        ctx.once('s8_creak', () => {
          ctx.audio.glass();
          ctx.audio.doorSlam();
          ctx.cam.addShake(0.32);
        });
        if (plank) {
          plank.rotation.x = THREE.MathUtils.lerp(plank.rotation.x, 0.46, dt * 10);
          plank.position.y = THREE.MathUtils.lerp(plank.position.y, -0.24, dt * 10);
        }
        nam.root.position.set(0.42, -0.26, 1.5);
        setPose(nam, 'FALL', 'fear');

        // Minh rushes back to Nam, reaches down to grab his hands
        moveTowards(minh, 0.45, 1.1, 'RUN', dt, step);
        faceDirection(minh, nam.root.position.x, nam.root.position.z, dt);
        setPose(minh, 'CROUCH', 'determined', nam.root.position);

        moveTowards(z1, 0.0, 3.6, 'ZOMBIE_RUN', dt, step);
        moveTowards(z2, 0.4, 4.8, 'ZOMBIE_RUN', dt, step);
        moveTowards(z3, -0.5, 6.0, 'ZOMBIE_RUN', dt, step);
        moveTowards(civ1, 0.3, 6.8, 'ZOMBIE_RUN', dt, step);
        ctx.cam.glideTo(-1.8, 1.6, -0.8, 0.2, 0.9, 1.8, 38, 3.5);
        ctx.cam.setRoll(-0.15);
      } else if (lt < 30) {
        // Minh pulls Nam up, Linh turns to trip z1 with steel pipe
        nam.root.position.y = THREE.MathUtils.lerp(nam.root.position.y, 0, dt * 8);
        moveTowards(nam, 0.4, -4.5, 'RUN', dt, step);
        moveTowards(minh, -0.4, -4.0, 'RUN', dt, step);

        faceDirection(linh, z1.root.position.x, z1.root.position.z, dt);
        setPose(linh, 'KICK', 'determined', z1.root.position);
        ctx.env.props.s8Pipe.position.z = THREE.MathUtils.lerp(
          ctx.env.props.s8Pipe.position.z,
          2.6,
          dt * 5
        );
        if (lt > 24) {
          ctx.once('s8_trip', () => ctx.audio.growl(115));
          setPose(z1, 'FALL', 'zombie');
          z1.root.position.y = THREE.MathUtils.lerp(z1.root.position.y, 0.1, dt * 6);
        }
        moveTowards(z2, 0.2, 1.8, 'ZOMBIE_RUN', dt, step);
        moveTowards(z3, -0.4, 3.2, 'ZOMBIE_RUN', dt, step);
        moveTowards(civ1, 0.3, 4.2, 'ZOMBIE_RUN', dt, step);
        ctx.cam.glideTo(1.8, 1.5, -1.5, -0.2, 1.2, 1.6, 38, 4.0);
        ctx.cam.setRoll(0.17);
      } else if (lt < 41) {
        // Survivors sprint past z = -9 onto Tower B safe landing, Hung covers with gunshots
        moveTowards(linh, 0.2, -11.5, 'RUN', dt, step);
        moveTowards(minh, -0.4, -11.8, 'RUN', dt, step);
        moveTowards(nam, 0.5, -12.2, 'RUN', dt, step);
        moveTowards(hung, 0.0, -10.5, 'RUN', dt, step);

        if (lt > 34) {
          faceDirection(hung, z2.root.position.x, z2.root.position.z, dt);
          setPose(hung, 'SHOOT', 'angry', z2.root.position);
          ctx.once('s8_shot1', () => {
            ctx.audio.gunshot();
            ctx.cam.addShake(0.28);
            if (hung.props.muzzle) hung.props.muzzle.intensity = 5;
          });
        }
        if (lt > 36) {
          ctx.once('s8_shot2', () => {
            ctx.audio.gunshot();
            ctx.cam.addShake(0.28);
          });
          if (hung.props.muzzle) hung.props.muzzle.intensity = 0;
          setPose(z2, 'FALL', 'zombie');
        }
        // Pursuing horde rushes onto middle of bridge
        moveTowards(z1, 0.0, -1.2, 'ZOMBIE_RUN', dt, step);
        moveTowards(z3, -0.4, 0.5, 'ZOMBIE_RUN', dt, step);
        moveTowards(civ1, 0.3, 1.4, 'ZOMBIE_RUN', dt, step);
        ctx.cam.glideTo(-2.2, 1.8, -7.5, 0, 1.3, -2.5, 42, 3.5);
        ctx.cam.setRoll(-0.13);
      } else {
        // ALL 4 SURVIVORS ARE SAFELY IN TOWER B!
        // The skybridge joint snaps, the bridge and pursuing zombies plummet into the abyss!
        moveTowards(linh, 0.3, -14.2, 'WALK', dt, step);
        moveTowards(minh, -0.3, -14.0, 'WALK', dt, step);
        moveTowards(nam, 0.4, -14.6, 'WALK', dt, step);
        moveTowards(hung, 0.0, -13.6, 'WALK', dt, step);

        if (lt > 41.5) {
          ctx.once('s8_collapse', () => {
            ctx.audio.crash();
            ctx.cam.addShake(0.65);
          });
          const fallAge = lt - 41.5;
          const dropDelta = dt * (9.5 + fallAge * 15.0);

          // Bridge collapses, fractures, and falls down into the abyss
          if (span) {
            span.position.y -= dropDelta;
            span.rotation.x -= dt * 0.95;
            span.rotation.z += dt * 0.38;
          }

          // Pursuing zombie horde on bridge plummets with the collapsing steel span!
          z1.root.position.y -= dropDelta;
          z1.root.rotation.x += dt * 4.2;
          z2.root.position.y -= dropDelta;
          z2.root.rotation.z += dt * 3.8;
          z3.root.position.y -= dropDelta;
          z3.root.rotation.x -= dt * 3.6;
          civ1.root.position.y -= dropDelta;
          civ1.root.rotation.y += dt * 4.0;
        }

        if (lt > 45) {
          ctx.once('s8_tbdoor', () => {
            ctx.audio.doorSlam();
            ctx.cam.addShake(0.28);
          });
          ctx.env.props.s8Door.position.x = THREE.MathUtils.lerp(
            ctx.env.props.s8Door.position.x,
            0,
            dt * 8
          );
        }
        ctx.cam.glideTo(0.2, 1.8, -8.5, 0, 1.2, -13.5, 44, 3.2);
        ctx.cam.setRoll(lt > 45 ? 0.12 : 0.22);
      }
    },
  },

  // =========================================================================
  // CẢNH 9: VẾT NỨT NIỀM TIN | 06:40 – 07:30 (400–450s)
  // =========================================================================
  {
    id: 9,
    part: 2,
    partLabel: 'PHẦN 2: BÓNG TỐI TRONG ĐỘI HÌNH',
    title: 'CẢNH 9: VẾT NỨT NIỀM TIN',
    location: 'Phòng giám sát & chuyển tiếp Tháp B',
    start: 400,
    end: 450,
    envId: 's9',
    ambience: 'dark',
    subs: [
      [403, 411, 'Minh', 'Dừng lại đã! Trên cầu vừa rồi cậu không hề run chút nào. Rốt cuộc cậu là ai hả Linh?'],
      [412, 419, 'Nam', 'Tin nhắn bảo đừng tin người đi cùng... Cậu xuất hiện ở sảnh một mình, lại biết rõ chỗ cái máy tính bảng!'],
      [420, 429, 'Linh', 'Chị gái tôi là Bác sĩ Thảo ở Trạm Z-04. Trước khi mất tích, chị ấy gửi tín hiệu cầu cứu từ chính tòa nhà này!'],
      [431, 439, 'Ông Hùng', 'Không phải cô bé gửi đâu. Nhìn camera sảnh lúc các cháu chạy lên đi... Có kẻ khác đang bám theo.'],
      [440, 449, 'Ông Hùng', 'Năm năm trước tôi từng là lính gác Khu Thử Nghiệm Phía Bắc. Họ đuổi tôi khi tôi định phanh phui... Tôi nợ các cháu sự thật này.'],
    ],
    onEnter(ctx) {
      hideAllCast(ctx.cast);
      const { minh, nam, linh, hung } = ctx.cast;
      place(minh, -0.8, 0.5, -Math.PI * 0.65, 'IDLE');
      place(nam, -1.6, 1.2, -Math.PI * 0.7, 'IDLE');
      place(linh, 1.2, 0.3, Math.PI * 0.65, 'IDLE');
      place(hung, 0.0, -2.5, 0, 'IDLE');
      hung.anim.limp = true;
      ctx.cam.cutTo(0.2, 1.65, 3.6, 0, 1.35, -0.5, 40);
    },
    onUpdate(ctx, t, dt) {
      const lt = t - 400;
      const { minh, nam, linh, hung } = ctx.cast;
      const step = (h: boolean) => ctx.audio.step(h);

      if (lt < 19) {
        setPose(minh, 'IDLE', 'angry', linh.root.position);
        setPose(nam, 'IDLE', 'fear', linh.root.position);
        setPose(linh, 'IDLE', 'determined', minh.root.position);
        ctx.cam.glideTo(-0.4, 1.55, 2.6, 0.3, 1.35, 0.3, 35, 2.5);
      } else if (lt < 30) {
        setPose(linh, 'PHONE_LOOK', 'sad', minh.root.position);
        ctx.cam.glideTo(0.4, 1.5, 1.8, 1.1, 1.35, 0.3, 32, 3.2);
      } else if (lt < 40) {
        ctx.once('s9_cctv', () => ctx.audio.phonePing());
        faceDirection(minh, hung.root.position.x, hung.root.position.z, dt);
        faceDirection(linh, hung.root.position.x, hung.root.position.z, dt);
        faceDirection(nam, hung.root.position.x, hung.root.position.z, dt);
        setPose(hung, 'IDLE', 'determined', LOOK_S9_CCTV);
        ctx.cam.glideTo(1.2, 1.75, -0.6, 0.0, 1.6, -3.8, 36, 3.0);
      } else {
        moveTowards(hung, 5.0, -1.6, 'WALK', dt, step);
        moveTowards(linh, 4.0, -1.6, 'WALK', dt, step);
        moveTowards(minh, 3.2, -1.4, 'WALK', dt, step);
        moveTowards(nam, 2.4, -1.2, 'WALK', dt, step);
        ctx.cam.glideTo(-1.5, 1.7, 1.8, 1.8, 1.3, -1.5, 40, 2.5);
      }
    },
  },

  // =========================================================================
  // CẢNH 10: TIẾNG GỌI TỪ KẺ TIẾN HÓA | 07:30 – 08:25 (450–505s)
  // =========================================================================
  {
    id: 10,
    part: 2,
    partLabel: 'PHẦN 2: BÓNG TỐI TRONG ĐỘI HÌNH',
    title: 'CẢNH 10: TIẾNG GỌI TỪ KẺ TIẾN HÓA',
    location: 'Trạm tiền tiêu sinh học Z-LAB',
    start: 450,
    end: 505,
    envId: 's10',
    ambience: 'lab',
    subs: [
      [454, 461, 'Linh', 'Ổ cắm giải mã còn điện! Cho tôi mười giây để mở khóa dữ liệu Z-00.'],
      [462, 472, 'Hệ thống', 'HỒ SƠ Z-ZERO: Hợp chất tái tạo thần kinh vượt tầm kiểm soát. Đối tượng Z-00 có khả năng nhận thức và điều phối bầy nhiễm bằng sóng âm.'],
      [476, 483, 'Minh', 'Nhìn ngoài kính kìa... Chúng đang đứng im nghe lệnh của ai vậy?!'],
      [494, 504, 'Ông Hùng', 'Tôi giữ được! Vào khoang cửa hầm phía sau mau!'],
    ],
    onEnter(ctx) {
      hideAllCast(ctx.cast);
      const { minh, nam, linh, hung, z00, z1, z2, z3 } = ctx.cast;
      place(linh, -1.2, -3.2, Math.PI, 'TABLET_USE');
      if (linh.props.tablet) linh.props.tablet.visible = true;
      place(minh, 0.2, -2.5, Math.PI, 'IDLE');
      place(nam, -2.5, -2.0, Math.PI, 'IDLE');
      place(hung, 0.8, -1.2, Math.PI / 2, 'IDLE');
      hung.anim.limp = true;
      if (hung.props.crowbar) hung.props.crowbar.visible = true;

      place(z1, 5.2, -1.5, -Math.PI / 2, 'ZOMBIE_IDLE');
      place(z2, 5.4, 0.5, -Math.PI / 2, 'ZOMBIE_IDLE');
      place(z3, 5.0, 2.8, -Math.PI / 2, 'ZOMBIE_IDLE');
      place(z00, 6.8, -3.8, -Math.PI / 2, 'IDLE');
      z00.root.visible = false;

      if (ctx.env.props.resetS10Glass) {
        ctx.env.props.resetS10Glass();
      } else if (ctx.env.props.s10GlassIntact) {
        ctx.env.props.s10GlassIntact.visible = true;
        ctx.env.props.s10GlassShattered.visible = false;
      }
      // Dutch tilt for the Z-LAB glass breach (Scene 10 action beat)
      ctx.cam.cutTo(-2.8, 1.9, 1.5, -0.5, 1.3, -3.2, 44, 0.07);
    },
    onUpdate(ctx, t, dt) {
      const lt = t - 450;
      const { minh, nam, linh, hung, z00, z1, z2, z3 } = ctx.cast;
      const step = (h: boolean) => ctx.audio.step(h);

      if (lt < 12) {
        setPose(linh, 'TABLET_USE', 'determined');
        setPose(minh, 'IDLE', 'determined', linh.root.position);
        ctx.cam.glideTo(0.8, 1.65, -0.8, -1.0, 1.3, -3.6, 36, 2.8);
        ctx.cam.setRoll(0);
      } else if (lt < 24) {
        ctx.once('s10_decode', () => ctx.audio.phonePing());
        ctx.showPhoneAlert(
          'GIẢI MÃ HỒ SƠ Z-ZERO',
          'Đối tượng Z-00 có khả năng nhận thức và điều phối bầy nhiễm bằng sóng âm.'
        );
        ctx.cam.glideTo(-0.2, 1.6, -1.2, -1.2, 1.35, -3.8, 34, 3.0);
        ctx.cam.setRoll(0.04);
      } else if (lt < 36) {
        ctx.once('s10_sonic', () => ctx.audio.sonicPulse());
        z00.root.visible = true;
        z00.anim.sonicActive = true;
        setPose(z1, 'ZOMBIE_FROZEN');
        setPose(z2, 'ZOMBIE_FROZEN');
        moveTowards(z00, 4.6, -1.8, 'WALK', dt, step);
        faceDirection(z00, z1.root.position.x, z1.root.position.z, dt);
        faceDirection(minh, z00.root.position.x, z00.root.position.z, dt);
        setPose(minh, 'IDLE', 'fear', z00.root.position);
        ctx.cam.glideTo(-1.2, 1.75, 0.5, 4.5, 1.55, -1.8, 38, 3.0);
        ctx.cam.setRoll(0.09);
      } else if (lt < 40) {
        // z3 becomes agitated and charges directly toward the observation glass window at (3.35, -1.0)
        faceDirection(z3, 3.35, -1.0, dt);
        moveTowards(z3, 3.35, -1.0, 'ZOMBIE_RUN', dt, step);
        faceDirection(hung, z3.root.position.x, z3.root.position.z, dt);
        ctx.cam.glideTo(-0.4, 1.6, 0.4, 3.2, 1.8, -1.0, 38, 2.6);
        ctx.cam.setRoll(0.15);
      } else if (lt < 41.5) {
        // z3 slams furiously with both hands against the reinforced glass window
        ctx.once('s10_glass_slam', () => {
          ctx.audio.glass();
          ctx.audio.thud();
          ctx.cam.addShake(0.24);
        });
        setPose(z3, 'PUSH_DOOR', 'zombie', hung.root.position);
        faceDirection(hung, z3.root.position.x, z3.root.position.z, dt);
        setPose(hung, 'CROWBAR_SWING', 'angry', z3.root.position);
        ctx.cam.setRoll(0.2);
      } else if (lt < 44) {
        // z3 crashes violently through the glass window, exploding shards into the lab
        ctx.once('s10_glass_smash', () => {
          ctx.audio.glass();
          ctx.audio.crash();
          ctx.audio.growl(85);
          ctx.cam.addShake(0.5);
          if (ctx.env.props.breakS10Glass) ctx.env.props.breakS10Glass();
        });
        if (ctx.env.props.updateS10Glass) ctx.env.props.updateS10Glass(dt);
        // z3 lunges through the breach into the lab at Hung
        moveTowards(z3, 1.5, -1.1, 'ZOMBIE_RUN', dt, step);
        // Hung lunges forward with his crowbar to meet the zombie at the breach
        moveTowards(hung, 0.95, -1.15, 'RUN', dt, step);
        faceDirection(hung, z3.root.position.x, z3.root.position.z, dt);
        setPose(hung, 'CROWBAR_SWING', 'angry', z3.root.position);
        ctx.cam.glideTo(-1.6, 1.55, 1.0, 1.6, 1.3, -1.1, 40, 3.2);
        ctx.cam.setRoll(0.23);
      } else if (lt < 48) {
        // Hung strikes z3 with heavy crowbar impact, dropping it onto the shattered shards
        ctx.once('s10_crowbar_hit', () => {
          ctx.audio.hit();
          ctx.audio.thud();
          ctx.cam.addShake(0.32);
        });
        if (ctx.env.props.updateS10Glass) ctx.env.props.updateS10Glass(dt);
        setPose(z3, 'FALL', 'zombie');
        faceDirection(hung, 3.2, -1.0, dt);
        setPose(hung, 'IDLE', 'angry', z00.root.position);
        // Minh, Linh, Nam flee towards rear airlock doors
        moveTowards(linh, -0.4, -9.5, 'RUN', dt, step);
        moveTowards(nam, 0.5, -9.8, 'RUN', dt, step);
        moveTowards(minh, 0.0, -9.0, 'RUN', dt, step);
        ctx.cam.glideTo(1.6, 1.8, 0.8, -0.4, 1.3, -4.8, 42, 3.0);
        ctx.cam.setRoll(0.14);
      } else {
        if (ctx.env.props.updateS10Glass) ctx.env.props.updateS10Glass(dt);
        setPose(z3, 'FALL', 'zombie');
        setPose(hung, 'IDLE', 'angry', z00.root.position);
        moveTowards(linh, -0.4, -10.4, 'RUN', dt, step);
        moveTowards(nam, 0.5, -10.6, 'RUN', dt, step);
        moveTowards(minh, 0.0, -10.0, 'RUN', dt, step);
        ctx.cam.glideTo(1.5, 1.7, 0.8, -0.5, 1.2, -4.5, 42, 3.0);
        ctx.cam.setRoll(0.12);
      }
    },
  },

  // =========================================================================
  // CẢNH 11: CÁI GIÁ CỦA SỰ THẬT | 08:25 – 09:15 (505–555s)
  // =========================================================================
  {
    id: 11,
    part: 2,
    partLabel: 'PHẦN 2: BÓNG TỐI TRONG ĐỘI HÌNH',
    title: 'CẢNH 11: CÁI GIÁ CỦA SỰ THẬT',
    location: 'Khoang khóa nhiệt Z-LAB → Lối xuống Tuyến Metro Số 4',
    start: 505,
    end: 555,
    envId: 's11',
    ambience: 'lab',
    subs: [
      [508, 515, 'Linh', 'Chú Hùng, để cháu băng lại ngay... tay chú đang chảy máu nhiều quá!'],
      [516, 526, 'Ông Hùng', 'Không kịp nữa đâu Linh... Cầm lấy radio đi Minh. Hãy tin cô bé, dẫn Nam xuống Tuyến Metro 4 tới Trạm Phía Nam!'],
      [530, 536, 'Minh', 'KHÔNG! CHÚ HÙNG, MỞ CỬA RA!'],
      [537, 545, 'Ông Hùng', 'Đừng ngoái lại! Chạy đi!'],
      [546, 554, 'Hệ thống', 'Khoang khóa nhiệt bùng lên quầng lửa cam dữ dội, thiêu rụi bầy nhiễm bệnh cùng sự hy sinh của Ông Hùng...'],
    ],
    onEnter(ctx) {
      hideAllCast(ctx.cast);
      const { minh, nam, linh, hung, z1, z2 } = ctx.cast;
      // Hung standing, clutching bleeding right arm
      place(hung, 0.0, 0.8, 0, 'WOUNDED_ARM');
      hung.anim.limp = true;
      if (hung.props.bandageWrap) hung.props.bandageWrap.visible = true;
      if (hung.props.radio) hung.props.radio.visible = true;

      // Linh standing right in front of Hung at chest height applying gauze bandage to his arm
      place(linh, -0.38, 1.18, Math.PI * 0.85, 'BANDAGE_ARM');
      if (linh.props.gauzeRoll) linh.props.gauzeRoll.visible = true;

      place(minh, 0.85, 1.65, Math.PI, 'IDLE');
      place(nam, 1.55, 2.15, Math.PI, 'IDLE');

      place(z1, -1.2, -5.5, 0, 'ZOMBIE_RUN');
      place(z2, 1.2, -6.2, 0, 'ZOMBIE_RUN');
      ctx.env.props.s11Partition.position.x = -3.0;
      ctx.env.props.s11Fire.material.opacity = 0;
      ctx.env.props.s11Fire.visible = false;
      ctx.env.props.s11Fire.scale.setScalar(0.3);

      // Intimate camera angle framing Linh bandaging Hung's arm at chest height
      ctx.cam.cutTo(1.15, 1.45, 2.3, -0.15, 1.18, 0.9, 36);
    },
    onUpdate(ctx, t, dt) {
      const lt = t - 505;
      const { minh, nam, linh, hung, z1, z2 } = ctx.cast;
      const step = (h: boolean) => ctx.audio.step(h);

      if (lt < 12) {
        // Linh stands close and wraps gauze around Hung's right forearm at chest level
        setPose(hung, 'WOUNDED_ARM', 'sad', linh.root.position);
        setPose(linh, 'BANDAGE_ARM', 'sad', hung.root.position);
        ctx.cam.glideTo(0.85, 1.42, 2.05, -0.12, 1.15, 0.95, 34, 2.8);
        ctx.cam.setRoll(-0.04);
      } else if (lt < 23) {
        // Hung stops the bandaging, hands the radio to Minh
        if (linh.props.gauzeRoll) linh.props.gauzeRoll.visible = false;
        if (hung.props.radio) hung.props.radio.visible = false;
        if (minh.props.radio) minh.props.radio.visible = true;
        setPose(hung, 'IDLE', 'sad', minh.root.position);
        setPose(linh, 'IDLE', 'sad', hung.root.position);
        moveTowards(minh, 0.35, 1.6, 'WALK', dt, step);
        moveTowards(linh, -0.7, 3.0, 'WALK', dt, step);
        moveTowards(nam, 1.3, 3.4, 'WALK', dt, step);
        moveTowards(hung, 0.0, -1.2, 'WALK', dt, step);
        ctx.cam.glideTo(2.2, 1.6, 5.2, 0, 1.25, 1.0, 40, 3.0);
        ctx.cam.setRoll(0);
      } else if (lt < 36) {
        ctx.once('s11_lock', () => ctx.audio.doorSlam());
        ctx.env.props.s11Partition.position.x = THREE.MathUtils.lerp(
          ctx.env.props.s11Partition.position.x,
          0,
          dt * 5
        );
        moveTowards(minh, 0.0, 0.6, 'RUN', dt, step);
        setPose(minh, 'PUSH_DOOR', 'sad', hung.root.position);
        faceDirection(hung, 0, -4.0, dt);
        moveTowards(z1, -0.6, -2.5, 'ZOMBIE_RUN', dt, step);
        moveTowards(z2, 0.6, -2.8, 'ZOMBIE_RUN', dt, step);
        ctx.cam.glideTo(-1.6, 1.55, 3.4, 0, 1.3, -1.0, 38, 3.2);
        ctx.cam.setRoll(0.13);
      } else {
        ctx.once('s11_fire', () => {
          ctx.audio.firePurge();
          ctx.cam.addShake(0.42);
        });
        const f = Math.min(1, (lt - 36) / 3.5);
        ctx.env.props.s11Fire.visible = true;
        ctx.env.props.s11Fire.material.opacity = Math.sin(f * Math.PI) * 0.85 + 0.2;
        ctx.env.props.s11Fire.scale.setScalar(0.8 + f * 2.2);
        setPose(hung, 'IDLE', 'determined');
        setPose(z1, 'FALL', 'zombie');
        setPose(z2, 'FALL', 'zombie');
        if (lt > 42) {
          moveTowards(minh, 0.2, 6.5, 'WALK', dt, step);
          moveTowards(linh, -0.8, 6.8, 'WALK', dt, step);
          moveTowards(nam, 1.0, 7.0, 'WALK', dt, step);
        }
        ctx.cam.glideTo(0.8, 1.8, 5.8, 0, 1.3, -2.5, 44, 2.5);
        ctx.cam.setRoll(lt > 42 ? 0.11 : 0.21);
      }
    },
  },

  // =========================================================================
  // CẢNH 12: ĐƯỜNG HẦM TUYỆT VỌNG | 09:15 – 10:00 (555–600s, HẾT PHẦN 2)
  // =========================================================================
  {
    id: 12,
    part: 2,
    partLabel: 'PHẦN 2: BÓNG TỐI TRONG ĐỘI HÌNH',
    title: 'CẢNH 12: ĐƯỜNG HẦM TUYỆT VỌNG',
    location: 'Đường hầm bảo trì Tuyến Metro Số 4 (Kết thúc Phần 2)',
    start: 555,
    end: 600,
    envId: 's12',
    ambience: 'metro',
    subs: [
      [558, 564, 'Nam', 'Ông ấy... không ra kịp thật rồi sao Minh?'],
      [566, 577, 'Bác sĩ Thảo', 'Ai đó ở Tuyến Metro 4 nghe thấy không?! Tôi là Bác sĩ Thảo ở Trạm Phía Nam! Đừng bỏ cuộc... Chúng tôi đang giữ cổng Hầm Dữ Liệu Gốc!'],
      [578, 584, 'Linh', 'Chị Thảo... Chị vẫn còn sống! Chúng ta phải tới Trạm Phía Nam ngay!'],
      [585, 593, 'Hệ thống', 'TIN NHẮN MỚI: "TỐT LẮM MINH. BÂY GIỜ HÃY ĐEM TỆP Z-00 TỚI KHU CÁCH LY."'],
      [594, 600, 'Hệ thống', 'Ở cuối đường ray, Đối tượng Z-00 lặng lẽ quan sát rồi quay lưng biến mất vào màn đêm... (HẾT PHẦN 2)'],
    ],
    onEnter(ctx) {
      hideAllCast(ctx.cast);
      const { minh, nam, linh, z00 } = ctx.cast;
      place(minh, 0.0, 2.5, Math.PI, 'WALK');
      if (minh.props.radio) minh.props.radio.visible = true;
      place(nam, 1.1, 3.0, Math.PI, 'WALK');
      place(linh, -1.0, 2.8, Math.PI, 'WALK');

      place(z00, 0.0, -9.8, 0, 'IDLE');
      z00.anim.sonicActive = false;

      ctx.cam.cutTo(2.0, 1.65, 6.2, 0, 1.25, -2.0, 42);
    },
    onUpdate(ctx, t, dt) {
      const lt = t - 555;
      const { minh, nam, linh, z00 } = ctx.cast;
      const step = (h: boolean) => ctx.audio.step(h);

      if (lt < 10) {
        setPose(nam, 'KNEEL_COLLAPSE', 'sad');
        moveTowards(minh, 0.6, 2.8, 'WALK', dt, step);
        faceDirection(minh, nam.root.position.x, nam.root.position.z, dt);
        setPose(linh, 'IDLE', 'sad', nam.root.position);
        ctx.cam.glideTo(-1.4, 1.45, 5.2, 0.5, 1.0, 2.8, 36, 2.5);
      } else if (lt < 29) {
        ctx.once('s12_rad', () => ctx.audio.radioStatic());
        setPose(nam, 'IDLE', 'determined', minh.root.position);
        setPose(minh, 'PHONE_LOOK', 'determined');
        setPose(linh, 'IDLE', 'determined', minh.root.position);
        ctx.cam.glideTo(0.8, 1.55, 4.6, -0.2, 1.35, 2.6, 34, 2.8);
      } else if (lt < 38) {
        ctx.once('s12_sms', () => ctx.audio.phonePing());
        ctx.showPhoneAlert(
          'TIN NHẮN TỪ SỐ KHÔNG XÁC ĐỊNH',
          'TỐT LẮM MINH. BÂY GIỜ HÃY ĐEM TỆP Z-00 TỚI KHU CÁCH LY.'
        );
        if (minh.props.phone) minh.props.phone.visible = true;
        setPose(minh, 'PHONE_LOOK', 'fear');
        ctx.cam.glideTo(-0.3, 1.5, 4.2, 0.0, 1.35, 2.5, 32, 3.2);
      } else {
        ctx.once('s12_z00', () => ctx.audio.sonicPulse());
        z00.anim.sonicActive = true;
        if (lt > 40.5) {
          moveTowards(z00, 0.0, -15.5, 'WALK', dt, step);
        }
        ctx.cam.glideTo(0.4, 1.65, -3.5, 0.0, 1.55, -11.5, 36, 2.6);
      }
    },
  },
];
