import { SoundPack } from '../types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer && this.ctx) {
      const length = Math.floor(this.ctx.sampleRate * 0.08);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  playKey(pack: SoundPack, volume: number, isError = false, isSpace = false) {
    if (pack === 'off' || volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const gainMaster = ctx.createGain();
    const vol = Math.min(1, Math.max(0, volume)) * (isError ? 0.85 : 1);
    gainMaster.gain.setValueAtTime(vol, now);
    gainMaster.connect(ctx.destination);

    // Subtle pitch variance for organic mechanical feel
    const jitter = 0.94 + Math.random() * 0.12;

    if (isError) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(88, now + 0.065);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.connect(g);
      g.connect(gainMaster);
      osc.start(now);
      osc.stop(now + 0.075);
      return;
    }

    if (pack === 'thock') {
      // Deep PBT mechanical key thock
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const baseFreq = isSpace ? 132 : 176;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.055);
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(g);
      g.connect(gainMaster);
      osc.start(now);
      osc.stop(now + 0.065);

      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(isSpace ? 950 : 1450 * jitter, now);
        filter.Q.setValueAtTime(1.8, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.12, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
        src.connect(filter);
        filter.connect(ng);
        ng.connect(gainMaster);
        src.start(now);
        src.stop(now + 0.026);
      }
    } else if (pack === 'creamy') {
      // Soft lubricated switch pop
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const baseFreq = isSpace ? 220 : 290;
      osc.frequency.setValueAtTime(baseFreq * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.042);
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.046);
      osc.connect(g);
      g.connect(gainMaster);
      osc.start(now);
      osc.stop(now + 0.05);

      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(isSpace ? 1800 : 2800, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.09, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.018);
        src.connect(filter);
        filter.connect(ng);
        ng.connect(gainMaster);
        src.start(now);
        src.stop(now + 0.022);
      }
    } else if (pack === 'typewriter') {
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(isSpace ? 1400 : 2600 * jitter, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.24, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
        src.connect(filter);
        filter.connect(ng);
        ng.connect(gainMaster);
        src.start(now);
        src.stop(now + 0.032);
      }
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(isSpace ? 420 : 880 * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.02);
      g.gain.setValueAtTime(0.04, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.024);
      osc.connect(g);
      g.connect(gainMaster);
      osc.start(now);
      osc.stop(now + 0.028);
    } else if (pack === 'bubble') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const startFreq = isSpace ? 260 : 380 * jitter;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(startFreq * 1.42, now + 0.035);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(g);
      g.connect(gainMaster);
      osc.start(now);
      osc.stop(now + 0.05);
    }
  }

  playFinish(pack: SoundPack, volume: number) {
    if (pack === 'off' || volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      g.gain.setValueAtTime(0, now + i * 0.055);
      g.gain.linearRampToValueAtTime(0.07 * volume, now + i * 0.055 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.24);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.26);
    });
  }
}

export const soundEngine = new SoundEngine();
