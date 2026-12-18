import * as THREE from 'three';

function makeCanvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function renderPart1Cover(renderer: THREE.WebGLRenderer): string {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101d36);
  scene.fog = new THREE.FogExp2(0x162847, 0.024);

  const cam = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 80);
  cam.position.set(4.8, 2.35, 7.2);
  cam.lookAt(-0.4, 1.15, -1.8);

  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x3b4963, 1.35);
  const key = new THREE.DirectionalLight(0xf1f5f9, 2.25);
  key.position.set(6, 10, 5);
  const siren = new THREE.PointLight(0xef4444, 5.2, 18, 1.0);
  siren.position.set(-2.6, 2.1, -1.2);
  const shopGlow = new THREE.PointLight(0x38bdf8, 4.2, 16, 1.0);
  shopGlow.position.set(3.2, 2.3, -2.5);
  const warmGlow = new THREE.PointLight(0xf59e0b, 3.8, 14, 1.0);
  warmGlow.position.set(-0.2, 1.5, 1.4);
  scene.add(hemi, key, siren, shopGlow, warmGlow);

  const meshes: THREE.Object3D[] = [];
  const track = <T extends THREE.Object3D>(o: T) => {
    meshes.push(o);
    scene.add(o);
    return o;
  };

  // Rain-slicked asphalt boulevard & curb
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.2 });
  const road = track(new THREE.Mesh(new THREE.BoxGeometry(26, 0.2, 18), roadMat));
  road.position.set(0, -0.1, -2);

  // Crosswalk stripes
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.7 });
  for (let i = -2; i <= 2; i++) {
    const st = track(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.02, 0.32), stripeMat));
    st.position.set(0.3, 0.015, -0.8 + i * 0.68);
  }

  // City tower silhouette with mixed dark/lit windows
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78 });
  const litMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 1.4 });
  const darkWinMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.4 });
  [-5.2, 0.2, 5.4].forEach((bx, bi) => {
    const h = 7.5 + (bi % 2) * 2.2;
    const b = track(new THREE.Mesh(new THREE.BoxGeometry(3.8, h, 3.2), towerMat));
    b.position.set(bx, h / 2, -8.5);
    for (let fy = 1.4; fy < h - 0.6; fy += 1.25) {
      for (let wx = -1.1; wx <= 1.1; wx += 1.1) {
        const isLit = (Math.round(fy * 2) + bi + (wx > 0 ? 1 : 0)) % 3 === 0;
        const win = track(new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.65), isLit ? litMat : darkWinMat));
        win.position.set(bx + wx, fy, -6.88);
      }
    }
  });

  // Ministop corner storefront glow
  const storeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
  const store = track(new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.8, 3.0), storeMat));
  store.position.set(3.5, 1.4, -3.5);
  const fasciaTex = makeCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#1e3a8a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, h - 10, w, 10);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MINISTOP', w / 2, 40);
  });
  const fascia = track(
    new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.68), new THREE.MeshBasicMaterial({ map: fasciaTex }))
  );
  fascia.position.set(3.5, 2.52, -1.98);
  const storeGlass = track(
    new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 1.8, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.1, metalness: 0.25, transparent: true, opacity: 0.48 })
    )
  );
  storeGlass.position.set(3.5, 1.05, -2.02);

  // Ambulance with red roof strobe
  const amb = track(new THREE.Group());
  amb.add(
    new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.25, 1.25), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3 })),
    (() => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.2, 1.28), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
      m.position.y = -0.15;
      return m;
    })(),
    (() => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.14, 0.64),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 3.0 })
      );
      m.position.set(0.3, 0.68, 0);
      return m;
    })()
  );
  amb.position.set(-2.6, 0.72, -1.4);
  amb.rotation.y = 0.28;

  // Clay survivor silhouette looking back toward chaos
  const claySkin = new THREE.MeshStandardMaterial({ color: 0xd6a683, roughness: 0.85 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.82 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88 });
  const hero = track(new THREE.Group());
  const legs = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.55, 6, 10), pantsMat);
  legs.position.set(-0.1, 0.45, 0);
  const legsR = legs.clone();
  legsR.position.x = 0.1;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.42, 6, 12), jacketMat);
  torso.position.set(0, 1.05, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 14), claySkin);
  head.position.set(0, 1.54, 0);
  hero.add(legs, legsR, torso, head);
  hero.position.set(1.2, 0, 1.8);
  hero.rotation.y = -0.45;

  // Crescent Moon
  const moon = track(new THREE.Mesh(new THREE.SphereGeometry(1.1, 18, 16), new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })));
  moon.position.set(-5.8, 6.2, -18);

  renderer.render(scene, cam);
  const url = renderer.domElement.toDataURL('image/jpeg', 0.92);

  scene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.geometry.dispose();
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      mats.forEach((mt) => {
        if ((mt as THREE.MeshBasicMaterial).map) (mt as THREE.MeshBasicMaterial).map!.dispose();
        mt.dispose();
      });
    }
  });
  return url;
}

