export class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private ambGain: GainNode | null = null;
  private ambOsc: OscillatorNode | null = null;
  private ambOsc2: OscillatorNode | null = null;
  private ambFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public muted = false;
  private ambMode = 'none';

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.72;
    this.master.connect(this.ctx.destination);

    const sr = this.ctx.sampleRate;
    const len = sr * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    this._initAmbienceNodes();
  }

  private _initAmbienceNodes() {
    if (!this.ctx || !this.master) return;
    this.ambGain = this.ctx.createGain();
    this.ambGain.gain.value = 0.0;
    this.ambFilter = this.ctx.createBiquadFilter();
    this.ambFilter.type = 'lowpass';
    this.ambFilter.frequency.value = 240;

    this.ambOsc = this.ctx.createOscillator();
    this.ambOsc.type = 'sawtooth';
    this.ambOsc.frequency.value = 55;

    this.ambOsc2 = this.ctx.createOscillator();
    this.ambOsc2.type = 'triangle';
    this.ambOsc2.frequency.value = 82.4;

    this.ambOsc.connect(this.ambFilter);
    this.ambOsc2.connect(this.ambFilter);
    this.ambFilter.connect(this.ambGain);
    this.ambGain.connect(this.master);
    this.ambOsc.start();
    this.ambOsc2.start();
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.72, this.ctx.currentTime, 0.05);
    }
  }

  setAmbience(mode: string) {
    if (!this.ctx || !this.ambGain || !this.ambOsc || !this.ambOsc2 || !this.ambFilter || this.ambMode === mode) {
      return;
    }
    this.ambMode = mode;
    const now = this.ctx.currentTime;
    if (mode === 'none') {
      this.ambGain.gain.setTargetAtTime(0, now, 0.25);
      return;
    }
    const presets: Record<string, { f1: number; f2: number; cutoff: number; gain: number }> = {
      dawn: { f1: 65, f2: 98, cutoff: 180, gain: 0.045 },
      panic: { f1: 52, f2: 73.4, cutoff: 320, gain: 0.09 },
      dark: { f1: 44, f2: 65.4, cutoff: 210, gain: 0.085 },
      rooftop: { f1: 58, f2: 87.3, cutoff: 260, gain: 0.075 },
      lab: { f1: 73.4, f2: 110, cutoff: 380, gain: 0.08 },
      metro: { f1: 41.2, f2: 61.7, cutoff: 170, gain: 0.085 },
    };
    const p = presets[mode] || presets.dark;
    this.ambOsc.frequency.setTargetAtTime(p.f1, now, 0.4);
    this.ambOsc2.frequency.setTargetAtTime(p.f2, now, 0.4);
    this.ambFilter.frequency.setTargetAtTime(p.cutoff, now, 0.4);
    this.ambGain.gain.setTargetAtTime(p.gain, now, 0.4);
  }

  private _noiseBurst(
    duration: number,
    filterFreq: number,
    filterType: BiquadFilterType,
    gainPeak: number
  ) {
    if (!this.ctx || !this.noiseBuffer || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const flt = this.ctx.createBiquadFilter();
    flt.type = filterType || 'bandpass';
    flt.frequency.value = filterFreq || 800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainPeak, now);
    g.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.master);
    src.start(now);
    src.stop(now + duration);
  }

  step(heavy = false) {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 95 : 125, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.08);
    g.gain.setValueAtTime(heavy ? 0.16 : 0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.1);
    this._noiseBurst(0.05, 650, 'lowpass', heavy ? 0.07 : 0.035);
  }

  siren(level = 0.25) {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.linearRampToValueAtTime(920, now + 0.65);
    osc.frequency.linearRampToValueAtTime(560, now + 1.35);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.08 * level, now + 0.2);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 1.45);
  }

  radioStatic() {
    this._noiseBurst(0.35, 2200, 'bandpass', 0.14);
  }

  crash() {
    if (!this.ctx || !this.master || this.muted) return;
    this._noiseBurst(0.75, 420, 'lowpass', 0.45);
    this._noiseBurst(0.45, 2400, 'highpass', 0.25);
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.55);
    g.gain.setValueAtTime(0.38, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.62);
  }

  glass() {
    this._noiseBurst(0.38, 3800, 'highpass', 0.28);
  }

  doorSlam() {
    if (!this.ctx || !this.master || this.muted) return;
    this._noiseBurst(0.28, 320, 'lowpass', 0.38);
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.25);
    g.gain.setValueAtTime(0.35, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  gunshot() {
    if (!this.ctx || !this.master || this.muted) return;
    this._noiseBurst(0.42, 1200, 'lowpass', 0.55);
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.22);
    g.gain.setValueAtTime(0.48, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  hit() {
    if (!this.ctx || !this.master || this.muted) return;
    this._noiseBurst(0.18, 900, 'bandpass', 0.45);
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.16);
    g.gain.setValueAtTime(0.5, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  thud() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.28);
    g.gain.setValueAtTime(0.42, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  growl(pitch = 92) {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const flt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.linearRampToValueAtTime(pitch * 0.72, now + 0.7);

    lfo.frequency.value = 24;
    lfoGain.gain.value = 18;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    flt.type = 'bandpass';
    flt.frequency.value = 340;
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.75);

    osc.connect(flt);
    flt.connect(g);
    g.connect(this.master);
    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 0.76);
    osc.stop(now + 0.76);
  }

  phonePing() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    [880, 1174].forEach((freq, idx) => {
      if (!this.ctx || !this.master) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.13, now + idx * 0.11);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.22);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.24);
    });
  }

  sonicPulse() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const high = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 1.4);
    high.type = 'sine';
    high.frequency.setValueAtTime(1480, now);
    high.frequency.exponentialRampToValueAtTime(620, now + 1.4);
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.15);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
    sub.connect(g);
    high.connect(g);
    g.connect(this.master);
    sub.start(now);
    high.start(now);
    sub.stop(now + 1.5);
    high.stop(now + 1.5);
  }

  firePurge() {
    this._noiseBurst(1.6, 520, 'lowpass', 0.45);
    this._noiseBurst(1.3, 1800, 'bandpass', 0.25);
  }

  dispose() {
    if (this.ambOsc) {
      try {
        this.ambOsc.stop();
      } catch {
        // Ignore
      }
    }
    if (this.ambOsc2) {
      try {
        this.ambOsc2.stop();
      } catch {
        // Ignore
      }
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
