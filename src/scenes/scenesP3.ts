import * as THREE from 'three';
import { faceDirection, moveTowards, setPose } from '../engine/animation';
import { damp } from '../engine/timelineUtils';
import type { CastMap, DirectorContext, SceneDefinition } from '../engine/types';

function hideAllCast(cast: CastMap) {
  Object.values(cast).forEach((c) => {
    c.root.visible = false;
    c.root.position.y = 0;
    c.anim.limp = false;
    c.anim.sonicActive = false;
    c.anim.lookTarget = null;
    const p = c.props;
    if (p.phone) p.phone.visible = false;
    if (p.tablet) p.tablet.visible = false;
    if (p.radio) p.radio.visible = false;
    if (p.pistol) p.pistol.visible = false;
    if (p.crowbar) p.crowbar.visible = false;
    if (p.antidote) p.antidote.visible = false;
    if (p.muzzle) p.muzzle.intensity = 0;
  });
}

function showChars(cast: CastMap, list: Array<[string, number, number, number]>) {
  list.forEach(([id, x, z, rotY]) => {
    const c = cast[id];
    if (!c) return;
    c.root.visible = true;
    c.root.position.set(x, 0, z);
    c.root.rotation.y = rotY;
    setPose(c, 'IDLE', 'neutral');
  });
}

