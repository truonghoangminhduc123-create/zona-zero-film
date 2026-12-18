import * as THREE from 'three';

function finishTex(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Authentic MINISTOP 24/7 convenience store fascia banner (blue/yellow/pink brand identity + services).
 */
export function makeMinistopFasciaTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  // Clean dark navy & crisp white architectural sign housing
  ctx.fillStyle = '#071b38';
  ctx.fillRect(0, 0, c.width, c.height);

  // Classic Ministop top blue & yellow-pink-green tri-stripe
  ctx.fillStyle = '#0055a5';
  ctx.fillRect(0, 0, c.width, 28);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(0, 28, c.width, 14);
  ctx.fillStyle = '#ec4899';
  ctx.fillRect(0, 42, c.width, 7);

  // Subtle glossy gradient body
  const grad = ctx.createLinearGradient(0, 50, 0, 192);
  grad.addColorStop(0, '#0a254d');
  grad.addColorStop(1, '#06152e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 49, c.width, 143);

  // Left circular MINISTOP house/cone emblem
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(108, 120, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#fbbf24';
  ctx.stroke();

  // Stylized M / Soft-serve house icon inside emblem
  ctx.fillStyle = '#0055a5';
  ctx.beginPath();
  ctx.moveTo(78, 114);
  ctx.lineTo(108, 84);
  ctx.lineTo(138, 114);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ec4899';
  ctx.fillRect(86, 116, 44, 28);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(96, 124, 24, 20);

  // Bold MINISTOP wordmark
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 66px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('MINISTOP', 184, 114);

  // Yellow "24/7" pill badge + Vietnamese subtitle
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.roundRect(548, 76, 110, 46, 8);
  ctx.fill();
  ctx.fillStyle = '#071b38';
  ctx.font = '900 28px Inter, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('24/7', 603, 100);

  ctx.fillStyle = '#93c5fd';
  ctx.font = '700 20px Inter, system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CỬA HÀNG TIỆN LỢI • FAST FOOD & CAFE', 188, 158);

  // Right side quick service icons (Hot Food, Cold Drinks, ATM)
  const badges = [
    { x: 700, label: 'HOT FOOD', bg: '#dc2626' },
    { x: 808, label: 'COFFEE', bg: '#b45309' },
    { x: 916, label: 'OPEN 24H', bg: '#0284c7' },
  ];
  badges.forEach((b) => {
    ctx.fillStyle = b.bg;
    ctx.beginPath();
    ctx.roundRect(b.x, 78, 92, 68, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 15px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + 46, 112);
  });

  return finishTex(c);
}

/**
 * Ministop glass door decal & promo strip
 */
export function makeMinistopPromoPosterTexture(title: string, price: string, accent: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 384);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 256, 86);
  ctx.fillStyle = '#0055a5';
  ctx.fillRect(0, 344, 256, 40);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 26px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MINISTOP', 128, 34);
  ctx.font = '700 18px Inter, sans-serif';
  ctx.fillText('ƯU ĐÃI HÔM NAY', 128, 66);

  // Product circle art
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(128, 178, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(128, 178, 42, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 22px Inter, sans-serif';
  ctx.fillText(title, 128, 272);

  ctx.fillStyle = '#dc2626';
  ctx.font = '900 32px Inter, sans-serif';
  ctx.fillText(price, 128, 316);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 14px Inter, sans-serif';
  ctx.fillText('MỞ CỬA 24/7 • THANH TOÁN QR', 128, 369);

  return finishTex(c);
}

/**
 * POS Cash Register Touchscreen GUI
 */
export function makePosScreenTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 320);

  // Header bar
  ctx.fillStyle = '#0055a5';
  ctx.fillRect(0, 0, 512, 38);
  ctx.fillStyle = '#fbbf24';
  ctx.font = '800 16px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MINISTOP POS v4.2  •  QUẦY 01', 14, 24);
  ctx.fillStyle = '#e2e8f0';
  ctx.textAlign = 'right';
  ctx.fillText('22:41', 496, 24);

  // Left receipt column
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(10, 48, 210, 260);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 13px monospace';
  ctx.textAlign = 'left';
  const lines = [
    '01. Cà phê sữa đá   22.000đ',
    '02. Bánh bao xá xíu 18.000đ',
    '03. Nước suối 500ml 10.000đ',
    '04. Mì ly hải sản   15.000đ',
  ];
  lines.forEach((l, i) => {
    ctx.fillStyle = i % 2 ? '#cbd5e1' : '#f8fafc';
    ctx.fillText(l, 18, 76 + i * 28);
  });
  ctx.fillStyle = '#22c55e';
  ctx.font = '900 20px monospace';
  ctx.fillText('TỔNG: 65.000 VNĐ', 18, 286);

  // Right product quick-buttons grid
  const cols = ['#2563eb', '#dc2626', '#d97706', '#059669', '#7c3aed', '#0284c7'];
  const labels = ['ĐỒ UỐNG', 'BÁNH BAO', 'XÚC XÍCH', 'CÀ PHÊ', 'KEM TƯƠI', 'THANH TOÁN'];
  for (let i = 0; i < 6; i++) {
    const gx = 232 + (i % 2) * 134;
    const gy = 48 + Math.floor(i / 2) * 88;
    ctx.fillStyle = cols[i];
    ctx.beginPath();
    ctx.roundRect(gx, gy, 126, 78, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 14px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(labels[i], gx + 63, gy + 44);
  }

  return finishTex(c);
}

