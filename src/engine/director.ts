import * as THREE from 'three';
import { CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { updateCharacter } from './animation';
import { SoundEngine } from './audio';
import { CinemaCamera } from './camera';
import { CAST_PRESETS, createCastAsync } from './characters';
import { EnvironmentManager } from './environments';
import { formatDownloadStatus, formatScenePartsLoaded } from './loadingProgress';
import { generatePlaylistCoversAsync } from './menuCovers';
import { applyTextureAnisotropy, makeAOBlob, makeEnvMap } from './pbrMaterials';
import { CinematicPostFX } from './postFx';
import { detectRuntimeCapabilities, type RuntimeTier, selectGraphicsConfig } from './runtimeTier';
import { findSceneAtTime, fmtTime } from './timelineUtils';
import type { CastMap, DirectorContext, SceneDefinition } from './types';
import { SCENES_P1 } from '../scenes/scenesP1';
import { SCENES_P2 } from '../scenes/scenesP2';
import { SCENES_P3 } from '../scenes/scenesP3';

const SPEAKER_COLORS: Record<string, string> = {
  Minh: '#60a5fa',
  Nam: '#fbbf24',
  Linh: '#2dd4bf',
  'Ông Hùng': '#34d399',
  'Bác sĩ Thảo': '#f472b6',
  'Đặc vụ CCTV': '#94a3b8',
  Radio: '#f87171',
  'Hệ thống': '#f87171',
  'Nhân viên y tế': '#38bdf8',
  'Người dân': '#cbd5e1',
};

interface DirectorUI {
  startOverlay: HTMLElement;
  fadeCurtain: HTMLElement;
  scenePartsLabel: HTMLElement;
  downloadCurtain: HTMLElement;
  downloadStatusLabel: HTMLElement;
  downloadProgressFill: HTMLElement;
  playlistCards: NodeListOf<HTMLButtonElement>;
  btnPrevSc: HTMLButtonElement;
  btnPlayPause: HTMLButtonElement;
  btnNextSc: HTMLButtonElement;
  slider: HTMLInputElement;
  timeReadout: HTMLElement;
  btnSpeed: HTMLButtonElement;
  btnPlaylist: HTMLButtonElement;
  btnBones: HTMLButtonElement;
  btnScenes: HTMLButtonElement;
  sceneDrawer: HTMLElement;
  btnSub: HTMLButtonElement;
  btnAudio: HTMLButtonElement;
  btnFs: HTMLButtonElement;
  hudPart: HTMLElement;
  hudScene: HTMLElement;
  banner: HTMLElement;
  bannerPart: HTMLElement;
  bannerTitle: HTMLElement;
  bannerLoc: HTMLElement;
  subBox: HTMLElement;
  subPill: HTMLElement;
}

interface UnifiedRenderer {
  shadowMap: {
    enabled: boolean;
    type: THREE.ShadowMapType;
    autoUpdate: boolean;
    needsUpdate: boolean;
  };
  toneMapping: THREE.ToneMapping;
  toneMappingExposure: number;
  outputColorSpace: string;
  setClearColor: (color: THREE.ColorRepresentation, alpha?: number) => void;
  setPixelRatio: (value: number) => void;
  setSize: (width: number, height: number, updateStyle?: boolean) => void;
  render: (scene: THREE.Scene, camera: THREE.Camera) => void;
  compile?: (scene: THREE.Object3D, camera: THREE.Camera, targetScene?: THREE.Scene | null) => Set<THREE.Material>;
  compileAsync?: (scene: THREE.Scene, camera: THREE.Camera, targetScene?: THREE.Scene | null) => Promise<unknown>;
  getMaxAnisotropy?: () => number;
  capabilities?: { getMaxAnisotropy?: () => number };
  dispose: () => void;
}

interface WebGPUBundle {
  renderer: UnifiedRenderer;
}

async function tryCreateWebGPUBundle(canvas: HTMLCanvasElement): Promise<WebGPUBundle | null> {
  try {
    const webgpuMod = await import('three/webgpu');

    const wgpuRenderer = new webgpuMod.WebGPURenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    await wgpuRenderer.init();

    return {
      renderer: wgpuRenderer as unknown as UnifiedRenderer,
    };
  } catch {
    return null;
  }
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = (probe.getContext('webgl2') || probe.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererInfo = String(gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(rendererInfo);
  } catch {
    return false;
  }
}

export class FilmDirector implements DirectorContext {
  public stage: HTMLElement;
  public canvas: HTMLCanvasElement;
  public cssLayer: HTMLElement;
  public renderer: UnifiedRenderer;
  public cssRenderer: CSS3DRenderer;
  public scene: THREE.Scene;
  public cam: CinemaCamera;
  public audio: SoundEngine;
  public env: EnvironmentManager;
  public cast: CastMap;
  public scenes: SceneDefinition[];
  public duration = 900;
  public currentTime = 0;
  public playing = false;
  public speed = 1.0;
  public subEnabled = true;
  public currentScene: SceneDefinition | null = null;
  public onceFlags = new Set<string>();
  public bannerTimer = 0;
  public hideControlsTimer = 0;
  public lastFrameTs = performance.now();
  public bonesVisible = false;
  public readonly runtimeTier: RuntimeTier;

  private ui: DirectorUI;
  private isSoftwareGl = false;
  private disposed = false;
  private ready = false;
  private transitioning = false;
  private transitionToken = 0;
  private rafId: number | null = null;
  private timerId: number | null = null;
  private scrubDebounceId: number | null = null;
  private afterDrawToken = 0;
  private resizeObserver: ResizeObserver | null = null;
  private postFx: CinematicPostFX | null = null;
  private pmrem: THREE.PMREMGenerator | null = null;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private envTex: THREE.CanvasTexture | null = null;
  private shadowFrameCounter = 0;
  private lastSubKey = '__init__';
  private lastSubEnabled = true;
  private lastSliderVal = '';
  private lastTimeText = '';
  private lastHudSceneId = -1;
  private maxAniso = 4;
  private cleanupListeners: Array<() => void> = [];

  static async create(stageEl: HTMLElement): Promise<FilmDirector> {
    const caps = await detectRuntimeCapabilities();
    let tier: RuntimeTier = caps.tier;
    let wgpuBundle: WebGPUBundle | null = null;

    if (tier === 'webgpu') {
      const canvasEl = stageEl.querySelector('#gl-canvas') as HTMLCanvasElement | null;
      if (canvasEl) {
        wgpuBundle = await tryCreateWebGPUBundle(canvasEl);
      }
      if (!wgpuBundle) {
        // Replace canvas in case a partial WebGPU probe claimed its context
        if (canvasEl && canvasEl.parentElement) {
          const fresh = document.createElement('canvas');
          fresh.id = 'gl-canvas';
          fresh.dataset.testid = 'gl-canvas';
          canvasEl.replaceWith(fresh);
        }
        tier = 'webgl';
      }
    }

    const director = new FilmDirector(stageEl, tier, wgpuBundle);
    void director.initializeAsync();
    return director;
  }

  constructor(stageEl: HTMLElement, tier: RuntimeTier = 'webgl', wgpuBundle: WebGPUBundle | null = null) {
    this.stage = stageEl;
    this.canvas = stageEl.querySelector('#gl-canvas') as HTMLCanvasElement;
    this.cssLayer = stageEl.querySelector('#css3d-layer') as HTMLElement;
    this.runtimeTier = tier;
    this.stage.dataset.renderTier = tier;

    if (tier === 'webgpu' && wgpuBundle) {
      this.renderer = wgpuBundle.renderer;
      this.isSoftwareGl = false;
    } else {
      this.isSoftwareGl = detectSoftwareWebGL();
      const glRenderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: !this.isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
      this.renderer = glRenderer as unknown as UnifiedRenderer;
    }

    const gfx = selectGraphicsConfig(this.runtimeTier, this.isSoftwareGl);

    this.renderer.setClearColor(0x000000, 1);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMappingExposure = 1.14;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = !this.isSoftwareGl;

    this.cssRenderer = new CSS3DRenderer();
    this.cssRenderer.domElement.style.position = 'absolute';
    this.cssRenderer.domElement.style.inset = '0';
    this.cssRenderer.domElement.style.pointerEvents = 'none';
    if (this.cssLayer) {
      this.cssLayer.innerHTML = '';
      this.cssLayer.appendChild(this.cssRenderer.domElement);
    }

    this.scene = new THREE.Scene();
    this.scene.environmentIntensity = 0.95;

    this.cam = new CinemaCamera();
    this.audio = new SoundEngine();
    this.env = new EnvironmentManager(this.scene, gfx.shadowMapSize, true);

    // Filmic post-processing chain (bloom, halation, grade, grain, vignette) on hardware WebGL.
    if (this.runtimeTier === 'webgl' && !this.isSoftwareGl) {
      try {
        this.postFx = new CinematicPostFX(
          this.renderer as unknown as THREE.WebGLRenderer,
          this.scene,
          this.cam.camera
        );
      } catch (err) {
        console.warn('PostFX unavailable, using direct render:', err);
        this.postFx = null;
      }
    }
    this.cast = {} as CastMap;

    const maxAniso =
      this.renderer.getMaxAnisotropy?.() ??
      this.renderer.capabilities?.getMaxAnisotropy?.() ??
      4;
    this.maxAniso = Math.min(4, maxAniso);

    this.scenes = [...SCENES_P1, ...SCENES_P2, ...SCENES_P3];
    this.ui = this._queryUI();
    this._bindUI();
    this._setupResize(gfx.maxDpr);
    this._syncStageState();
  }

  public async initializeAsync(): Promise<void> {
    if (this.disposed) return;

    const dlStart = performance.now();
    this.stage.dataset.loadingPhase = 'downloading';
    this.ui.downloadCurtain.classList.add('active');
    this.ui.downloadStatusLabel.textContent = formatDownloadStatus('downloading');
    this.ui.downloadProgressFill.style.width = '8%';

    // Allow browser to paint the black < Downloading Film > curtain before generating resources
    await this._yieldFrame();
    if (this.disposed) return;

    const eqEnv = makeEnvMap();
    if (this.runtimeTier === 'webgpu' || this.isSoftwareGl) {
      eqEnv.mapping = THREE.EquirectangularReflectionMapping;
      this.envTex = eqEnv;
      this.scene.environment = eqEnv;
    } else {
      const glRenderer = this.renderer as unknown as THREE.WebGLRenderer;
      this.pmrem = new THREE.PMREMGenerator(glRenderer);
      this.pmrem.compileEquirectangularShader();
      this.envRT = this.pmrem.fromEquirectangular(eqEnv);
      eqEnv.dispose();
      this.scene.environment = this.envRT.texture;
    }
    this.ui.downloadProgressFill.style.width = '18%';
    await this._yieldFrame();
    if (this.disposed) return;

    await this.env.initTexturesAsync(
      (step, total) => {
        if (this.disposed) return;
        this.ui.downloadProgressFill.style.width = `${18 + Math.round((step / total) * 22)}%`;
      },
      () => this._yieldFrame()
    );
    if (this.disposed) return;

    // Keep < Downloading Film > readable briefly before switching to < Loading Parts xx/xxx >
    const dlElapsed = performance.now() - dlStart;
    if (dlElapsed < 220) {
      await new Promise((r) => window.setTimeout(r, 220 - dlElapsed));
    }
    if (this.disposed) return;

    // Phase 2: < Loading Parts xx/xxx > across characters + 3D covers
    this.stage.dataset.loadingPhase = 'loading_parts';
    const partsPerChar = 12;
    const partsPerCover = 12;
    const totalStartupParts = CAST_PRESETS.length * partsPerChar + 3 * partsPerCover;
    let loadedStartupParts = 0;

    this.ui.downloadStatusLabel.textContent = formatDownloadStatus('loading_parts', 0, totalStartupParts);
    this.ui.downloadProgressFill.style.width = '40%';
    await this._yieldFrame();
    if (this.disposed) return;

    this.cast = await createCastAsync(
      makeAOBlob,
      (rig, idx) => {
        if (this.disposed) return;
        applyTextureAnisotropy(rig.root, this.maxAniso);
        this.scene.add(rig.root);
        loadedStartupParts = idx * partsPerChar;
        this.ui.downloadStatusLabel.textContent = formatDownloadStatus(
          'loading_parts',
          loadedStartupParts,
          totalStartupParts
        );
        this.ui.downloadProgressFill.style.width = `${40 + Math.round((loadedStartupParts / totalStartupParts) * 58)}%`;
      },
      () => this._yieldFrame()
    );
    if (this.disposed) return;

    let coverIdx = 0;
    await generatePlaylistCoversAsync(
      () => this._yieldFrame(),
      (partKey, dataUrl) => {
        if (this.disposed) return;
        this.ui.playlistCards.forEach((card) => {
          const cardKey = card.dataset.part === '3' ? 'part3' : card.dataset.part === '2' ? 'part2' : 'part1';
          if (cardKey === partKey) {
            const img = card.querySelector('.playlist-thumb') as HTMLImageElement | null;
            if (img && dataUrl) img.src = dataUrl;
          }
        });
        coverIdx++;
        loadedStartupParts = CAST_PRESETS.length * partsPerChar + coverIdx * partsPerCover;
        this.ui.downloadStatusLabel.textContent = formatDownloadStatus(
          'loading_parts',
          loadedStartupParts,
          totalStartupParts
        );
        this.ui.downloadProgressFill.style.width = `${40 + Math.round((loadedStartupParts / totalStartupParts) * 58)}%`;
      }
    );
    if (this.disposed) return;

    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';
    const seekSec = parseFloat(params.get('t') || '');
    const forcePause = params.get('pause') === '1';

    if (autostart || !Number.isNaN(seekSec)) {
      this.ui.startOverlay.classList.add('hidden');
      const targetT = !Number.isNaN(seekSec) && seekSec > 0 ? seekSec : 0;
      const targetSc = findSceneAtTime(this.scenes, Math.max(0, Math.min(this.duration, targetT)));
      if (targetSc) {
        await this.env.ensureSetAsync(
          targetSc.envId,
          (loaded, total) => {
            if (this.disposed) return;
            this.ui.downloadStatusLabel.textContent = formatDownloadStatus('loading_parts', loaded, total);
          },
          () => this._yieldFrame(),
          () => this.disposed
        );
        if (this.disposed) return;
        this.currentTime = Math.max(0, Math.min(this.duration, targetT));
        this.onceFlags.clear();
        this._enterSceneAt(this.currentTime, true, true, true);
        if (this.currentTime > targetSc.start + 0.1) {
          await this._simulateCatchupAsync(targetSc, this.currentTime, this.transitionToken);
        }
        if (this.disposed) return;
        this._updateSubtitles(this.currentScene, this.currentTime);
        this._updateHUD();
        await this._warmupActiveSceneGPU(targetSc.envId, this.transitionToken);
      } else {
        this._updateSubtitles(this.currentScene, this.currentTime);
        this._updateHUD();
      }
      if (this.disposed) return;
      await this._yieldFrame();
      if (this.disposed) return;
      this.ready = true;
      this.stage.dataset.loadingPhase = 'ready';
      this.ui.downloadCurtain.classList.remove('active');
      if (autostart && !forcePause) {
        this.setPlaying(true);
      }
    } else {
      this.ui.downloadProgressFill.style.width = '100%';
      await this._yieldFrame();
      if (this.disposed) return;
      this.ready = true;
      this.stage.dataset.loadingPhase = 'ready';
      this.ui.downloadCurtain.classList.remove('active');
    }

    this._syncStageState();
  }

  private _queryUI(): DirectorUI {
    const q = <T extends HTMLElement>(sel: string) => this.stage.querySelector(sel) as T;
    return {
      startOverlay: q('#start-overlay'),
      fadeCurtain: q('#fade-curtain'),
      scenePartsLabel: q('#scene-parts-label'),
      downloadCurtain: q('#download-curtain'),
      downloadStatusLabel: q('#download-status-label'),
      downloadProgressFill: q('#download-progress-fill'),
      playlistCards: this.stage.querySelectorAll('.playlist-card') as NodeListOf<HTMLButtonElement>,
      btnPrevSc: q('#btn-prev-sc'),
      btnPlayPause: q('#btn-play-pause'),
      btnNextSc: q('#btn-next-sc'),
      slider: q('#timeline-slider'),
      timeReadout: q('#time-readout'),
      btnSpeed: q('#btn-speed'),
      btnPlaylist: q('#btn-playlist'),
      btnBones: q('#btn-bones'),
      btnScenes: q('#btn-scenes'),
      sceneDrawer: q('#scene-drawer'),
      btnSub: q('#btn-sub'),
      btnAudio: q('#btn-audio'),
      btnFs: q('#btn-fs'),
      hudPart: q('#hud-part-label'),
      hudScene: q('#hud-scene-label'),
      banner: q('#scene-banner'),
      bannerPart: q('#scene-banner-part'),
      bannerTitle: q('#scene-banner-title'),
      bannerLoc: q('#scene-banner-loc'),
      subBox: q('#subtitle-box'),
      subPill: q('#subtitle-pill'),
    };
  }

  private _addListener(
    el: EventTarget,
    evt: string,
    handler: EventListenerOrEventListenerObject,
    opts?: AddEventListenerOptions | boolean
  ) {
    el.addEventListener(evt, handler, opts);
    this.cleanupListeners.push(() => el.removeEventListener(evt, handler, opts));
  }

  private _setupResize(maxDpr: number) {
    const doResize = () => {
      const w = this.stage.clientWidth || 1280;
      const h = this.stage.clientHeight || 720;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(w, h, false);
      this.postFx?.setSize(w, h, dpr);
      this.cssRenderer.setSize(w, h);
      this.cam.camera.aspect = 16 / 9;
      this.cam.camera.updateProjectionMatrix();
      if (this.currentScene) this._renderOnce();
    };
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(doResize);
      this.resizeObserver.observe(this.stage);
    }
    this._addListener(window, 'resize', doResize);
    doResize();
  }

  private _bindUI() {
    this.ui.sceneDrawer.innerHTML = '';
    this.scenes.forEach((sc) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'scene-item';
      btn.dataset.sceneId = String(sc.id);

      const titleSpan = document.createElement('span');
      titleSpan.textContent = sc.title;
      const timeSpan = document.createElement('span');
      timeSpan.className = 'scene-item-time';
      timeSpan.textContent = fmtTime(sc.start);
      btn.append(titleSpan, timeSpan);

      btn.addEventListener('click', () => {
        if (!this.ready) return;
        this.audio.init();
        this.ui.startOverlay.classList.add('hidden');
        this.ui.sceneDrawer.classList.remove('open');
        this.setPlaying(true);
        void this._transitionToScene(sc.start + 0.05, true);
      });
      this.ui.sceneDrawer.appendChild(btn);
    });

    this.ui.playlistCards.forEach((card) => {
      this._addListener(card, 'click', () => {
        if (!this.ready) return;
        const part: 1 | 2 | 3 = card.dataset.part === '3' ? 3 : card.dataset.part === '2' ? 2 : 1;
        const startT = part === 3 ? 600.05 : part === 2 ? 300.05 : 0;
        this.audio.init();
        this.ui.startOverlay.classList.add('hidden');
        this.setPlaying(true);
        void this._transitionToScene(startT, true);
      });
    });

    this._addListener(this.ui.btnPlaylist, 'click', () => {
      this.transitionToken++;
      this.transitioning = false;
      this.ui.fadeCurtain.classList.remove('active');
      this.setPlaying(false);
      this.ui.sceneDrawer.classList.remove('open');
      this.ui.startOverlay.classList.remove('hidden');
    });

    this._addListener(this.ui.btnPrevSc, 'click', () => {
      if (!this.ready) return;
      this.audio.init();
      const idx = this.scenes.findIndex((s) => this.currentScene && s.id === this.currentScene.id);
      const prevIdx = Math.max(0, idx - 1);
      this.setPlaying(true);
      void this._transitionToScene(this.scenes[prevIdx].start + 0.05, true);
    });

    this._addListener(this.ui.btnNextSc, 'click', () => {
      if (!this.ready) return;
      this.audio.init();
      const idx = this.scenes.findIndex((s) => this.currentScene && s.id === this.currentScene.id);
      const nextIdx = Math.min(this.scenes.length - 1, idx + 1);
      this.setPlaying(true);
      void this._transitionToScene(this.scenes[nextIdx].start + 0.05, true);
    });

    this._addListener(this.ui.btnPlayPause, 'click', () => {
      if (!this.ready) return;
      this.audio.init();
      this.ui.startOverlay.classList.add('hidden');
      if (!this.currentScene) {
        this.setPlaying(true);
        void this._transitionToScene(this.currentTime, false);
        return;
      }
      if (this.currentTime >= this.duration - 0.5 && !this.playing) {
        this.setPlaying(true);
        void this._transitionToScene(0, true);
        return;
      }
      this.setPlaying(!this.playing);
    });

    this._addListener(this.ui.slider, 'input', (e) => {
      if (!this.ready) return;
      const val = Math.max(0, Math.min(this.duration, parseFloat((e.target as HTMLInputElement).value)));
      const prevT = this.currentTime;
      const targetSc = findSceneAtTime(this.scenes, val);
      this.currentTime = val;
      this._updateHUD();
      this._updateSubtitles(targetSc ?? this.currentScene, val);

      if (
        targetSc &&
        this.currentScene &&
        targetSc.id === this.currentScene.id &&
        this.env.sets[targetSc.envId] &&
        Math.abs(val - prevT) < 5
      ) {
        this.currentScene.onUpdate(this, val, 0.05, val);
        Object.values(this.cast).forEach((c) => updateCharacter(c, 0.05, val));
        this.cam.update(0.25, val);
        this._renderOnce();
        return;
      }

      if (this.scrubDebounceId !== null) {
        clearTimeout(this.scrubDebounceId);
      }
      this.scrubDebounceId = window.setTimeout(() => {
        this.scrubDebounceId = null;
        void this._transitionToScene(val, true);
      }, 90);
    });

    const speeds = [1.0, 1.5, 2.0, 2.5];
    this._addListener(this.ui.btnSpeed, 'click', () => {
      const idx = (speeds.indexOf(this.speed) + 1) % speeds.length;
      this.speed = speeds[idx];
      this.ui.btnSpeed.textContent = this.speed.toFixed(1) + 'x';
    });

    this._addListener(this.ui.btnBones, 'click', () => {
      this.bonesVisible = !this.bonesVisible;
      this.ui.btnBones.classList.toggle('active', this.bonesVisible);
      Object.values(this.cast).forEach((c) => {
        if (c.skelHelper) c.skelHelper.visible = this.bonesVisible;
      });
      this._renderOnce();
    });

    this._addListener(this.ui.btnScenes, 'click', () => {
      this.ui.sceneDrawer.classList.toggle('open');
    });

    this._addListener(this.ui.btnSub, 'click', () => {
      this.subEnabled = !this.subEnabled;
      this.ui.btnSub.classList.toggle('active', this.subEnabled);
      this._updateSubtitles(this.currentScene, this.currentTime);
    });

    this._addListener(this.ui.btnAudio, 'click', () => {
      this.audio.init();
      const nextMute = !this.audio.muted;
      this.audio.setMuted(nextMute);
      this.ui.btnAudio.classList.toggle('active', !nextMute);
      this.ui.btnAudio.textContent = nextMute ? 'Tắt tiếng' : 'Âm thanh';
    });

    this._addListener(this.ui.btnFs, 'click', () => {
      if (!document.fullscreenElement) {
        this.stage.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });

    const wakeControls = () => {
      this.stage.classList.remove('controls-hidden');
      this.hideControlsTimer = 3.2;
    };
    this._addListener(this.stage, 'mousemove', wakeControls);
    this._addListener(this.stage, 'touchstart', wakeControls, { passive: true });
  }

  private _syncStageState() {
    this.stage.dataset.state = this.playing ? 'playing' : 'paused';
    if (this.currentScene) {
      this.stage.dataset.scene = String(this.currentScene.id);
    }
  }

  setPlaying(p: boolean) {
    this.playing = p;
    this.afterDrawToken++;
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.ui.btnPlayPause.innerHTML = p ? '&#10074;&#10074; Tạm dừng' : '&#9654; Phát';
    this._syncStageState();
    this.lastFrameTs = performance.now();
    this._scheduleNext();
  }

  once = (key: string, fn: () => void) => {
    if (this.onceFlags.has(key)) return;
    this.onceFlags.add(key);
    fn();
  };

  showPhoneAlert = (_header: string, _body: string) => {
    // Emergency alerts render exclusively in the bottom subtitle bar to keep the top-right frame unobstructed
  };

  hidePhoneAlert = () => {
    // No-op: alert overlay removed
  };

  seekTo(t: number) {
    const clamped = Math.max(0, Math.min(this.duration, t));
    const sc = findSceneAtTime(this.scenes, clamped);
    if (sc && !this.env.sets[sc.envId]) {
      void this._transitionToScene(clamped, true);
      return;
    }
    this.transitionToken++;
    this.transitioning = false;
    this.ui.fadeCurtain.classList.remove('active');
    this.currentTime = clamped;
    this.onceFlags.clear();
    this._enterSceneAt(this.currentTime, true);
    this._updateHUD();
    this._renderOnce();
  }

  private _yieldFrame(): Promise<void> {
    return new Promise((resolve) => {
      if (this.isSoftwareGl) {
        window.setTimeout(resolve, 24);
      } else {
        requestAnimationFrame(() => resolve());
      }
    });
  }

  private async _simulateCatchupAsync(
    sc: SceneDefinition,
    targetT: number,
    token: number
  ): Promise<void> {
    const simStep = 0.25;
    let stepsInBatch = 0;
    for (let st = sc.start; st < targetT; st += simStep) {
      if (this.disposed || token !== this.transitionToken) return;
      sc.onUpdate(this, st, simStep, st);
      Object.values(this.cast).forEach((c) => updateCharacter(c, simStep, st));
      stepsInBatch++;
      if (stepsInBatch >= 16) {
        stepsInBatch = 0;
        await this._yieldFrame();
      }
    }
    if (this.disposed || token !== this.transitionToken) return;
    this.cam.update(0.5);
  }

  private async _warmupActiveSceneGPU(envId: string, token: number): Promise<void> {
    if (this.disposed || token !== this.transitionToken) return;
    const activeSet = this.env.sets[envId];

    if (this.runtimeTier === 'webgpu' && typeof this.renderer.compileAsync === 'function') {
      await this.renderer.compileAsync(this.scene, this.cam.camera).catch(() => {});
      if (this.disposed || token !== this.transitionToken) return;
      await this._yieldFrame();
      if (this.disposed || token !== this.transitionToken) return;
      this.renderer.shadowMap.needsUpdate = true;
      this.renderer.render(this.scene, this.cam.camera);
      return;
    }

    if (typeof this.renderer.compile === 'function') {
      const targets: THREE.Object3D[] = [];
      const seenLeafMat = new Set<string>();
      const seenVariant = new Set<string>();

      const collectRenderables = (root: THREE.Object3D) => {
        const stack: THREE.Object3D[] = [root];
        while (stack.length > 0) {
          const obj = stack.pop()!;
          if ((obj as THREE.SkeletonHelper).isSkeletonHelper) continue;
          if ((obj as THREE.Light).isLight) continue;
          if (
            (obj as THREE.Mesh).isMesh ||
            (obj as THREE.Points).isPoints ||
            (obj as THREE.Line).isLine
          ) {
            const matOrArr = (obj as THREE.Mesh).material;
            const mats = Array.isArray(matOrArr) ? matOrArr : matOrArr ? [matOrArr] : [];
            const meshKind = (obj as THREE.SkinnedMesh).isSkinnedMesh
              ? 'Skinned'
              : (obj as THREE.InstancedMesh).isInstancedMesh
                ? 'Inst'
                : obj.type;
            let needsPrepare = false;
            for (let m = 0; m < mats.length; m++) {
              const mat = mats[m];
              if (!mat) continue;
              const leafKey = `${meshKind}|${mat.id}|${obj.receiveShadow ? 1 : 0}`;
              if (!seenLeafMat.has(leafKey)) {
                seenLeafMat.add(leafKey);
                needsPrepare = true;
              }
            }
            if (needsPrepare) {
              targets.push(obj);
            }
          }
          for (let i = 0; i < obj.children.length; i++) {
            stack.push(obj.children[i]);
          }
        }
      };

      if (activeSet) {
        collectRenderables(activeSet);
      }

      // Bind cached shader programs for all cast characters without forcing hidden rigs visible during render
      const castList = Object.values(this.cast);
      for (let i = 0; i < castList.length; i++) {
        if (castList[i]?.root) {
          collectRenderables(castList[i].root);
        }
      }

      let sliceStart = performance.now();
      let newShadersInSlice = 0;

      for (let i = 0; i < targets.length; i++) {
        if (this.disposed || token !== this.transitionToken) return;
        const obj = targets[i];
        const matOrArr = (obj as THREE.Mesh).material;
        const mats = Array.isArray(matOrArr) ? matOrArr : matOrArr ? [matOrArr] : [];
        let hasNewVariant = false;
        const meshKind = (obj as THREE.SkinnedMesh).isSkinnedMesh
          ? 'Skinned'
          : (obj as THREE.InstancedMesh).isInstancedMesh
            ? 'Inst'
            : obj.type;

        for (let m = 0; m < mats.length; m++) {
          const mm = mats[m] as THREE.MeshStandardMaterial;
          if (!mm) continue;
          const variantKey = `${meshKind}|${mm.type}|${!!mm.map}|${!!mm.normalMap}|${!!mm.roughnessMap}|${!!mm.emissiveMap}|${mm.transparent}|${mm.side}|${mm.blending}|${!!mm.vertexColors}|${obj.receiveShadow ? 1 : 0}`;
          if (!seenVariant.has(variantKey)) {
            seenVariant.add(variantKey);
            hasNewVariant = true;
          }
        }

        this.renderer.compile(obj, this.cam.camera, this.scene);
        if (hasNewVariant) newShadersInSlice++;

        const elapsed = performance.now() - sliceStart;
        if (newShadersInSlice >= 2 || elapsed >= 28) {
          await this._yieldFrame();
          sliceStart = performance.now();
          newShadersInSlice = 0;
        }
      }
    }

    if (this.disposed || token !== this.transitionToken) return;
    await this._yieldFrame();
    if (this.disposed || token !== this.transitionToken) return;

    this.renderer.shadowMap.needsUpdate = !this.isSoftwareGl;
    this.renderer.render(this.scene, this.cam.camera);
    if (this.env.currentId === 's1') {
      this.cssRenderer.render(this.scene, this.cam.camera);
    }
    if (this.isSoftwareGl) {
      await this._afterDrawAsync();
    }
  }

  private async _transitionToScene(targetTime: number, isSeek: boolean) {
    if (this.disposed) return;
    if (this.scrubDebounceId !== null) {
      clearTimeout(this.scrubDebounceId);
      this.scrubDebounceId = null;
    }
    const clamped = Math.max(0, Math.min(this.duration, targetTime));
    const nextSc = findSceneAtTime(this.scenes, clamped);
    if (!nextSc) return;
    const token = ++this.transitionToken;
    this.afterDrawToken++;
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.transitioning = true;
    const transitionStarted = performance.now();

    // 1. Fade to black and let browser paint "< loading next scene >" + top "xx/xxx Parts Loaded"
    const existingSet = this.env.sets[nextSc.envId];
    const initialTotal = existingSet ? Number(existingSet.userData.partCount || 0) : 0;
    this.ui.scenePartsLabel.textContent =
      initialTotal > 0 ? formatScenePartsLoaded(0, initialTotal) : '';
    this.ui.fadeCurtain.classList.add('active');
    this.ui.banner.classList.remove('visible');
    await this._yieldFrame();
    if (this.disposed || token !== this.transitionToken) return;

    // 2. Build & stage set geometry in non-blocking yielded batches with live "xx/xxx Parts Loaded"
    await this.env.ensureSetAsync(
      nextSc.envId,
      (loaded, total) => {
        if (this.disposed || token !== this.transitionToken) return;
        this.ui.scenePartsLabel.textContent = formatScenePartsLoaded(loaded, total);
      },
      () => this._yieldFrame(),
      () => this.disposed || token !== this.transitionToken
    );
    if (this.disposed || token !== this.transitionToken) return;

    this.currentTime = clamped;
    this.onceFlags.clear();
    this._enterSceneAt(this.currentTime, isSeek, true, true);

    if (isSeek && this.currentTime > nextSc.start + 0.1) {
      await this._simulateCatchupAsync(nextSc, this.currentTime, token);
    }
    if (this.disposed || token !== this.transitionToken) return;

    this._updateSubtitles(this.currentScene, this.currentTime);
    this._updateHUD();

    // 3. Pre-compile & render-warm all scene shaders behind curtain
    await this._warmupActiveSceneGPU(nextSc.envId, token);
    if (this.disposed || token !== this.transitionToken) return;
    await this._yieldFrame();
    if (this.disposed || token !== this.transitionToken) return;

    // Guarantee brief smooth black hold so the fade & Parts Loaded label don't flicker
    const elapsed = performance.now() - transitionStarted;
    if (elapsed < 220) {
      await new Promise((r) => window.setTimeout(r, 220 - elapsed));
    }
    if (this.disposed || token !== this.transitionToken) return;

    // 4. Fade out curtain cleanly to reveal the pre-warmed scene
    this.ui.fadeCurtain.classList.remove('active');
    if (this.ui.startOverlay.classList.contains('hidden')) {
      this.ui.banner.classList.add('visible');
      this.bannerTimer = 1.8;
    }
    this.lastFrameTs = performance.now();
    this.transitioning = false;
    if (this.playing) {
      this._scheduleNext();
    }
  }

  private _enterSceneAt(t: number, isSeek = false, deferCatchup = false, skipCompile = false) {
    const sc = findSceneAtTime(this.scenes, t);
    if (!sc) return;
    const changed = !this.currentScene || this.currentScene.id !== sc.id || isSeek;
    if (changed) {
      this.currentScene = sc;
      this._syncStageState();
      this.onceFlags.clear();
      this.env.activate(sc.envId);
      if (!skipCompile && this.runtimeTier === 'webgl' && !this.isSoftwareGl && typeof this.renderer.compileAsync === 'function') {
        this.renderer.compileAsync(this.scene, this.cam.camera).catch(() => {});
      }
      if (this.cssLayer) {
        this.cssLayer.style.display = sc.envId === 's1' ? 'block' : 'none';
      }
      this.audio.setAmbience(sc.ambience);
      sc.onEnter(this);
      this.renderer.shadowMap.needsUpdate = true;

      if (isSeek && !deferCatchup && t > sc.start + 0.1) {
        const simStep = 0.25;
        for (let st = sc.start; st < t; st += simStep) {
          sc.onUpdate(this, st, simStep, st);
          Object.values(this.cast).forEach((c) => updateCharacter(c, simStep, st));
        }
        this.cam.update(0.5);
      }

      this.ui.bannerPart.textContent = sc.partLabel;
      this.ui.bannerTitle.textContent = sc.title;
      this.ui.bannerLoc.textContent = sc.location;
      if (this.ui.startOverlay.classList.contains('hidden') && !this.transitioning) {
        this.ui.banner.classList.add('visible');
        this.bannerTimer = 1.8;
      }

      Array.from(this.ui.sceneDrawer.children).forEach((el) => {
        const htmlEl = el as HTMLElement;
        htmlEl.classList.toggle('current', Number(htmlEl.dataset.sceneId) === sc.id);
      });
    }
  }

  private _updateSubtitles(sc: SceneDefinition | null, t: number) {
    if (!this.subEnabled || !sc || !sc.subs) {
      if (this.lastSubKey !== '' || this.lastSubEnabled !== this.subEnabled) {
        this.ui.subBox.style.display = 'none';
        this.lastSubKey = '';
        this.lastSubEnabled = this.subEnabled;
      }
      return;
    }
    this.lastSubEnabled = true;
    let active: { key: string; spk: string; txt: string } | null = null;
    for (let i = 0; i < sc.subs.length; i++) {
      const [s0, s1, spk, txt] = sc.subs[i];
      if (t >= s0 && t <= s1) {
        active = { key: `${sc.id}_${i}`, spk, txt };
        break;
      }
    }
    const nextKey = active ? active.key : '';
    if (nextKey !== this.lastSubKey) {
      this.lastSubKey = nextKey;
      if (active) {
        const col = SPEAKER_COLORS[active.spk] || '#f8fafc';
        this.ui.subPill.innerHTML = '';
        const spkEl = document.createElement('span');
        spkEl.className = 'sub-speaker';
        spkEl.style.color = col;
        spkEl.textContent = `${active.spk}:`;
        this.ui.subPill.append(spkEl, document.createTextNode(active.txt));
        this.ui.subBox.style.display = 'block';
      } else {
        this.ui.subBox.style.display = 'none';
      }
    }
  }

  private _updateHUD() {
    const sliderStr = this.currentTime.toFixed(1);
    if (sliderStr !== this.lastSliderVal) {
      this.lastSliderVal = sliderStr;
      this.ui.slider.value = sliderStr;
    }
    const timeText = `${fmtTime(this.currentTime)} / 15:00`;
    if (timeText !== this.lastTimeText) {
      this.lastTimeText = timeText;
      this.ui.timeReadout.textContent = timeText;
    }
    if (this.currentScene && this.currentScene.id !== this.lastHudSceneId) {
      this.lastHudSceneId = this.currentScene.id;
      this.ui.hudPart.textContent = this.currentScene.partLabel;
      this.ui.hudScene.textContent = this.currentScene.title;
    }
  }

  private _afterDraw(cb: () => void, pauseMs = 80) {
    if (this.disposed) return;
    const token = ++this.afterDrawToken;
    const glRenderer = this.renderer as unknown as THREE.WebGLRenderer;
    const gl = typeof glRenderer.getContext === 'function' ? (glRenderer.getContext() as WebGL2RenderingContext) : null;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.timerId = window.setTimeout(() => {
        if (!this.disposed && token === this.afterDrawToken) cb();
      }, pauseMs);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    if (!sync) {
      this.timerId = window.setTimeout(() => {
        if (!this.disposed && token === this.afterDrawToken) cb();
      }, pauseMs);
      return;
    }
    const started = performance.now();
    const poll = () => {
      if (this.disposed || token !== this.afterDrawToken) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED && performance.now() - started < 1500) {
        this.timerId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        if (pauseMs <= 0) {
          cb();
        } else {
          this.timerId = window.setTimeout(() => {
            if (!this.disposed && token === this.afterDrawToken) cb();
          }, pauseMs);
        }
      }
    };
    this.timerId = window.setTimeout(poll, 5);
  }

  private _afterDrawAsync(): Promise<void> {
    return new Promise((resolve) => {
      const glRenderer = this.renderer as unknown as THREE.WebGLRenderer;
      const gl = typeof glRenderer.getContext === 'function' ? (glRenderer.getContext() as WebGL2RenderingContext) : null;
      if (!gl || typeof gl.fenceSync !== 'function') {
        window.setTimeout(resolve, 24);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (!sync) {
        window.setTimeout(resolve, 24);
        return;
      }
      const started = performance.now();
      const poll = () => {
        if (this.disposed) {
          gl.deleteSync(sync);
          resolve();
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED && performance.now() - started < 2000) {
          window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          resolve();
        }
      };
      window.setTimeout(poll, 5);
    });
  }

  private _renderFrame(time = performance.now() / 1000) {
    if (!this.isSoftwareGl) {
      this.shadowFrameCounter = (this.shadowFrameCounter + 1) & 3;
      if (this.shadowFrameCounter === 0) {
        this.renderer.shadowMap.needsUpdate = true;
      }
    }
    if (this.postFx) {
      try {
        this.postFx.render(time);
      } catch (err) {
        console.warn('PostFX render failed, falling back to direct render:', err);
        this.postFx.dispose();
        this.postFx = null;
        this.renderer.render(this.scene, this.cam.camera);
      }
    } else {
      this.renderer.render(this.scene, this.cam.camera);
    }
    if (this.env.currentId === 's1') {
      this.cssRenderer.render(this.scene, this.cam.camera);
    }
  }

  private _renderOnce() {
    if (this.disposed) return;
    if (!this.isSoftwareGl) {
      this.renderer.shadowMap.needsUpdate = true;
    }
    this._renderFrame();
  }

  private _scheduleNext() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      if (this.timerId !== null) {
        clearTimeout(this.timerId);
        this.timerId = null;
      }
      if (!this.playing) return;
      this.timerId = window.setTimeout(() => this._tick(performance.now()), 16);
    } else {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (!this.playing) return;
      this.rafId = requestAnimationFrame((ts) => this._tick(ts));
    }
  }

  private _tick(now: number) {
    if (this.disposed) return;
    const rawDt = (now - this.lastFrameTs) / 1000;
    this.lastFrameTs = now;
    const dt = Math.min(0.08, Math.max(0.001, rawDt));

    try {
      if (this.transitioning) {
        // Hold timeline advancement cleanly while fade curtain transitions without freezing UI
        return;
      }

      if (this.playing) {
        const simDt = dt * this.speed;
        this.currentTime += simDt;

        if (this.currentTime >= this.duration) {
          this.currentTime = this.duration;
          this.setPlaying(false);
          this.ui.bannerPart.textContent = 'KẾT THÚC PHẦN 3';
          this.ui.bannerTitle.textContent = 'ĐÓN XEM PHẦN 4: BÌNH MINH ĐỎ';
          this.ui.bannerLoc.textContent = 'Nhấn Phát để xem lại từ đầu hoặc chọn Cảnh bất kỳ';
          this.ui.banner.classList.add('visible');
          this.bannerTimer = 999;
        } else {
          const nextSc = findSceneAtTime(this.scenes, this.currentTime);
          if (nextSc && this.currentScene && nextSc.id !== this.currentScene.id) {
            void this._transitionToScene(Math.max(nextSc.start + 0.02, this.currentTime), false);
            return;
          }
          if (nextSc && !this.currentScene) {
            this._enterSceneAt(this.currentTime, false);
          }
          if (this.currentScene) {
            this.currentScene.onUpdate(this, this.currentTime, simDt, this.currentTime);
          }
        }

        if (this.hideControlsTimer > 0) {
          this.hideControlsTimer -= dt;
          if (this.hideControlsTimer <= 0 && !this.ui.sceneDrawer.classList.contains('open')) {
            this.stage.classList.add('controls-hidden');
          }
        }
      }

      if (this.bannerTimer > 0 && this.playing) {
        this.bannerTimer -= dt;
        if (this.bannerTimer <= 0) this.ui.banner.classList.remove('visible');
      }

      const animDt = this.playing ? dt * this.speed : dt * 0.6;
      Object.values(this.cast).forEach((c) => updateCharacter(c, animDt, now / 1000));
      this.env.update(now / 1000, dt);
      this.cam.update(dt, now / 1000);
      this._updateSubtitles(this.currentScene, this.currentTime);
      this._updateHUD();
      this._renderFrame();
    } catch (err) {
      console.error('Director loop error:', err);
    }

    if (this.playing && !this.transitioning) {
      if (this.isSoftwareGl) {
        this._afterDraw(() => this._tick(performance.now()), 80);
      } else {
        this._scheduleNext();
      }
    }
  }

  dispose() {
    this.disposed = true;
    this.transitionToken++;
    this.afterDrawToken++;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    if (this.timerId !== null) clearTimeout(this.timerId);
    if (this.scrubDebounceId !== null) clearTimeout(this.scrubDebounceId);
    this.resizeObserver?.disconnect();
    this.cleanupListeners.forEach((fn) => fn());
    this.cleanupListeners = [];
    this.audio.dispose();
    this.postFx?.dispose();
    this.postFx = null;
    this.envRT?.dispose();
    this.pmrem?.dispose();
    this.envTex?.dispose();
    if (this.cssLayer) this.cssLayer.innerHTML = '';
    this.renderer.dispose();
  }
}
