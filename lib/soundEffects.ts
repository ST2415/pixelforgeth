class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  private lastGestureAt = -Infinity;
  private sessionConfigured = false;

  private configureSession() {
    if (this.sessionConfigured) return;
    this.sessionConfigured = true;
    // iOS Safari mutes Web Audio when the hardware silent switch is on.
    // Playback audio session keeps the game's short SFX audible on phones.
    try {
      const nav = navigator as Navigator & { audioSession?: { type: string } };
      if (nav.audioSession) nav.audioSession.type = 'playback';
    } catch {
      // Older browsers do not expose audioSession.
    }
  }

  /**
   * Call from a real user gesture (pointer/touch/click/key) so browsers allow
   * audio to start. Mobile Safari and strict autoplay policies keep a new
   * AudioContext suspended until resume() is called inside a gesture.
   */
  public unlock() {
    if (typeof window === 'undefined') return;
    this.lastGestureAt = performance.now();
    this.configureSession();
    const ctx = this.getContext();
    if (ctx && ctx.state !== 'running') {
      ctx.resume().catch(() => {});
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx && this.ctx.state === 'closed') {
      this.ctx = null;
    }
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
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

    const schedule = () => {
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
    };

    if (ctx.state === 'running') {
      schedule();
      return;
    }

    // Resume is only accepted during a real gesture. If the browser rejects it,
    // the next user interaction will unlock and play normally.
    ctx
      .resume()
      .then(() => {
        if (ctx.state === 'running') schedule();
      })
      .catch(() => {});
  }

  public playHover() {
    // Avoid creating/scheduling an AudioContext from hover before the first gesture.
    if (!this.ctx) {
      if (performance.now() - this.lastGestureAt > 1000) return;
    } else if (this.ctx.state !== 'running' && performance.now() - this.lastGestureAt > 1000) {
      return;
    }
    this.playTone(520, 0.04, 'square', 0.05);
  }

  public playClick() {
    this.playTone(660, 0.06, 'square', 0.12);
    this.playTone(880, 0.08, 'square', 0.12, 0.04);
  }

  public playHammer() {
    // เสียงตีทั่งเหล็ก 8-bit
    this.playTone(220, 0.07, 'sawtooth', 0.15);
    this.playTone(980, 0.12, 'square', 0.13, 0.02);
    this.playTone(1320, 0.15, 'triangle', 0.09, 0.04);
  }

  public playFanfare() {
    // Longer victory tune for a real level up
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, index) => {
      this.playTone(freq, 0.12, 'square', 0.11, index * 0.08);
    });
    this.playTone(1568, 0.35, 'triangle', 0.1, notes.length * 0.08);
  }

  public playLevelUp() {
    // เมโลดี้ Level Up!
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, index) => {
      this.playTone(freq, 0.14, 'square', 0.12, index * 0.09);
    });
  }
}

export const soundEngine = new RetroSoundEngine();