/**
 * Multi-feed realistic CCTV Surveillance Screen GUI (for Guard Room s4 & Command Room s9)
 */
export function makeCctvScreenTexture(variant: 'guard' | 'command'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 420;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#050b12';
  ctx.fillRect(0, 0, 768, 420);

  // Top surveillance bar
  ctx.fillStyle = '#0d1b2a';
  ctx.fillRect(0, 0, 768, 42);
  ctx.fillStyle = variant === 'command' ? '#38bdf8' : '#22c55e';
  ctx.font = '800 18px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(
    variant === 'command'
      ? 'HỆ THỐNG GIÁM SÁT THÁP B  •  CHẾ ĐỘ KHẨN CẤP'
      : 'PHÒNG BẢO VỆ CỔNG CHÍNH  •  TRỰC CAM 24/7',
    18,
    27
  );
  ctx.fillStyle = '#ef4444';
  ctx.textAlign = 'right';
  ctx.fillText('● REC  03:14:22', 748, 27);

  // 4 CCTV split quadrants
  const cams = [
    { x: 14, y: 54, w: 362, h: 168, label: 'CAM-01 • SẢNH CHÍNH', alert: variant === 'command' },
    { x: 392, y: 54, w: 362, h: 168, label: 'CAM-02 • TẦNG HẦM B1', alert: false },
    { x: 14, y: 236, w: 362, h: 168, label: 'CAM-03 • CẦU NỐI A-B', alert: false },
    { x: 392, y: 236, w: 362, h: 168, label: 'CAM-04 • LỐI Z-LAB', alert: variant === 'command' },
  ];

  cams.forEach((cam, idx) => {
    ctx.fillStyle = cam.alert ? '#180d14' : '#0a1622';
    ctx.fillRect(cam.x, cam.y, cam.w, cam.h);

    // Subtle scanlines
    ctx.fillStyle = 'rgba(148, 163, 184, 0.06)';
    for (let sy = cam.y + 6; sy < cam.y + cam.h; sy += 8) {
      ctx.fillRect(cam.x, sy, cam.w, 2);
    }

    // Simulated camera scene silhouette inside quadrant
    ctx.strokeStyle = cam.alert ? '#f43f5e' : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(cam.x + 1, cam.y + 1, cam.w - 2, cam.h - 2);

    // Architectural perspective lines inside feed
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.beginPath();
    ctx.moveTo(cam.x + 20, cam.y + cam.h - 15);
    ctx.lineTo(cam.x + 95, cam.y + 70);
    ctx.lineTo(cam.x + cam.w - 95, cam.y + 70);
    ctx.lineTo(cam.x + cam.w - 20, cam.y + cam.h - 15);
    ctx.stroke();

    if (cam.alert && idx === 0) {
      // Agent silhouette box on CAM-01
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(cam.x + 152, cam.y + 62, 54, 86);
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('PHÁT HIỆN ĐẶC VỤ!', cam.x + 14, cam.y + 150);
    } else if (cam.alert) {
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('CẢNH BÁO CHUYỂN ĐỘNG', cam.x + 14, cam.y + 150);
    }

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(cam.label, cam.x + 12, cam.y + 24);
  });

  return finishTex(c);
}

