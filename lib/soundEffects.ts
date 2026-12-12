class RetroSoundEngine {
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    delay = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const startTime = ctx.currentTime + delay;

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration);
  }

  public playHover() {
    this.playTone(520, 0.04, 'square', 0.04);
  }

  public playClick() {
    this.playTone(660, 0.06, 'square', 0.07);
    this.playTone(880, 0.08, 'square', 0.07, 0.04);
  }

  public playHammer() {
    // เสียงตีทั่งเหล็ก 8-bit
    this.playTone(220, 0.07, 'sawtooth', 0.1);
    this.playTone(980, 0.12, 'square', 0.09, 0.02);
    this.playTone(1320, 0.15, 'triangle', 0.06, 0.04);
  }

  public playFanfare() {
    // Longer victory tune for a real level up
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, index) => {
      this.playTone(freq, 0.12, 'square', 0.07, index * 0.08);
    });
    this.playTone(1568, 0.35, 'triangle', 0.06, notes.length * 0.08);
  }

  public playLevelUp() {
    // เมโลดี้ Level Up!
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, index) => {
      this.playTone(freq, 0.14, 'square', 0.08, index * 0.09);
    });
  }
}

export const soundEngine = new RetroSoundEngine();