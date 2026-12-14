/**
 * Procedural Web Audio API sound engine for Cozinha Natalina 3D.
 * Zero external audio assets (zero 404s): synthesizes realistic blender motor,
 * liquid pouring, fraction feedback chimes, mechanical festive timer ticks,
 * and Christmas sleigh/bell victory melodies.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  // Active blender nodes
  private blenderNodes: {
    masterGain: GainNode;
    oscMain: OscillatorNode;
    oscHarmonic: OscillatorNode;
    lfo: OscillatorNode;
    noiseSource: AudioBufferSourceNode;
  } | null = null;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopBlender();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds = 2): AudioBuffer {
    const bufferSize = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  /** Realistic pouring / scooping sound scaled by cup fraction */
  public playPour(isLiquid: boolean, fractionSize: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = Math.min(0.9, 0.35 + fractionSize * 0.45);

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 1.2);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(isLiquid ? 650 : 1200, now);
    filter.frequency.exponentialRampToValueAtTime(isLiquid ? 1450 : 750, now + duration);
    filter.Q.value = isLiquid ? 3.2 : 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isLiquid ? 0.22 : 0.16, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration + 0.05);

    // Subtle liquid bubble pops when pouring liquids
    if (isLiquid) {
      const bubbles = Math.max(2, Math.round(fractionSize * 5));
      for (let i = 0; i < bubbles; i++) {
        const t = now + 0.06 + (i / bubbles) * (duration * 0.8);
        const osc = ctx.createOscillator();
        const bGain = ctx.createGain();
        osc.type = 'sine';
        const baseFreq = 320 + i * 70 + Math.random() * 60;
        osc.frequency.setValueAtTime(baseFreq, t);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.65, t + 0.07);
        bGain.gain.setValueAtTime(0.001, t);
        bGain.gain.linearRampToValueAtTime(0.08, t + 0.02);
        bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        osc.connect(bGain);
        bGain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.09);
      }
    }
  }

  /** Warm encouraging marimba note on partial valid addition */
  public playStepProgress(progressRatio: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0];
    const idx = Math.min(scale.length - 1, Math.floor(progressRatio * scale.length));
    const freq = scale[idx];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  /** Instant celebration chime when exact target fraction is matched */
  public playFractionSuccess() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((freq, i) => {
      const t = now + i * 0.075;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, t);

      const overGain = ctx.createGain();
      overGain.gain.value = 0.22;

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.2, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);

      osc.connect(gain);
      overtone.connect(overGain);
      overGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      overtone.start(t);
      osc.stop(t + 0.6);
      overtone.stop(t + 0.6);
    });
  }

  /** Gentle wooden knock when fraction overflows target */
  public playOverflow() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [240, 185].forEach((freq, i) => {
      const t = now + i * 0.12;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + 0.14);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.2, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  /** Realistic continuous blender motor + blade whirl sound */
  public startBlender() {
    const ctx = this.ensureContext();
    if (!ctx || this.blenderNodes) return;

    const now = ctx.currentTime;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.001, now);
    masterGain.gain.linearRampToValueAtTime(0.24, now + 0.35);
    masterGain.connect(ctx.destination);

    // Core electric motor sawtooth hum with pitch spin-up
    const oscMain = ctx.createOscillator();
    oscMain.type = 'sawtooth';
    oscMain.frequency.setValueAtTime(95, now);
    oscMain.frequency.exponentialRampToValueAtTime(215, now + 0.55);

    const motorFilter = ctx.createBiquadFilter();
    motorFilter.type = 'lowpass';
    motorFilter.frequency.setValueAtTime(620, now);
    motorFilter.Q.value = 2.4;

    const motorGain = ctx.createGain();
    motorGain.gain.value = 0.45;

    oscMain.connect(motorFilter);
    motorFilter.connect(motorGain);
    motorGain.connect(masterGain);

    // Higher turbine whine
    const oscHarmonic = ctx.createOscillator();
    oscHarmonic.type = 'triangle';
    oscHarmonic.frequency.setValueAtTime(280, now);
    oscHarmonic.frequency.exponentialRampToValueAtTime(590, now + 0.65);

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.value = 0.16;
    oscHarmonic.connect(harmonicGain);
    harmonicGain.connect(masterGain);

    // Blade chop LFO modulating filter frequency
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(18, now);
    lfo.frequency.linearRampToValueAtTime(34, now + 0.6);

    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(motorFilter.frequency);

    // Liquid vortex agitation noise
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = this.createNoiseBuffer(ctx, 2.5);
    noiseSource.loop = true;

    const vortexFilter = ctx.createBiquadFilter();
    vortexFilter.type = 'bandpass';
    vortexFilter.frequency.value = 1100;
    vortexFilter.Q.value = 1.6;

    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.38;

    noiseSource.connect(vortexFilter);
    vortexFilter.connect(noiseGain);
    noiseGain.connect(masterGain);

    oscMain.start(now);
    oscHarmonic.start(now);
    lfo.start(now);
    noiseSource.start(now);

    this.blenderNodes = { masterGain, oscMain, oscHarmonic, lfo, noiseSource };
  }

  /** Smooth blender spin-down */
  public stopBlender() {
    if (!this.blenderNodes || !this.ctx) return;
    const { masterGain, oscMain, oscHarmonic, lfo, noiseSource } = this.blenderNodes;
    const now = this.ctx.currentTime;
    try {
      oscMain.frequency.cancelScheduledValues(now);
      oscMain.frequency.exponentialRampToValueAtTime(60, now + 0.35);
      oscHarmonic.frequency.cancelScheduledValues(now);
      oscHarmonic.frequency.exponentialRampToValueAtTime(140, now + 0.35);
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(masterGain.gain.value, now);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

      oscMain.stop(now + 0.4);
      oscHarmonic.stop(now + 0.4);
      lfo.stop(now + 0.4);
      noiseSource.stop(now + 0.4);
    } catch {
      // Ignore already stopped oscillators
    }
    this.blenderNodes = null;
  }

  /** Crisp festive mechanical oven timer tick */
  public playTimerTick(isEven: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isEven ? 1320 : 1040, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.025);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  /** Festive Christmas Jingle Bells tubular chime when baking finishes! */
  public playFestiveAlarm() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // "Jingle Bells" iconic opening phrase: E5 E5 E5 | E5 E5 E5 | E5 G5 C5 D5 E5
    const melody: Array<{ freq: number; delay: number; dur: number }> = [
      { freq: 659.25, delay: 0.0, dur: 0.16 },
      { freq: 659.25, delay: 0.17, dur: 0.16 },
      { freq: 659.25, delay: 0.34, dur: 0.32 },
      { freq: 659.25, delay: 0.68, dur: 0.16 },
      { freq: 659.25, delay: 0.85, dur: 0.16 },
      { freq: 659.25, delay: 1.02, dur: 0.32 },
      { freq: 659.25, delay: 1.36, dur: 0.17 },
      { freq: 783.99, delay: 1.54, dur: 0.17 },
      { freq: 523.25, delay: 1.72, dur: 0.22 },
      { freq: 587.33, delay: 1.95, dur: 0.14 },
      { freq: 659.25, delay: 2.1, dur: 0.65 },
    ];

    melody.forEach(({ freq, delay, dur }) => {
      const t = now + delay;
      const bell = ctx.createOscillator();
      const shimmer = ctx.createOscillator();
      const gain = ctx.createGain();
      const shimmerGain = ctx.createGain();

      bell.type = 'sine';
      bell.frequency.setValueAtTime(freq, t);

      shimmer.type = 'triangle';
      shimmer.frequency.setValueAtTime(freq * 3.0, t);
      shimmerGain.gain.value = 0.14;

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.25);

      bell.connect(gain);
      shimmer.connect(shimmerGain);
      shimmerGain.connect(gain);
      gain.connect(ctx.destination);

      bell.start(t);
      shimmer.start(t);
      bell.stop(t + dur + 0.3);
      shimmer.stop(t + dur + 0.3);
    });
  }

  /** Subtle bell pop for multiplayer reactions */
  public playCheerPop() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.exponentialRampToValueAtTime(987.77, now + 0.11);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }
}

export const soundEngine = new SoundEngine();