/**
 * Z-LAB Scientific Diagnostic / Bio-Containment Monitor GUI
 */
export function makeLabMonitorTexture(title: string, accent = '#38bdf8'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#040b14';
  ctx.fillRect(0, 0, 512, 320);

  // Subtle scientific grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < 512; gx += 32) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, 320);
    ctx.stroke();
  }
  for (let gy = 0; gy < 320; gy += 32) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(512, gy);
    ctx.stroke();
  }

  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 36);
  ctx.fillStyle = '#020617';
  ctx.font = '900 17px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(title, 14, 24);

  // Bio wave graph
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 24; x < 310; x += 6) {
    const y = 130 + Math.sin(x * 0.08) * 32 + Math.cos(x * 0.21) * 14;
    if (x === 24) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Status bars on right
  const stats = [
    ['ÁP SUẤT BUỒNG', '98.4 kPa', 0.82, '#22c55e'],
    ['TẦN SỐ SÓNG ÂM', '19.4 Hz', 0.91, '#ef4444'],
    ['ĐỘ ỔN ĐỊNH GEN', '14.2 %', 0.28, '#f59e0b'],
  ] as const;

  stats.forEach(([lbl, val, pct, col], i) => {
    const y = 64 + i * 68;
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`${lbl}: ${val}`, 328, y);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(328, y + 10, 162, 14);
    ctx.fillStyle = col;
    ctx.fillRect(328, y + 10, Math.round(162 * pct), 14);
  });

  ctx.fillStyle = '#f87171';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('MẪU Z-00: TRẠNG THÁI THỨC TỈNH • MỨC ĐỘ BÁO ĐỘNG ĐỎ', 24, 290);

  return finishTex(c);
}

/**
 * Police / Guard Duty Board & Building Directory GUI
 */
export function makeWallBoardTexture(mode: 'police' | 'lobby'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  if (mode === 'police') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 640, 384);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 624, 368);

    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(14, 14, 612, 64);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 24px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TRẠM AN NINH & CẢNH SÁT KHU VỰC A', 320, 48);

    // Mini floorplan schematic
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 106, 260, 220);
    ctx.strokeRect(86, 138, 120, 90);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(165, 195, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#93c5fd';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SƠ ĐỒ CỬA CUỐN & BẬC THANG', 46, 350);

    // Duty roster
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 18px Inter, sans-serif';
    ctx.fillText('CA TRỰC ĐÊM:', 336, 128);
    const items = [
      '• Chỉ huy: Thượng úy Hùng',
      '• Kênh bộ đàm: UHF 462.5',
      '• Cửa cuốn thép: TỰ ĐỘNG',
      '• Khoảng cách hầm B1: 12m',
      '• Tình trạng: BÁO ĐỘNG ĐỎ',
    ];
    ctx.font = '600 16px Inter, sans-serif';
    items.forEach((txt, i) => {
      ctx.fillStyle = i === 4 ? '#f87171' : '#cbd5e1';
      ctx.fillText(txt, 336, 168 + i * 36);
    });
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 640, 384);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 5;
    ctx.strokeRect(8, 8, 624, 368);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(14, 14, 612, 62);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 24px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CHUNG CƯ SUNRISE • SƠ ĐỒ TÒA NHÀ', 320, 48);

    const floors = [
      ['TẦNG B1', 'Hầm để xe & Lối cứu thương'],
      ['TẦNG G', 'Sảnh lễ tân • Hòm thư • Bảo vệ'],
      ['TẦNG 1–8', 'Căn hộ dân cư (Tháp A)'],
      ['SÂN THƯỢNG', 'Cầu nối sang Tháp B & Z-LAB'],
    ];
    floors.forEach(([fl, desc], i) => {
      const y = 104 + i * 64;
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(36, y, 130, 46, 6);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.font = '800 18px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(fl, 101, y + 29);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 19px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(desc, 186, y + 29);
    });
  }

  return finishTex(c);
}