export const SCENES_P3: SceneDefinition[] = [
  // =========================================================================
  // SCENE 13: SOUTH METRO STATION CHECKPOINT & DR. THAO REUNION (600 - 650s)
  // =========================================================================
  {
    id: 13,
    part: 3,
    partLabel: 'PHẦN 3: HẦM DỮ LIỆU & KHU CÁCH LY',
    title: 'CẢNH 13 • CỔNG TRẠM PHÍA NAM',
    location: 'Trạm Metro Phía Nam • Chốt Phòng Thủ Số 4',
    start: 600,
    end: 650,
    envId: 's13',
    ambience: 'metro',
    subs: [
      [602, 608, 'Linh', 'Chị Thảo ơi! Nghe rõ không?! Tụi em đang chạy tới cửa thép số 4!'],
      [609, 616, 'Bác sĩ Thảo', 'Chị nghe rồi Linh! Giữ cự ly, chị đang cho kéo cửa hầm đây!'],
      [618, 624, 'Nam', 'Cửa mở rồi! Nhanh lên Minh, lũ phía sau đang đuổi sát nút!'],
      [627, 634, 'Bác sĩ Thảo', 'Đóng khóa thủy lực! Mọi người an toàn rồi... chị tưởng mất em rồi chứ!'],
      [636, 642, 'Minh', 'Em có tệp Z-00 gốc và cả tin nhắn lạ bảo đem nó tới Khu Cách Ly...'],
      [643, 649.5, 'Bác sĩ Thảo', 'Khoan đã! Bên Khu Cách Ly mất liên lạc từ nửa đêm. Có kẻ đang gài bẫy tụi em!'],
    ],
    onEnter(ctx: DirectorContext) {
      hideAllCast(ctx.cast);
      showChars(ctx.cast, [
        ['minh', -0.9, -11.5, 0],
        ['nam', 0.9, -12.0, 0],
        ['linh', 0.0, -10.5, 0],
        ['thao', 0.0, 3.2, Math.PI],
        ['civ1', -2.8, 4.2, Math.PI],
        ['crowd3', 2.8, 4.2, Math.PI],
        ['z1', -1.1, -15.5, 0],
        ['z2', 1.2, -16.0, 0],
      ]);
      ctx.cast.linh.props.radio && (ctx.cast.linh.props.radio.visible = true);
      ctx.cast.minh.props.phone && (ctx.cast.minh.props.phone.visible = true);
      ctx.cast.nam.props.crowbar && (ctx.cast.nam.props.crowbar.visible = true);

      setPose(ctx.cast.thao, 'IDLE', 'fear', new THREE.Vector3(0, 1.4, -4));
      setPose(ctx.cast.civ1, 'SHOOT', 'determined');
      setPose(ctx.cast.crowd3, 'IDLE', 'determined');

      if (ctx.env.props.s13Gate) ctx.env.props.s13Gate.position.x = 0;
      ctx.cam.cutTo(2.4, 2.2, -4.5, 0, 1.3, -10.0, 44);
    },
    onUpdate(ctx: DirectorContext, t: number, dt: number) {
      const { minh, nam, linh, thao, civ1, crowd3, z1, z2 } = ctx.cast;
      const stepCb = (h: boolean) => ctx.audio.step(h);
      const gate = ctx.env.props.s13Gate as THREE.Object3D | undefined;

      if (t < 611) {
        moveTowards(linh, 0.0, -2.5, 'RUN', dt, stepCb);
        moveTowards(minh, -0.9, -3.2, 'RUN', dt, stepCb);
        moveTowards(nam, 0.9, -3.6, 'RUN', dt, stepCb);
        moveTowards(z1, -0.9, -8.5, 'ZOMBIE_RUN', dt);
        moveTowards(z2, 1.0, -9.0, 'ZOMBIE_RUN', dt);
        ctx.once('s13radio', () => ctx.audio.radioStatic());
        if (gate) gate.position.x = damp(gate.position.x, -3.3, 4.2, dt);
        ctx.cam.glideTo(-2.6, 2.1, 2.2, 0, 1.3, -5.0, 46, 2.5, dt);
      } else if (t < 626) {
        if (gate) gate.position.x = damp(gate.position.x, -3.3, 6.0, dt);
        moveTowards(linh, 0.0, 1.8, 'RUN', dt, stepCb);
        moveTowards(minh, -1.1, 2.2, 'RUN', dt, stepCb);
        moveTowards(nam, 1.1, 2.0, 'RUN', dt, stepCb);
        moveTowards(z1, -0.7, -1.4, 'ZOMBIE_RUN', dt);
        moveTowards(z2, 0.8, -1.6, 'ZOMBIE_RUN', dt);
        ctx.once('s13growl', () => ctx.audio.growl(92));
        ctx.cam.glideTo(3.4, 2.2, 6.4, 0, 1.3, 0.5, 44, 2.5, dt);
      } else {
        if (gate) gate.position.x = damp(gate.position.x, 0, 7.5, dt);
        ctx.once('s13slam', () => {
          ctx.audio.doorSlam();
          ctx.cam.addShake(0.28);
        });
        moveTowards(thao, -0.1, 2.8, 'WALK', dt);
        moveTowards(linh, 0.1, 2.1, 'WALK', dt);
        faceDirection(thao, linh.root.position.x, linh.root.position.z, dt);
        faceDirection(linh, thao.root.position.x, thao.root.position.z, dt);
        faceDirection(minh, thao.root.position.x, thao.root.position.z, dt);
        faceDirection(nam, thao.root.position.x, thao.root.position.z, dt);
        setPose(z1, 'PUSH_DOOR', 'angry');
        setPose(z2, 'PUSH_DOOR', 'angry');
        if (t > 635) {
          setPose(minh, 'PHONE_LOOK', 'determined');
          setPose(thao, 'TABLET_USE', 'fear', minh.root.position);
          ctx.once('s13ping', () => ctx.audio.phonePing());
        } else {
          setPose(thao, 'IDLE', 'sad', linh.root.position);
          setPose(linh, 'IDLE', 'sad', thao.root.position);
        }
        faceDirection(civ1, 0, 0, dt);
        faceDirection(crowd3, 0, 0, dt);
        ctx.cam.glideTo(2.4, 1.85, 6.2, -0.2, 1.25, 2.5, 42, 2.2, dt);
      }
    },
  },

  // =========================================================================
  // SCENE 14: CORE DATA VAULT & ANTIDOTE SYNTHESIS (650 - 700s)
  // =========================================================================
  {
    id: 14,
    part: 3,
    partLabel: 'PHẦN 3: HẦM DỮ LIỆU & KHU CÁCH LY',
    title: 'CẢNH 14 • HẦM DỮ LIỆU GỐC Z-CORE',
    location: 'Hầm Dữ Liệu Gốc Z-Core • Tầng Ngầm B2',
    start: 650,
    end: 700,
    envId: 's14',
    ambience: 'lab',
    subs: [
      [652, 658, 'Bác sĩ Thảo', 'Cắm dữ liệu Z-00 vào máy chủ đi Minh! Chỉ có lõi này mới tổng hợp được huyết thanh!'],
      [659, 666, 'Minh', 'Đã nạp xong! Toàn bộ mã nguồn biến dị từ Tháp B đang đồng bộ!'],
      [668, 675, 'Linh', 'Nhìn kìa chị Thảo! Kháng thể ổn định 100% — chúng ta làm được Antidote rồi!'],
      [677, 684, 'Nam', 'Nhưng khoan... nhìn trên màn hình truy cập kìa! Ai vừa đánh cắp tọa độ hầm?!'],
      [685, 692, 'Bác sĩ Thảo', 'Là Đặc vụ CCTV! Hắn dùng trạm chuyển tiếp Khu Cách Ly để dụ tụi em ra lộ diện!'],
      [693, 699.5, 'Minh', 'Báo động rồi! Hắn đang chặn thang máy lên mặt đất — chạy ngay tới Thang Hàng H-2!'],
    ],
    onEnter(ctx: DirectorContext) {
      hideAllCast(ctx.cast);
      showChars(ctx.cast, [
        ['thao', -0.9, -4.1, Math.PI],
        ['linh', 0.9, -4.1, Math.PI],
        ['minh', 0.0, -3.5, Math.PI],
        ['nam', 2.4, -1.8, -Math.PI / 2],
      ]);
      ctx.cast.thao.props.tablet && (ctx.cast.thao.props.tablet.visible = true);
      ctx.cast.minh.props.phone && (ctx.cast.minh.props.phone.visible = true);
      ctx.cast.nam.props.crowbar && (ctx.cast.nam.props.crowbar.visible = true);

      setPose(ctx.cast.thao, 'TABLET_USE', 'determined');
      setPose(ctx.cast.minh, 'PHONE_LOOK', 'determined');
      ctx.cam.cutTo(-3.2, 2.3, 2.2, 0, 1.5, -4.2, 46);
    },
    onUpdate(ctx: DirectorContext, t: number, dt: number) {
      const { thao, linh, minh, nam } = ctx.cast;
      const stepCb = (h: boolean) => ctx.audio.step(h);

      if (t < 668) {
        faceDirection(thao, 0, -5.2, dt);
        faceDirection(linh, 0, -5.2, dt);
        faceDirection(minh, 0, -5.2, dt);
        setPose(thao, 'TABLET_USE', 'determined');
        setPose(linh, 'IDLE', 'determined', new THREE.Vector3(0, 1.5, -5.2));
        setPose(nam, 'IDLE', 'determined', new THREE.Vector3(0, 1.3, 6));
        ctx.cam.glideTo(3.2, 2.1, 1.2, 0, 1.5, -4.5, 42, 2.4, dt);
      } else if (t < 683) {
        if (thao.props.antidote) thao.props.antidote.visible = true;
        moveTowards(thao, -0.6, -2.5, 'WALK', dt, stepCb);
        faceDirection(minh, thao.root.position.x, thao.root.position.z, dt);
        faceDirection(linh, thao.root.position.x, thao.root.position.z, dt);
        setPose(thao, 'IDLE', 'determined', new THREE.Vector3(0, 1.4, -1.2));
        ctx.once('s14ping', () => ctx.audio.phonePing());
        ctx.cam.glideTo(1.8, 1.8, 1.6, 0, 1.4, -2.6, 38, 2.4, dt);
      } else {
        ctx.once('s14siren', () => {
          ctx.audio.siren(0.45);
          ctx.cam.addShake(0.22);
        });
        moveTowards(nam, 1.1, -3.2, 'RUN', dt, stepCb);
        faceDirection(thao, 0, -6.0, dt);
        faceDirection(minh, 0, -6.0, dt);
        faceDirection(linh, 0, -6.0, dt);
        setPose(nam, 'IDLE', 'fear', new THREE.Vector3(0, 2.0, -6.2));
        setPose(minh, 'IDLE', 'angry', new THREE.Vector3(0, 2.0, -6.2));
        if (t > 693) {
          moveTowards(minh, 0.2, 4.5, 'RUN', dt, stepCb);
          moveTowards(thao, -0.8, 4.2, 'RUN', dt, stepCb);
          moveTowards(linh, 0.8, 4.0, 'RUN', dt, stepCb);
          moveTowards(nam, 1.5, 3.8, 'RUN', dt, stepCb);
        }
        ctx.cam.glideTo(-3.4, 2.2, 4.5, 0, 1.5, -2.5, 48, 2.8, dt);
      }
    },
  },

  // =========================================================================
  // SCENE 15: FREIGHT ELEVATOR AMBUSH & AGENT BETRAYAL (700 - 755s)
  // =========================================================================
  {
    id: 15,
    part: 3,
    partLabel: 'PHẦN 3: HẦM DỮ LIỆU & KHU CÁCH LY',
    title: 'CẢNH 15 • CẠM BẪY ĐẶC VỤ CCTV',
    location: 'Sảnh Chuyển Tiếp • Thang Máy Tải H-2',
    start: 700,
    end: 755,
    envId: 's15',
    ambience: 'panic',
    subs: [
      [702, 709, 'Đặc vụ CCTV', 'Dừng lại hết! Đưa ống huyết thanh Antidote và điện thoại đây!'],
      [710, 717, 'Minh', 'Chính ông đã gài bẫy tụi tôi ở Tháp B và gửi tin nhắn dụ tôi tới Khu Cách Ly!'],
      [718, 725, 'Đặc vụ CCTV', 'Thông minh lắm nhóc. Toàn bộ vụ Z-00 phải bị xóa sạch trước khi bình minh lên!'],
      [726, 733, 'Nam', 'Đừng hòng! Chị Thảo, bấm mở van thông gió số 2 mau!!'],
      [735, 742, 'Bác sĩ Thảo', 'Xả cửa thông gió! Vào thang máy tải H-2 mau lên!!'],
      [744, 754, 'Linh', 'Cửa thang đóng rồi! Lên thẳng mặt đất Khu Cách Ly!!'],
    ],
    onEnter(ctx: DirectorContext) {
      hideAllCast(ctx.cast);
      showChars(ctx.cast, [
        ['minh', -0.8, 4.2, Math.PI],
        ['nam', 0.9, 4.4, Math.PI],
        ['linh', -0.2, 5.2, Math.PI],
        ['thao', 0.8, 5.4, Math.PI],
        ['agent', 0.0, -2.2, 0],
        ['z1', -6.2, 0.5, Math.PI / 2],
        ['z2', -6.4, 1.4, Math.PI / 2],
      ]);
      ctx.cast.agent.props.pistol && (ctx.cast.agent.props.pistol.visible = true);
      ctx.cast.minh.props.pistol && (ctx.cast.minh.props.pistol.visible = true);
      ctx.cast.nam.props.crowbar && (ctx.cast.nam.props.crowbar.visible = true);
      ctx.cast.thao.props.antidote && (ctx.cast.thao.props.antidote.visible = true);
      ctx.cast.z1.root.visible = false;
      ctx.cast.z2.root.visible = false;

      if (ctx.env.props.s15Lift) ctx.env.props.s15Lift.position.y = 0;
      if (ctx.env.props.s15LiftGate) ctx.env.props.s15LiftGate.position.x = -3.8;

      setPose(ctx.cast.agent, 'SHOOT', 'angry', new THREE.Vector3(0, 1.4, 4.5));
      ctx.cam.cutTo(3.4, 2.2, 7.6, 0, 1.35, -1.5, 45);
    },
    onUpdate(ctx: DirectorContext, t: number, dt: number) {
      const { minh, nam, linh, thao, agent, z1, z2 } = ctx.cast;
      const stepCb = (h: boolean) => ctx.audio.step(h);
      const lift = ctx.env.props.s15Lift as THREE.Object3D | undefined;
      const gate = ctx.env.props.s15LiftGate as THREE.Object3D | undefined;

      if (t < 726) {
        moveTowards(minh, -0.9, 1.8, 'WALK', dt, stepCb);
        moveTowards(nam, 1.0, 2.0, 'WALK', dt, stepCb);
        moveTowards(linh, -0.3, 2.8, 'WALK', dt, stepCb);
        moveTowards(thao, 0.7, 3.0, 'WALK', dt, stepCb);
        setPose(agent, 'SHOOT', 'angry', minh.root.position);
        setPose(minh, 'SHOOT', 'determined', agent.root.position);
        ctx.cam.glideTo(-3.2, 2.0, 4.2, 0, 1.4, -1.0, 42, 2.2, dt);
      } else if (t < 737) {
        ctx.once('s15shot', () => {
          ctx.audio.gunshot();
          if (minh.props.muzzle) minh.props.muzzle.intensity = 6;
          ctx.cam.addShake(0.32);
        });
        if (t > 728 && minh.props.muzzle) minh.props.muzzle.intensity = 0;

        setPose(nam, 'CROWBAR_SWING', 'angry', agent.root.position);
        moveTowards(nam, 0.8, 0.2, 'RUN', dt, stepCb);
        z1.root.visible = true;
        z2.root.visible = true;
        moveTowards(z1, -0.4, -1.6, 'ZOMBIE_RUN', dt);
        moveTowards(z2, 0.2, -1.2, 'ZOMBIE_RUN', dt);
        ctx.once('s15z', () => ctx.audio.growl(88));
        faceDirection(agent, z1.root.position.x, z1.root.position.z, dt);
        ctx.cam.glideTo(3.8, 2.2, 2.5, -0.8, 1.3, -1.2, 46, 2.8, dt);
      } else {
        setPose(agent, 'FALL', 'fear');
        moveTowards(z1, agent.root.position.x, agent.root.position.z + 0.5, 'ZOMBIE_WALK', dt);
        moveTowards(z2, agent.root.position.x + 0.4, agent.root.position.z, 'ZOMBIE_WALK', dt);

        moveTowards(minh, -1.0, -5.8, 'RUN', dt, stepCb);
        moveTowards(nam, 1.0, -5.8, 'RUN', dt, stepCb);
        moveTowards(linh, -0.2, -6.2, 'RUN', dt, stepCb);
        moveTowards(thao, 0.6, -6.2, 'RUN', dt, stepCb);

        if (t > 744) {
          if (gate) gate.position.x = damp(gate.position.x, 0, 7.0, dt);
          ctx.once('s15gate', () => ctx.audio.doorSlam());
          if (lift && t > 747) {
            const liftUp = (t - 747) * 0.45;
            lift.position.y = liftUp;
            minh.root.position.y = liftUp;
            nam.root.position.y = liftUp;
            linh.root.position.y = liftUp;
            thao.root.position.y = liftUp;
          }
        }
        ctx.cam.glideTo(2.4, 2.3, -0.8, 0, 1.6, -5.8, 46, 2.6, dt);
      }
    },
  },

  // =========================================================================
  // SCENE 16: BREACHED MILITARY QUARANTINE YARD (755 - 805s)
  // =========================================================================
  {
    id: 16,
    part: 3,
    partLabel: 'PHẦN 3: HẦM DỮ LIỆU & KHU CÁCH LY',
    title: 'CẢNH 16 • KHU CÁCH LY THẤT THỦ',
    location: 'Sân Khu Cách Ly Quân Sự • Cổng Bắc',
    start: 755,
    end: 805,
    envId: 's16',
    ambience: 'panic',
    subs: [
      [757, 764, 'Người dân', 'Báo động! Cổng Bắc Khu Cách Ly bị xuyên thủng rồi — rút lên sân bay mau!'],
      [765, 772, 'Bác sĩ Thảo', 'Trực thăng sơ tán H-01 đang chờ ở tầng thượng phía Đông Nam!'],
      [774, 781, 'Minh', 'Coi chừng!! Là Đối tượng Z-00 — nó đã đuổi kịp tới đây rồi!'],
      [783, 790, 'Nam', 'Chặn sóng âm của nó lại!! Linh, giữ chắc ống Antidote chạy lên cầu thang đi!'],
      [792, 799, 'Linh', 'Minh, Nam, chị Thảo!! Nhanh lên, cầu thang thép ở ngay phía trước!'],
      [800, 804.5, 'Minh', 'Tôi bọc hậu! Tất cả leo lên sân đáp H-01 ngay!!'],
    ],
    onEnter(ctx: DirectorContext) {
      hideAllCast(ctx.cast);
      showChars(ctx.cast, [
        ['minh', -1.8, 5.8, Math.PI],
        ['nam', -0.4, 6.2, Math.PI],
        ['linh', 1.2, 6.5, Math.PI],
        ['thao', 2.2, 6.0, Math.PI],
        ['crowd1', -4.2, -2.5, 0],
        ['crowd5', 4.0, -3.0, 0],
        ['z00', 0.0, -13.5, 0],
        ['z1', -2.4, -12.0, 0],
        ['z2', 2.4, -12.0, 0],
        ['z3', 0.0, -15.5, 0],
      ]);
      ctx.cast.minh.props.pistol && (ctx.cast.minh.props.pistol.visible = true);
      ctx.cast.nam.props.crowbar && (ctx.cast.nam.props.crowbar.visible = true);
      ctx.cast.linh.props.antidote && (ctx.cast.linh.props.antidote.visible = true);

      if (ctx.env.props.s16Gate) ctx.env.props.s16Gate.position.x = 4.6;
      ctx.cam.cutTo(0.0, 3.8, 12.5, 0, 1.4, -4.0, 50);
    },
    onUpdate(ctx: DirectorContext, t: number, dt: number) {
      const { minh, nam, linh, thao, crowd1, crowd5, z00, z1, z2, z3 } = ctx.cast;
      const stepCb = (h: boolean) => ctx.audio.step(h);

      moveTowards(crowd1, -8.5, 5.5, 'RUN', dt);
      moveTowards(crowd5, 9.5, 5.0, 'RUN', dt);

      if (t < 776) {
        moveTowards(minh, -1.2, 1.2, 'RUN', dt, stepCb);
        moveTowards(nam, 0.2, 1.5, 'RUN', dt, stepCb);
        moveTowards(thao, 2.2, 3.0, 'RUN', dt, stepCb);
        moveTowards(linh, 3.2, 4.2, 'RUN', dt, stepCb);
        moveTowards(z00, 0.0, -5.5, 'ZOMBIE_RUN', dt);
        moveTowards(z1, -2.0, -4.2, 'ZOMBIE_RUN', dt);
        moveTowards(z2, 2.0, -4.2, 'ZOMBIE_RUN', dt);
        moveTowards(z3, -0.5, -6.8, 'ZOMBIE_WALK', dt);
        ctx.once('s16siren', () => ctx.audio.siren(0.65));
        ctx.cam.glideTo(-5.5, 3.2, 7.8, 0, 1.5, -2.5, 48, 2.4, dt);
      } else if (t < 792) {
        z00.anim.sonicActive = true;
        ctx.once('s16sonic', () => {
          ctx.audio.sonicPulse();
          ctx.cam.addShake(0.45);
        });
        faceDirection(z00, minh.root.position.x, minh.root.position.z, dt);
        setPose(z00, 'ZOMBIE_IDLE', 'angry', minh.root.position);
        setPose(minh, 'SHOOT', 'determined', z00.root.position);
        setPose(nam, 'CROUCH', 'fear', z00.root.position);
        moveTowards(z1, -1.4, 0.2, 'ZOMBIE_RUN', dt);
        moveTowards(z2, 1.2, 0.4, 'ZOMBIE_RUN', dt);
        moveTowards(linh, 5.4, 8.2, 'RUN', dt, stepCb);
        moveTowards(thao, 4.8, 7.6, 'RUN', dt, stepCb);
        ctx.cam.glideTo(4.6, 2.5, 4.2, 0, 1.4, -2.8, 46, 2.6, dt);
      } else {
        z00.anim.sonicActive = false;
        ctx.once('s16shot', () => {
          ctx.audio.gunshot();
          if (minh.props.muzzle) minh.props.muzzle.intensity = 6;
        });
        if (t > 794 && minh.props.muzzle) minh.props.muzzle.intensity = 0;

        moveTowards(minh, 5.2, 8.8, 'RUN', dt, stepCb);
        moveTowards(nam, 5.6, 8.2, 'RUN', dt, stepCb);
        moveTowards(linh, 5.4, 10.5, 'RUN', dt, stepCb);
        moveTowards(thao, 5.4, 9.8, 'RUN', dt, stepCb);
        moveTowards(z00, 3.6, 4.5, 'ZOMBIE_RUN', dt);
        ctx.cam.glideTo(1.5, 2.6, 11.8, 4.8, 1.8, 7.5, 46, 2.8, dt);
      }
    },
  },

  // =========================================================================
  // SCENE 17: HELIPAD H-01 FINAL SHOWDOWN & LIFTOFF (805 - 855s)
  // =========================================================================
  {
    id: 17,
    part: 3,
    partLabel: 'PHẦN 3: HẦM DỮ LIỆU & KHU CÁCH LY',
    title: 'CẢNH 17 • SÂN ĐÁP TRỰC THĂNG H-01',
    location: 'Sân Đáp Trực Thăng H-01 • Đỉnh Tháp Cách Ly',
    start: 805,
    end: 855,
    envId: 's17',
    ambience: 'rooftop',
    subs: [
      [807, 814, 'Bác sĩ Thảo', 'Trực thăng đang tăng tua máy! Linh, lên khoang trước bảo vệ hộp Antidote đi!'],
      [816, 823, 'Minh', 'Nó leo lên sân đáp rồi!! Z-00 đứng ngay sát mấy thùng nhiên liệu kia!'],
      [825, 832, 'Nam', 'Bắn nổ mấy thùng xăng đó đi Minh! Nhanh lên trước khi nó phát sóng âm!!'],
      [834, 841, 'Minh', 'Giữ chặt!! PHÁT NÀY ĐỂ TRẢ CHO ÔNG HÙNG!!'],
      [843, 849, 'Linh', 'Nổ tung rồi!! Nam, Minh, nắm tay em kéo lên khoang mau!!'],
      [850, 854.5, 'Bác sĩ Thảo', 'Cất cánh toàn lực!! Chúng ta thoát khỏi khu cách ly rồi!!'],
    ],
    onEnter(ctx: DirectorContext) {
      hideAllCast(ctx.cast);
      showChars(ctx.cast, [
        ['linh', 1.4, 0.8, 0],
        ['thao', 1.8, 1.5, 0],
        ['minh', -1.2, 2.5, 0],
        ['nam', 0.4, 2.8, 0],
        ['z00', -2.0, 6.8, Math.PI],
        ['z1', -0.4, 7.4, Math.PI],
        ['z2', 1.6, 7.5, Math.PI],
      ]);
      ctx.cast.minh.props.pistol && (ctx.cast.minh.props.pistol.visible = true);
      ctx.cast.nam.props.crowbar && (ctx.cast.nam.props.crowbar.visible = true);
      ctx.cast.linh.props.antidote && (ctx.cast.linh.props.antidote.visible = true);

      if (ctx.env.props.s17Heli) {
        ctx.env.props.s17Heli.position.set(0, 0, -2.5);
        ctx.env.props.s17Heli.rotation.set(0, 0.28, 0);
      }
      if (ctx.env.props.s17Barrels) ctx.env.props.s17Barrels.visible = true;
      if (ctx.env.props.s17Blast) {
        ctx.env.props.s17Blast.visible = false;
        ctx.env.props.s17Blast.scale.setScalar(0.1);
      }

      ctx.cam.cutTo(6.5, 3.2, 6.8, -0.5, 1.6, 0.0, 48);
    },
    onUpdate(ctx: DirectorContext, t: number, dt: number) {
      const { minh, nam, linh, thao, z00, z1, z2 } = ctx.cast;
      const stepCb = (h: boolean) => ctx.audio.step(h);
      const heli = ctx.env.props.s17Heli as THREE.Object3D | undefined;
      const blast = ctx.env.props.s17Blast as THREE.Mesh | undefined;
      const barrels = ctx.env.props.s17Barrels as THREE.Object3D | undefined;

      if (t < 824) {
        moveTowards(linh, 0.3, -1.6, 'RUN', dt, stepCb);
        moveTowards(thao, 0.9, -1.2, 'RUN', dt, stepCb);
        moveTowards(z00, -2.6, 4.8, 'ZOMBIE_RUN', dt);
        moveTowards(z1, -0.8, 5.2, 'ZOMBIE_RUN', dt);
        moveTowards(z2, 1.4, 5.5, 'ZOMBIE_RUN', dt);
        setPose(minh, 'SHOOT', 'determined', z00.root.position);
        setPose(nam, 'IDLE', 'angry', z1.root.position);
        ctx.cam.glideTo(-5.8, 2.8, 7.2, -0.5, 1.5, 1.2, 46, 2.4, dt);
      } else if (t < 835) {
        z00.anim.sonicActive = true;
        ctx.once('s17sonic', () => {
          ctx.audio.sonicPulse();
          ctx.cam.addShake(0.45);
        });
        setPose(z00, 'ZOMBIE_IDLE', 'angry', minh.root.position);
        setPose(nam, 'CROUCH', 'fear', z00.root.position);
        setPose(minh, 'SHOOT', 'angry', new THREE.Vector3(-3.2, 0.8, 5.2));
        ctx.cam.glideTo(4.2, 2.2, 6.2, -2.2, 1.2, 4.6, 42, 2.6, dt);
      } else if (t < 845) {
        z00.anim.sonicActive = false;
        ctx.once('s17boom', () => {
          ctx.audio.gunshot();
          ctx.audio.crash();
          ctx.audio.firePurge();
          if (minh.props.muzzle) minh.props.muzzle.intensity = 7;
          ctx.cam.addShake(0.75);
        });
        if (t > 837 && minh.props.muzzle) minh.props.muzzle.intensity = 0;
        if (barrels && t > 836) barrels.visible = false;
        if (blast) {
          blast.visible = true;
          const p = Math.min(1, (t - 835.5) / 3.5);
          blast.scale.setScalar(0.3 + p * 2.4);
          (blast.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.88 * (1 - p * 0.75));
        }
        setPose(z00, 'FALL', 'fear');
        setPose(z1, 'FALL', 'fear');
        setPose(z2, 'FALL', 'fear');
        moveTowards(minh, -0.2, -1.6, 'RUN', dt, stepCb);
        moveTowards(nam, 0.5, -1.5, 'RUN', dt, stepCb);
        ctx.cam.glideTo(6.4, 3.6, 5.5, -1.0, 1.8, 1.5, 48, 2.8, dt);
      } else {
        if (blast) blast.visible = false;
        const liftProgress = Math.min(1, (t - 845) / 10);
        const climbY = liftProgress * liftProgress * 6.5;
        const fwdZ = -liftProgress * 4.5;
        if (heli) {
          heli.position.set(0, climbY, -2.5 + fwdZ);
          heli.rotation.x = liftProgress * 0.14;
        }
        [minh, nam, linh, thao].forEach((c, idx) => {
          c.root.position.set((idx - 1.5) * 0.55, climbY + 0.35, -2.2 + fwdZ);
          setPose(c, 'CROUCH', 'determined');
        });
        ctx.cam.glideTo(8.5, 3.8 + climbY * 0.4, 6.2, 0, 2.2 + climbY * 0.7, -2.5 + fwdZ, 50, 2.4, dt);
      }
    },
  },

  // =========================================================================
  // SCENE 18: DAWN OVER THE CITY & ANTIDOTE BROADCAST (855 - 900s)
  // =========================================================================
  {
    id: 18,
    part: 3,
    partLabel: 'PHẦN 3: HẦM DỮ LIỆU & KHU CÁCH LY',
    title: 'CẢNH 18 • BÌNH MINH ĐỎ',
    location: 'Khoang Trực Thăng Cứu Hộ H-01 • Bầu Trời Thành Phố',
    start: 855,
    end: 900,
    envId: 's18',
    ambience: 'dawn',
    subs: [
      [857, 864, 'Bác sĩ Thảo', 'Tín hiệu giải mã Antidote đang được phát tới mọi hầm trú ẩn trên toàn thành phố!'],
      [866, 873, 'Linh', 'Tất cả 14 trạm tiếp sóng đều đã xác nhận nhận được công thức huyết thanh rồi!'],
      [875, 882, 'Nam', 'Chà... tối qua Minh chỉ định xuống siêu thị mua chút đồ ăn khuya thôi mà!'],
      [883, 890, 'Minh', 'Cuộc chiến chưa kết thúc đâu. Đối tượng Z-00 vẫn còn sống ở dưới kia...'],
      [891, 899, 'Hệ thống', 'KẾT THÚC PHẦN 3 • ĐÓN XEM PHẦN 4: BÌNH MINH ĐỎ'],
    ],
    onEnter(ctx: DirectorContext) {
      hideAllCast(ctx.cast);
      showChars(ctx.cast, [
        ['thao', -0.9, -1.2, 0],
        ['linh', 0.1, -1.3, 0],
        ['nam', -1.2, 0.2, Math.PI / 2],
        ['minh', 1.1, 0.4, Math.PI * 0.35],
      ]);
      ctx.cast.thao.props.antidote && (ctx.cast.thao.props.antidote.visible = true);
      ctx.cast.linh.props.tablet && (ctx.cast.linh.props.tablet.visible = true);
      ctx.cast.minh.props.radio && (ctx.cast.minh.props.radio.visible = true);

      setPose(ctx.cast.thao, 'IDLE', 'determined', new THREE.Vector3(-0.4, 1.4, -2.2));
      setPose(ctx.cast.linh, 'TABLET_USE', 'determined');
      setPose(ctx.cast.nam, 'IDLE', 'neutral', ctx.cast.minh.root.position);
      setPose(ctx.cast.minh, 'IDLE', 'determined', new THREE.Vector3(6, 0.8, 2));

      ctx.cam.cutTo(4.2, 1.65, 2.2, -0.3, 1.15, -0.8, 44);
    },
    onUpdate(ctx: DirectorContext, t: number, dt: number) {
      const { thao, linh, nam, minh } = ctx.cast;
      if (t < 874) {
        faceDirection(thao, -0.4, -2.4, dt);
        faceDirection(linh, -0.4, -2.4, dt);
        setPose(linh, 'TABLET_USE', 'determined');
        ctx.once('s18ping', () => ctx.audio.phonePing());
        ctx.cam.glideTo(3.6, 1.55, 0.6, -0.4, 1.25, -1.6, 40, 1.8, dt);
      } else if (t < 888) {
        faceDirection(thao, minh.root.position.x, minh.root.position.z, dt);
        faceDirection(linh, minh.root.position.x, minh.root.position.z, dt);
        faceDirection(nam, minh.root.position.x, minh.root.position.z, dt);
        faceDirection(minh, 4.5, 1.5, dt);
        setPose(minh, 'IDLE', 'determined', new THREE.Vector3(8, -1.0, 2));
        ctx.cam.glideTo(4.8, 1.45, 2.8, 0.2, 1.15, -0.2, 42, 1.8, dt);
      } else {
        ctx.cam.glideTo(6.8, 2.4, 4.6, -0.2, 0.9, -0.4, 48, 1.5, dt);
      }
    },
  },
];