function renderPart2Cover(renderer: THREE.WebGLRenderer): string {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1a30);
  scene.fog = new THREE.FogExp2(0x132645, 0.024);

  const cam = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 80);
  cam.position.set(-4.2, 2.2, 6.8);
  cam.lookAt(0.4, 1.3, -2.5);

  const hemi = new THREE.HemisphereLight(0xbae6fd, 0x334155, 1.3);
  const key = new THREE.DirectionalLight(0xe0f2fe, 2.1);
  key.position.set(-4, 9, 5);
  const cyanGlow = new THREE.PointLight(0x0ea5e9, 5.0, 18, 1.0);
  cyanGlow.position.set(-2.5, 2.0, -2.2);
  const fireGlow = new THREE.PointLight(0xf97316, 5.2, 18, 1.0);
  fireGlow.position.set(3.2, 1.8, -3.2);
  scene.add(hemi, key, cyanGlow, fireGlow);

  // Dark lab floor & steel skybridge walkway
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.3 });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(24, 0.2, 20), floorMat);
  floor.position.set(0, -0.1, -3);
  scene.add(floor);

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.38, metalness: 0.68 });
  // Skybridge truss ribs receding toward the center
  for (let z = 3; z >= -9; z -= 2.4) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 0.14), steelMat);
    beam.position.set(0.3, 3.1, z);
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.1, 0.14), steelMat);
    postL.position.set(-1.9, 1.55, z);
    const postR = postL.clone();
    postR.position.x = 2.5;
    scene.add(beam, postL, postR);
  }

  // Illuminated Cyan Bio-Lab Cryo Pod on left
  const podGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.65, 2.7, 20),
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.9,
      roughness: 0.12,
      metalness: 0.15,
      transparent: true,
      opacity: 0.55,
    })
  );
  podGlass.position.set(-2.6, 1.5, -2.2);
  const podCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 14),
    new THREE.MeshBasicMaterial({ color: 0xbae6fd })
  );
  podCore.position.set(-2.6, 1.5, -2.2);
  const podCap = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.24, 24), steelMat);
  podCap.position.set(-2.6, 2.9, -2.2);
  const podBase = podCap.clone();
  podBase.position.y = 0.12;
  scene.add(podGlass, podCore, podCap, podBase);

  // Orange thermal airlock glow door on right
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.0, 0.3), steelMat);
  doorFrame.position.set(3.2, 1.5, -4.6);
  const fireCore = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 2.4),
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.82 })
  );
  fireCore.position.set(3.2, 1.35, -4.44);
  scene.add(doorFrame, fireCore);

  // Z-00 silhouette with glowing crimson cybernetic visor
  const zMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.72 });
  const zTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.48, 6, 12), zMat);
  zTorso.position.set(0.3, 1.15, -1.6);
  const zHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 14), zMat);
  zHead.position.set(0.3, 1.66, -1.6);
  const zVisor = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.055, 0.08),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  zVisor.position.set(0.26, 1.68, -1.46);
  scene.add(zTorso, zHead, zVisor);

  // Foreground Z-LAB HUD plate
  const labTex = makeCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#071426';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Z-00 • SKYBRIDGE', w / 2, 42);
  });
  const labSign = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.44), new THREE.MeshBasicMaterial({ map: labTex }));
  labSign.position.set(0.25, 2.65, -1.35);
  scene.add(labSign);

  renderer.render(scene, cam);
  const url = renderer.domElement.toDataURL('image/jpeg', 0.92);

  scene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.geometry.dispose();
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      mats.forEach((mt) => {
        if ((mt as THREE.MeshBasicMaterial).map) (mt as THREE.MeshBasicMaterial).map!.dispose();
        mt.dispose();
      });
    }
  });
  return url;
}