/**
 * High-contrast architectural safety / metro / directional signage
 */
export function makeArchitecturalSignTexture(
  title: string,
  sub: string,
  bg: string,
  fg: string,
  accent: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 502, 134);

  ctx.fillStyle = fg;
  ctx.font = '900 34px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, sub ? 54 : 72, 468);

  if (sub) {
    ctx.fillStyle = accent;
    ctx.font = '700 20px Inter, sans-serif';
    ctx.fillText(sub, 256, 104, 468);
  }

  return finishTex(c);
}

/**
 * Framed wall posters for Minh's gaming bedroom
 */
export function makeBedroomPosterTexture(style: 'minecraft' | 'city'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 360;
  const ctx = c.getContext('2d')!;

  if (style === 'minecraft') {
    // Pixel-art sky + grass blocks + Creeper graphic
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, 0, 256, 240);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(0, 220, 256, 36);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, 256, 256, 104);

    // Creeper face graphic
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(68, 72, 120, 120);
    ctx.fillStyle = '#052e16';
    ctx.fillRect(88, 96, 28, 28);
    ctx.fillRect(140, 96, 28, 28);
    ctx.fillRect(114, 124, 28, 22);
    ctx.fillRect(98, 140, 18, 34);
    ctx.fillRect(140, 140, 18, 34);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('MINECRAFT', 128, 316);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, 360);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(1, '#312e81');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 360);
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(128, 140, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#020617';
    [24, 62, 112, 168, 206].forEach((bx, i) => {
      const h = 90 + (i % 3) * 35;
      ctx.fillRect(bx, 360 - h, 28, h);
    });
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '800 18px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NEO TOKYO 2029', 128, 42);
  }

  return finishTex(c);
}

/**
 * Realistic clock face texture
 */
export function makeClockFaceTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 10;
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(128 + Math.sin(ang) * 90, 128 - Math.cos(ang) * 90);
    ctx.lineTo(128 + Math.sin(ang) * 108, 128 - Math.cos(ang) * 108);
    ctx.lineWidth = i % 3 === 0 ? 6 : 3;
    ctx.stroke();
  }
  // 22:15 hands
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(86, 94);
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(202, 128);
  ctx.lineWidth = 5;
  ctx.stroke();
  return finishTex(c);
}

/**
 * Commercial street shopfront fascia signs: CAFE, BAKERY, SUPERMARKET
 */
