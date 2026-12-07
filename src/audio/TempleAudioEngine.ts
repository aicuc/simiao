/**
 * Procedural Spatial Temple Audio Synthesizer built on Web Audio API.
 * Zero external audio assets required; all temple bells, wooden fish, singing bowls,
 * incense chimes, bamboo fortune rattles, and meditative ambience are synthesized cleanly.
 */
class TempleAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private windNode: AudioBufferSourceNode | null = null;
  private muted = false;
  private ambientRunning = false;
  private currentFreq = 136.1;
  private activeRimRub: {
    voiceGain: GainNode;
    filter: BiquadFilterNode;
    overtoneGain: GainNode;
    frictionGain: GainNode;
    lfo: OscillatorNode;
    oscs: OscillatorNode[];
    noise: AudioBufferSourceNode;
    baseFreq: number;
  } | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlockAndStartAmbient(baseFreq = 136.1): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (this.ambientRunning) {
      this.setHallTone(baseFreq);
      return;
    }

    this.ambientRunning = true;
    this.currentFreq = baseFreq;

    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.ambientGain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + 2.5);
    this.ambientGain.connect(this.masterGain);

    // Warm OM-like low harmonic pad
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.connect(this.ambientGain);

    this.droneOsc1 = ctx.createOscillator();
    this.droneOsc1.type = 'sine';
    this.droneOsc1.frequency.value = baseFreq;

    this.droneOsc2 = ctx.createOscillator();
    this.droneOsc2.type = 'triangle';
    this.droneOsc2.frequency.value = baseFreq * 1.5; // Perfect fifth

    const droneSubGain1 = ctx.createGain();
    droneSubGain1.gain.value = 0.45;
    const droneSubGain2 = ctx.createGain();
    droneSubGain2.gain.value = 0.14;

    this.droneOsc1.connect(droneSubGain1);
    this.droneOsc2.connect(droneSubGain2);
    droneSubGain1.connect(filter);
    droneSubGain2.connect(filter);

    this.droneOsc1.start();
    this.droneOsc2.start();

    // Gentle filtered courtyard breeze / temple silence noise
    const bufferSize = ctx.sampleRate * 4;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
    }

    this.windNode = ctx.createBufferSource();
    this.windNode.buffer = noiseBuffer;
    this.windNode.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 260;
    windFilter.Q.value = 0.7;

    const windGain = ctx.createGain();
    windGain.gain.value = 0.28;

    this.windNode.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(this.ambientGain);
    this.windNode.start();
  }

  public setHallTone(baseFreq: number): void {
    if (!this.ctx || !this.droneOsc1 || !this.droneOsc2) return;
    if (Math.abs(baseFreq - this.currentFreq) < 0.5) return;
    this.currentFreq = baseFreq;
    const now = this.ctx.currentTime;
    this.droneOsc1.frequency.exponentialRampToValueAtTime(baseFreq, now + 1.8);
    this.droneOsc2.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + 1.8);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.08);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /** Crisp hollow temple wooden fish (木鱼) strike with subtle combo harmonic warmth */
  public playWoodenFish(combo = 1): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const pitchVar = 0.97 + Math.random() * 0.06;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(510 * pitchVar, now);
    osc1.frequency.exponentialRampToValueAtTime(360 * pitchVar, now + 0.085);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(980 * pitchVar, now);
    osc2.frequency.exponentialRampToValueAtTime(640 * pitchVar, now + 0.045);

    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.001, now);
    g1.gain.linearRampToValueAtTime(0.42, now + 0.004);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.001, now);
    g2.gain.linearRampToValueAtTime(0.24, now + 0.002);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(this.masterGain);
    g2.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.25);
    osc2.stop(now + 0.1);

    // Subtle auspicious harmonic shimmer every 10th combo milestone
    if (combo > 1 && combo % 10 === 0) {
      const bell = ctx.createOscillator();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(528, now);
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.001, now);
      bg.gain.linearRampToValueAtTime(0.11, now + 0.012);
      bg.gain.exponentialRampToValueAtTime(0.0005, now + 0.95);
      bell.connect(bg);
      bg.connect(this.masterGain);
      bell.start(now);
      bell.stop(now + 1.0);
    }
  }

  /** Harmonic Tibetan / Bronze Singing Bowl (颂钵) resonance */
  public playSingingBowl(baseFreq = 264): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;

    const partials = [
      { mult: 1.0, amp: 0.28, dur: 5.2 },
      { mult: 1.005, amp: 0.22, dur: 5.0 },
      { mult: 2.756, amp: 0.12, dur: 3.6 },
      { mult: 5.404, amp: 0.05, dur: 2.2 },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * p.mult, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(p.amp, now + 0.035);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + p.dur);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + p.dur + 0.05);
    });
  }

  /** Deep solemn bronze temple bell (大铜钟) */
  public playTempleBell(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const fund = 146.83;

    const partials = [
      { freq: fund, amp: 0.34, dur: 6.5 },
      { freq: fund * 2.0, amp: 0.22, dur: 5.0 },
      { freq: fund * 2.41, amp: 0.16, dur: 4.0 },
      { freq: fund * 3.01, amp: 0.1, dur: 3.2 },
      { freq: fund * 4.18, amp: 0.06, dur: 2.0 },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(p.amp, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0004, now + p.dur);

      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + p.dur + 0.1);
    });
  }

  /** Soft crystalline sparkle chime when lighting incense (上香) */
  public playIncenseChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const notes = [528, 660, 792];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.11;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 1.8);

      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 1.9);
    });
  }

  /** Bamboo divination cup shaking + final stick pop (摇签筒) */
  public playFortuneShake(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;

    for (let i = 0; i < 14; i++) {
      const t = now + i * 0.075 + Math.random() * 0.03;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(950 + Math.random() * 750, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.03);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11 + Math.random() * 0.05, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.05);
    }

    // Final bamboo stick drop chime
    setTimeout(() => {
      this.playSingingBowl(432);
    }, 1080);
  }

  /** Soft kneeling / bowing meditative chime */
  public playKneelBow(isFinal = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const freq = isFinal ? 396 : 297;
    this.playSingingBowl(freq);
  }

  /** Wooden lattice temple door opening sound */
  public playDoorOpen(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(112, now);
    osc.frequency.exponentialRampToValueAtTime(76, now + 0.45);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.52);

    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.55);
  }

  /** Tactile soft floor thud + chime when a divine parcel lands and bounces on the hall floor */
  public playParcelDrop(index = 0, intensity = 1.0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;

    // Warm muffled floor thump
    const thump = ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(145 - index * 10, now);
    thump.frequency.exponentialRampToValueAtTime(48, now + 0.11);

    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.001, now);
    tg.gain.linearRampToValueAtTime(0.32 * intensity, now + 0.006);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    thump.connect(tg);
    tg.connect(this.masterGain);
    thump.start(now);
    thump.stop(now + 0.16);

    // Subtle golden bell shimmer on first landing
    if (intensity > 0.7) {
      const notes = [523.25, 659.25, 783.99];
      const bell = ctx.createOscillator();
      bell.type = 'triangle';
      bell.frequency.setValueAtTime(notes[index % notes.length], now);

      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.001, now);
      bg.gain.linearRampToValueAtTime(0.12, now + 0.01);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      bell.connect(bg);
      bg.connect(this.masterGain);
      bell.start(now);
      bell.stop(now + 0.48);
    }
  }

  /** Crisp ribbon untie & celebratory harmonic sparkle when tearing open a parcel */
  public playParcelUnwrap(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;

    // Quick filtered paper/cloth rustle burst
    const bufLen = Math.floor(ctx.sampleRate * 0.16);
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufLen) * Math.PI);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, now);
    bp.Q.value = 1.2;

    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.22, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now);

    // Rising auspicious pentatonic arpeggio
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const t = now + 0.06 + idx * 0.055;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);

      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  /**
   * Starts continuous Singing Bowl Rim-Rubbing Resonance (摩钵泛音共鸣).
   */
  public startBowlRimRub(baseFreq = 136.1): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    if (this.activeRimRub) {
      this.stopBowlRimRub();
    }

    const now = ctx.currentTime;
    const fund = baseFreq * 2;

    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.0001, now);
    voiceGain.gain.setTargetAtTime(0.12, now, 0.22);

    // Rotary mallet amplitude modulation LFO
    const modBus = ctx.createGain();
    modBus.gain.value = 0.92;
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(2.6, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.08;
    lfo.connect(lfoGain);
    lfoGain.connect(modBus.gain);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);
    filter.Q.value = 1.4;

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.04, now);

    const oscs: OscillatorNode[] = [];
    const basePartials = [
      { freq: baseFreq, amp: 0.16, overtone: false },
      { freq: fund, amp: 0.34, overtone: false },
      { freq: fund * 1.0042, amp: 0.26, overtone: false },
      { freq: fund * 2.756, amp: 0.22, overtone: true },
      { freq: fund * 4.18, amp: 0.09, overtone: true },
    ];

    basePartials.forEach((p) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq, now);
      const g = ctx.createGain();
      g.gain.value = p.amp;
      osc.connect(g);
      if (p.overtone) {
        g.connect(overtoneGain);
      } else {
        g.connect(filter);
      }
      osc.start(now);
      oscs.push(osc);
    });

    overtoneGain.connect(filter);

    // Subtle wooden suede mallet rim friction whisper
    const bufLen = ctx.sampleRate * 2;
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;

    const frictionFilter = ctx.createBiquadFilter();
    frictionFilter.type = 'bandpass';
    frictionFilter.frequency.value = Math.min(1200, fund * 2.2);
    frictionFilter.Q.value = 4.5;

    const frictionGain = ctx.createGain();
    frictionGain.gain.setValueAtTime(0.012, now);

    noise.connect(frictionFilter);
    frictionFilter.connect(frictionGain);
    frictionGain.connect(filter);

    filter.connect(modBus);
    modBus.connect(voiceGain);
    voiceGain.connect(this.masterGain);

    lfo.start(now);
    noise.start(now);

    this.activeRimRub = {
      voiceGain,
      filter,
      overtoneGain,
      frictionGain,
      lfo,
      oscs,
      noise,
      baseFreq,
    };
  }

  /**
   * Updates rim-rubbing harmonic bloom based on circular rubbing resonance (0..1).
   */
  public updateBowlRimRub(resonance: number, baseFreq?: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    if (!this.activeRimRub) {
      this.startBowlRimRub(baseFreq ?? this.currentFreq);
    }
    const rub = this.activeRimRub;
    if (!rub) return;

    const r = Math.max(0.05, Math.min(1, resonance));
    const now = ctx.currentTime;
    rub.voiceGain.gain.setTargetAtTime(0.09 + r * 0.29, now, 0.09);
    rub.overtoneGain.gain.setTargetAtTime(0.04 + r * r * 0.58, now, 0.12);
    rub.filter.frequency.setTargetAtTime(480 + r * 2100, now, 0.11);
    rub.frictionGain.gain.setTargetAtTime(0.008 + r * 0.026, now, 0.08);
    rub.lfo.frequency.setTargetAtTime(2.2 + r * 3.6, now, 0.12);
  }

  /**
   * Releases rim-rubbing voice with a natural, lingering bronze singing-bowl decay.
   */
  public stopBowlRimRub(): void {
    if (!this.activeRimRub || !this.ctx) {
      this.activeRimRub = null;
      return;
    }
    const rub = this.activeRimRub;
    this.activeRimRub = null;

    const now = this.ctx.currentTime;
    rub.frictionGain.gain.setTargetAtTime(0.0001, now, 0.05);
    rub.voiceGain.gain.setTargetAtTime(0.0001, now, 0.55);

    const stopAt = now + 2.5;
    try {
      rub.oscs.forEach((o) => o.stop(stopAt));
      rub.lfo.stop(stopAt);
      rub.noise.stop(now + 0.3);
    } catch {
      // Ignore already stopped nodes
    }
  }

  /**
   * Crisp bamboo stick rattle tick while holding down the fortune cylinder (咔哒摇签声).
   */
  public playBambooRattleTick(intensity = 0.5): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const hits = intensity > 0.55 ? 2 : 1;

    for (let i = 0; i < hits; i++) {
      const t = now + i * (0.032 + Math.random() * 0.018);
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const startF = 920 + Math.random() * 760 + intensity * 240;
      osc.frequency.setValueAtTime(startF, t);
      osc.frequency.exponentialRampToValueAtTime(380, t + 0.028);

      const g = ctx.createGain();
      const peak = (0.09 + intensity * 0.07) * (i === 0 ? 1 : 0.72);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.0025);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.038);

      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.042);
    }
  }

  /**
   * Auspicious bamboo fortune slip ejection snap + clear 432Hz chime at 100% sincerity.
   */
  public playFortunePop(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;

    const snap = ctx.createOscillator();
    snap.type = 'triangle';
    snap.frequency.setValueAtTime(520, now);
    snap.frequency.exponentialRampToValueAtTime(1240, now + 0.045);

    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.24, now + 0.004);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    snap.connect(sg);
    sg.connect(this.masterGain);
    snap.start(now);
    snap.stop(now + 0.08);

    this.playSingingBowl(432);
  }

  /**
   * Warm floating lotus sky-lantern lighting chime (点亮心灯).
   */
  public playLanternChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;

    const notes = [396, 528, 660, 792];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.09;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.13, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0004, t + 1.9);

      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 2.0);
    });
  }
}

export const templeAudio = new TempleAudioEngine();