function renderPart3Cover(renderer: THREE.WebGLRenderer): string {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1f1926);
  scene.fog = new THREE.FogExp2(0x3b241d, 0.018);

  const cam = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 80);
  cam.position.set(4.8, 2.3, 6.2);
  cam.lookAt(-0.2, 1.35, -1.8);

  const hemi = new THREE.HemisphereLight(0xfde68a, 0x334155, 1.38);
  const key = new THREE.DirectionalLight(0xfef3c7, 2.3);
  key.position.set(6, 9, 5);
  const tealGlow = new THREE.PointLight(0x14b8a6, 5.2, 18, 1.0);
  tealGlow.position.set(-2.5, 2.0, 0.8);
  const sunGlow = new THREE.PointLight(0xf97316, 4.8, 20, 1.0);
  sunGlow.position.set(4.2, 3.0, -5.0);
  scene.add(hemi, key, tealGlow, sunGlow);

  // Helipad concrete deck + painted H ring
  const padMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72, metalness: 0.15 });
  const pad = new THREE.Mesh(new THREE.BoxGeometry(24, 0.25, 22), padMat);
  pad.position.set(0, -0.125, -2);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 2.88, 40),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0.4, 0.015, -1.8);
  scene.add(pad, ring);

  // Dawn Sun disc on horizon
  const sun = new THREE.Mesh(new THREE.SphereGeometry(2.8, 20, 16), new THREE.MeshBasicMaterial({ color: 0xfdba74 }));
  sun.position.set(-5.5, 4.2, -26);
  scene.add(sun);

  // Rescue Helicopter silhouette on helipad
  const heli = new THREE.Group();
  const hBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.28, metalness: 0.45 });
  const hStripeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.35 });
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.35, 3.3), hBodyMat);
  cabin.position.set(0, 1.05, 0);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.2, 3.25), hStripeMat);
  stripe.position.set(0, 0.75, 0);
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.8, 1.0),
    new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.6 })
  );
  glass.position.set(0, 1.1, 1.8);
  const rotor = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.05, 0.22), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
  rotor.position.set(0, 2.0, 0);
  rotor.rotation.y = 0.55;
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.42, 3.0), hBodyMat);
  tail.position.set(0, 1.2, -2.6);
  heli.add(cabin, stripe, glass, rotor, tail);
  heli.position.set(0.5, 0, -2.0);
  heli.rotation.y = 0.48;
  scene.add(heli);

  // Glowing Teal Antidote Cryo-Core cylinder on left foreground
  const pod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 2.0, 24),
    new THREE.MeshStandardMaterial({
      color: 0x14b8a6,
      emissive: 0x2dd4bf,
      emissiveIntensity: 1.05,
      roughness: 0.12,
      metalness: 0.15,
      transparent: true,
      opacity: 0.65,
    })
  );
  pod.position.set(-2.5, 1.05, 0.8);
  const coreBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.8, 16), new THREE.MeshBasicMaterial({ color: 0x99f6e4 }));
  coreBeam.position.set(-2.5, 1.05, 0.8);
  scene.add(pod, coreBeam);

  // Foreground H-01 Rescue Sign Plate
  const signTex = makeCanvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#042f2e';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#14b8a6';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#5eead4';
    ctx.font = 'bold 26px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Z-CORE • H-01', w / 2, 42);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.44), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(-1.3, 2.45, 0.5);
  sign.rotation.y = 0.35;
  scene.add(sign);

  renderer.render(scene, cam);
  const url = renderer.domElement.toDataURL('image/jpeg', 0.92);

  scene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.geometry.dispose();
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      mats.forEach((mt) => {
        if ((mt as THREE.MeshBasicMaterial).map) (mt as THREE.MeshBasicMaterial).map!.dispose();
        mt.dispose();
      });
    }
  });
  return url;
}

/**
 * Generates real-time 3D WebGL cover thumbnails for the 3-Part YouTube Playlist Menu
 * without calling any AI image generator or allocating persistent GPU state.
 */
export function generatePlaylistCovers(): { part1: string; part2: string; part3: string } {
  try {
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'default',
    });
    renderer.setSize(512, 288, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.4;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const part1 = renderPart1Cover(renderer);
    const part2 = renderPart2Cover(renderer);
    const part3 = renderPart3Cover(renderer);

    renderer.dispose();
    return { part1, part2, part3 };
  } catch {
    return { part1: '', part2: '', part3: '' };
  }
}

export async function generatePlaylistCoversAsync(
  yieldFn: () => Promise<void>,
  onCover?: (part: 'part1' | 'part2' | 'part3', dataUrl: string) => void
): Promise<{ part1: string; part2: string; part3: string }> {
  try {
    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'default',
    });
    renderer.setSize(384, 216, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.4;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    await yieldFn();

    const part1 = renderPart1Cover(renderer);
    onCover?.('part1', part1);
    await yieldFn();

    const part2 = renderPart2Cover(renderer);
    onCover?.('part2', part2);
    await yieldFn();

    const part3 = renderPart3Cover(renderer);
    onCover?.('part3', part3);
    await yieldFn();

    renderer.dispose();
    return { part1, part2, part3 };
  } catch {
    return { part1: '', part2: '', part3: '' };
  }
}