export function makeShopFasciaTexture(kind: 'CAFE' | 'BAKERY' | 'SUPERMARKET'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 176;
  const ctx = c.getContext('2d')!;

  if (kind === 'CAFE') {
    const grad = ctx.createLinearGradient(0, 0, 768, 176);
    grad.addColorStop(0, '#1c120c');
    grad.addColorStop(1, '#3b2314');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 768, 176);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 752, 160);

    // Coffee bean emblem
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(88, 88, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1c120c';
    ctx.beginPath();
    ctx.ellipse(88, 88, 22, 32, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(82, 60);
    ctx.quadraticCurveTo(96, 88, 92, 116);
    ctx.stroke();

    ctx.fillStyle = '#fef3c7';
    ctx.font = '900 50px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('LUNA COFFEE ROASTERY', 156, 74);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 21px Inter, system-ui, sans-serif';
    ctx.fillText('ESPRESSO • COLD BREW • OPEN 06:30 – 23:30', 158, 126);
  } else if (kind === 'BAKERY') {
    const grad = ctx.createLinearGradient(0, 0, 768, 176);
    grad.addColorStop(0, '#451a03');
    grad.addColorStop(1, '#78350f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 768, 176);
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 752, 160);

    // Croissant badge
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(88, 88, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.ellipse(88, 88, 28, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fffbeb';
    ctx.font = '900 48px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('TIỆM BÁNH AURELIA', 156, 74);
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 21px Inter, system-ui, sans-serif';
    ctx.fillText('CROISSANT BƠ PHÁP • BÁNH MÌ NÓNG MỖI NGÀY', 158, 126);
  } else {
    ctx.fillStyle = '#064e3b';
    ctx.fillRect(0, 0, 768, 176);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(0, 0, 768, 24);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(0, 24, 768, 10);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(40, 54, 92, 92, 16);
    ctx.fill();
    ctx.fillStyle = '#059669';
    ctx.font = '900 46px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FM', 86, 102);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 48px Inter, system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SIÊU THỊ FRESH MART', 156, 86);
    ctx.fillStyle = '#a7f3d0';
    ctx.font = '700 21px Inter, system-ui, sans-serif';
    ctx.fillText('THỰC PHẨM SẠCH • ĐỒ GIA DỤNG • MỞ CỬA 24H', 158, 134);
  }

  return finishTex(c);
}

/**
 * Large illuminated roadside graphic billboard
 */
export function makeBillboardTexture(variant: 0 | 1 = 0): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  if (variant === 0) {
    const g = ctx.createLinearGradient(0, 0, 768, 384);
    g.addColorStop(0, '#0f172a');
    g.addColorStop(0.55, '#1e3a8a');
    g.addColorStop(1, '#0c4a6e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 768, 384);

    // Graphic stylized neon wave + emblem
    ctx.fillStyle = 'rgba(56,189,248,0.22)';
    ctx.beginPath();
    ctx.arc(610, 192, 135, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 22px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SUNRISE CITY • KHU ĐÔ THỊ THÔNG MINH', 48, 86);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px Inter, sans-serif';
    ctx.fillText('METRO TUYẾN SỐ 4', 48, 166);
    ctx.fillStyle = '#93c5fd';
    ctx.font = '700 28px Inter, sans-serif';
    ctx.fillText('KẾT NỐI TRUNG TÂM CHỈ 12 PHÚT', 48, 232);

    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.roundRect(48, 276, 250, 58, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CHUNG CƯ SUNRISE', 173, 313);
  } else {
    const g = ctx.createLinearGradient(0, 0, 768, 384);
    g.addColorStop(0, '#2a1205');
    g.addColorStop(1, '#7c2d12');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 768, 384);

    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 24px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ƯU ĐÃI ĐẶC BIỆT CUỐI TUẦN', 48, 92);
    ctx.fillStyle = '#fffbeb';
    ctx.font = '900 56px Inter, sans-serif';
    ctx.fillText('FRESH MART & CAFE', 48, 174);
    ctx.fillStyle = '#fed7aa';
    ctx.font = '700 28px Inter, sans-serif';
    ctx.fillText('GIẢM 25% COMBO SÁNG & BÁNH NÓNG', 48, 240);
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.roundRect(48, 282, 230, 56, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MỞ CỬA 24/7', 163, 318);
  }

  return finishTex(c);
}

/**
 * Illuminated apartment lobby address plate
 */
export function makeApartmentSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 144;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 640, 144);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 628, 132);

  ctx.fillStyle = '#fde68a';
  ctx.font = '900 38px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CHUNG CƯ SUNRISE • THÁP A', 320, 54);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '700 20px Inter, sans-serif';
  ctx.fillText('SẢNH CHÍNH • SỐ 18 ĐẠI LỘ BÌNH MINH', 320, 104);
  return finishTex(c);
}

/**
 * Blue/White Crosswalk road sign texture
 */
