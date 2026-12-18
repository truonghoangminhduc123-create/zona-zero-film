import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

/**
 * Final theatrical grade: subtle lens chromatic aberration, teal/orange split-tone,
 * gentle contrast curve, animated 35mm film grain, vignette and soft halation warmth.
 */
const CinemaGradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uGrain: { value: 0.055 },
    uVignette: { value: 0.42 },
    uAberration: { value: 0.0016 },
    uContrast: { value: 1.07 },
    uSaturation: { value: 1.08 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec2 uResolution;
    uniform float uGrain;
    uniform float uVignette;
    uniform float uAberration;
    uniform float uContrast;
    uniform float uSaturation;
    varying vec2 vUv;

    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    void main() {
      vec2 uv = vUv;
      vec2 dir = uv - 0.5;
      float dist = length(dir);

      // Lens chromatic aberration grows toward the frame edges
      vec2 ca = dir * uAberration * (0.35 + dist * 1.8);
      vec3 col;
      col.r = texture2D(tDiffuse, uv + ca).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - ca).b;

      // Soft halation bloom bleed (cheap 4-tap blur of bright areas)
      vec2 px = 1.0 / uResolution;
      vec3 blur = texture2D(tDiffuse, uv + vec2(px.x, 0.0) * 2.2).rgb
                + texture2D(tDiffuse, uv - vec2(px.x, 0.0) * 2.2).rgb
                + texture2D(tDiffuse, uv + vec2(0.0, px.y) * 2.2).rgb
                + texture2D(tDiffuse, uv - vec2(0.0, px.y) * 2.2).rgb;
      blur *= 0.25;
      col += max(blur - 0.55, 0.0) * 0.22;

      // Filmic S-curve contrast
      col = (col - 0.5) * uContrast + 0.5;

      // Saturation
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      // Teal shadows / warm highlights split toning
      float shadowMask = smoothstep(0.55, 0.05, luma);
      float highMask = smoothstep(0.45, 1.0, luma);
      col += vec3(-0.016, 0.010, 0.028) * shadowMask;
      col += vec3(0.030, 0.012, -0.018) * highMask;

      // Animated 35mm film grain (luma weighted so blacks stay clean)
      float g1 = hash(uv * uResolution * 0.7 + vec2(uTime * 91.7, uTime * 37.3));
      float g2 = hash(uv * uResolution * 1.31 + vec2(uTime * 13.1, uTime * 71.9));
      float grain = (g1 + g2 - 1.0) * uGrain * (0.35 + 0.65 * (1.0 - luma));
      col += grain;

      // Optical vignette
      float vig = smoothstep(0.86, 0.28, dist);
      col *= mix(1.0, vig, uVignette);

      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
};

export class CinematicPostFX {
  private composer: EffectComposer;
  private gradePass: ShaderPass;
  private bloomPass: UnrealBloomPass;

  constructor(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
    const size = renderer.getSize(new THREE.Vector2());
    const dpr = renderer.getPixelRatio();
    const w = Math.max(2, Math.floor(size.x * dpr));
    const h = Math.max(2, Math.floor(size.y * dpr));

    this.composer = new EffectComposer(renderer);
    this.composer.addPass(new RenderPass(scene, camera));

    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.38, 0.62, 0.82);
    this.composer.addPass(this.bloomPass);

    this.gradePass = new ShaderPass(CinemaGradeShader);
    (this.gradePass.uniforms.uResolution.value as THREE.Vector2).set(w, h);
    this.composer.addPass(this.gradePass);

    this.composer.addPass(new OutputPass());
  }

  public setSize(width: number, height: number, pixelRatio: number) {
    const dpr = Math.min(pixelRatio, 1.5);
    this.composer.setPixelRatio(dpr);
    this.composer.setSize(width, height);
    const w = Math.max(2, Math.floor(width * dpr));
    const h = Math.max(2, Math.floor(height * dpr));
    (this.gradePass.uniforms.uResolution.value as THREE.Vector2).set(w, h);
    this.bloomPass.resolution.set(w, h);
  }

  public render(time: number) {
    this.gradePass.uniforms.uTime.value = time;
    this.composer.render();
  }

  public dispose() {
    this.composer.dispose();
  }
}
