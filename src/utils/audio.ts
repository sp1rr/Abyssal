import { RarityTier } from '../types/game';

class AbyssalAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    startOffsetSec: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    endFreq?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffsetSec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playSonarPing(): void {
    this.playTone(920, 0, 0.55, 'sine', 0.06, 860);
    this.playTone(1380, 0.05, 0.35, 'sine', 0.025, 1340);
  }

  public playInvalidBuzz(): void {
    this.playTone(165, 0, 0.11, 'triangle', 0.07, 130);
    this.playTone(135, 0.1, 0.14, 'triangle', 0.065, 105);
  }

  public playCountdownTick(urgent = false): void {
    if (urgent) {
      this.playTone(680, 0, 0.08, 'sine', 0.05, 620);
    } else {
      this.playTone(480, 0, 0.06, 'sine', 0.03, 440);
    }
  }

  public playTierReveal(tier: RarityTier): void {
    switch (tier) {
      case 'miss':
        this.playTone(220, 0, 0.25, 'sawtooth', 0.04, 140);
        this.playTone(150, 0.14, 0.3, 'triangle', 0.05, 105);
        break;
      case 'driftwood':
        this.playTone(330, 0, 0.22, 'sine', 0.06);
        this.playTone(392, 0.09, 0.24, 'sine', 0.05);
        break;
      case 'mirage':
        // Playful deceptive dip
        this.playTone(523.25, 0, 0.16, 'triangle', 0.06);
        this.playTone(466.16, 0.11, 0.22, 'triangle', 0.06);
        this.playTone(392.0, 0.22, 0.28, 'sine', 0.05);
        break;
      case 'current':
        this.playTone(440, 0, 0.18, 'sine', 0.06);
        this.playTone(554.37, 0.08, 0.22, 'sine', 0.065);
        this.playTone(659.25, 0.16, 0.32, 'sine', 0.055);
        break;
      case 'twilight':
        this.playTone(493.88, 0, 0.2, 'sine', 0.06);
        this.playTone(659.25, 0.07, 0.24, 'sine', 0.065);
        this.playTone(783.99, 0.14, 0.34, 'sine', 0.06);
        break;
      case 'midnight':
        this.playTone(392.0, 0, 0.22, 'sine', 0.06);
        this.playTone(587.33, 0.07, 0.25, 'sine', 0.065);
        this.playTone(739.99, 0.14, 0.28, 'sine', 0.065);
        this.playTone(987.77, 0.21, 0.42, 'sine', 0.055);
        break;
      case 'abyssal_gem':
        this.playTone(523.25, 0, 0.24, 'sine', 0.065);
        this.playTone(659.25, 0.06, 0.26, 'sine', 0.065);
        this.playTone(783.99, 0.12, 0.3, 'sine', 0.065);
        this.playTone(1046.5, 0.18, 0.45, 'sine', 0.07);
        this.playTone(1318.5, 0.25, 0.55, 'triangle', 0.04);
        break;
    }
  }

  public playFusePass(): void {
    this.playTone(540, 0, 0.09, 'sine', 0.05, 760);
    this.playTone(810, 0.05, 0.12, 'sine', 0.045, 980);
  }

  public playPressurePop(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    // Sub-bass pressure pop
    this.playTone(180, 0, 0.35, 'sawtooth', 0.1, 42);
    this.playTone(95, 0.03, 0.45, 'sine', 0.12, 32);

    // Brief filtered noise burst
    const bufferSize = Math.floor(ctx.sampleRate * 0.18);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(750, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  public playHeartRecovered(): void {
    this.playTone(523.25, 0, 0.18, 'sine', 0.06);
    this.playTone(659.25, 0.08, 0.2, 'sine', 0.065);
    this.playTone(783.99, 0.16, 0.32, 'sine', 0.07);
  }

  public playDiveComplete(): void {
    this.playTone(392.0, 0, 0.3, 'sine', 0.055);
    this.playTone(493.88, 0.1, 0.32, 'sine', 0.06);
    this.playTone(587.33, 0.2, 0.38, 'sine', 0.06);
    this.playTone(783.99, 0.3, 0.55, 'sine', 0.065);
  }
}

export const soundFX = new AbyssalAudioEngine();