export function makePedestrianSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 12;
  ctx.strokeRect(10, 10, 236, 236);

  // White triangle + stylized walking person & zebra bars
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(128, 38);
  ctx.lineTo(216, 204);
  ctx.lineTo(40, 204);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(128, 108, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(120, 124, 16, 40);
  ctx.fillRect(92, 184, 20, 10);
  ctx.fillRect(120, 184, 20, 10);
  ctx.fillRect(148, 184, 20, 10);
  return finishTex(c);
}

/**
 * Part 3 Core Vault & Antidote Decryption Monitor
 */
export function makeVaultDecryptionTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 360;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#030b14';
  ctx.fillRect(0, 0, 640, 360);

  ctx.strokeStyle = 'rgba(20, 184, 166, 0.16)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < 640; gx += 32) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, 360);
    ctx.stroke();
  }
  for (let gy = 0; gy < 360; gy += 32) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(640, gy);
    ctx.stroke();
  }

  ctx.fillStyle = '#0f766e';
  ctx.fillRect(0, 0, 640, 44);
  ctx.fillStyle = '#ecfeff';
  ctx.font = '900 18px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('HẦM DỮ LIỆU GỐC Z-CORE  •  GIẢI MÃ HUYẾT THANH', 16, 28);

  // Double-helix waveform
  for (let x = 24; x < 380; x += 10) {
    const y1 = 156 + Math.sin(x * 0.055) * 44;
    const y2 = 156 - Math.sin(x * 0.055) * 44;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y1);
    ctx.lineTo(x, y2);
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(x, y1, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2dd4bf';
    ctx.beginPath();
    ctx.arc(x, y2, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Right decryption panel
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(402, 64, 218, 224);
  ctx.strokeStyle = '#14b8a6';
  ctx.lineWidth = 2;
  ctx.strokeRect(402, 64, 218, 224);

  ctx.fillStyle = '#5eead4';
  ctx.font = '800 14px monospace';
  ctx.fillText('MẪU Z-00 GỐC:', 418, 94);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 13px monospace';
  ctx.fillText('• ĐỒNG BỘ GEN: 100%', 418, 126);
  ctx.fillText('• KHÁNG THỂ: ỔN ĐỊNH', 418, 152);
  ctx.fillText('• SÓNG ÂM: KHỬ NHIỄU', 418, 178);

  ctx.fillStyle = '#ef4444';
  ctx.font = '800 13px monospace';
  ctx.fillText('CẢNH BÁO: TRUY CẬP LẠ!', 418, 222);
  ctx.fillStyle = '#fca5a5';
  ctx.fillText('NGUỒN: ĐẶC VỤ CCTV', 418, 246);

  ctx.fillStyle = '#22c55e';
  ctx.fillRect(24, 304, 596, 26);
  ctx.fillStyle = '#022c22';
  ctx.font = '900 15px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TRẠNG THÁI ANTIDOTE: ĐÃ TỔNG HỢP THÀNH CÔNG • SẴN SÀNG PHÁT TÁN', 322, 322);

  return finishTex(c);
}

/**
 * Part 3 Helicopter Avionics & Broadcast HUD Screen
 */
export function makeHeliAvionicsTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#04120e';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 248);

  // Artificial horizon
  ctx.fillStyle = '#0c4a6e';
  ctx.fillRect(24, 32, 160, 84);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(24, 116, 160, 84);
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(44, 116);
  ctx.lineTo(164, 116);
  ctx.stroke();

  // Radar ring
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(286, 116, 68, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(286, 116, 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(286, 116, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fde047';
  ctx.font = '900 15px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('H-01 RESCUE', 376, 56);
  ctx.fillStyle = '#34d399';
  ctx.font = '700 13px monospace';
  ctx.fillText('ALT: 340m', 376, 90);
  ctx.fillText('SPD: 185 km/h', 376, 116);
  ctx.fillText('RPM: 100%', 376, 142);

  ctx.fillStyle = '#065f46';
  ctx.fillRect(24, 212, 464, 28);
  ctx.fillStyle = '#a7f3d0';
  ctx.font = '800 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ĐANG PHÁT TÍN HIỆU ANTIDOTE TOÀN THÀNH PHỐ', 256, 231);

  return finishTex(c);
}


