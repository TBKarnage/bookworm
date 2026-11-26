class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public unlock(): void {
    if (!this.enabled) return;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // Ignore Web Audio restrictions
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.14,
    delay = 0,
  ): void {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx) return;

    try {
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio errors
    }
  }

  public playTileSelect(chainIndex: number): void {
    const scale = [330, 370, 415, 440, 494, 554, 587, 659, 740, 831, 880, 988];
    const note = scale[Math.min(chainIndex, scale.length - 1)];
    this.playTone(note, 0.11, 'triangle', 0.14);
  }

  public playBacktrack(): void {
    this.playTone(277, 0.09, 'sine', 0.1);
  }

  public playClear(): void {
    this.playTone(220, 0.1, 'sine', 0.09);
  }

  public playInvalidWord(): void {
    this.playTone(175, 0.14, 'sawtooth', 0.07, 0);
    this.playTone(146, 0.18, 'sawtooth', 0.07, 0.09);
  }

  public playWordSubmit(letterCount: number, isBonusWord: boolean): void {
    if (isBonusWord || letterCount >= 7) {
      const notes = [440, 554.37, 659.25, 880, 1108.73];
      notes.forEach((n, idx) => this.playTone(n, 0.26, 'triangle', 0.15, idx * 0.055));
    } else if (letterCount >= 5) {
      const notes = [392, 493.88, 587.33, 783.99];
      notes.forEach((n, idx) => this.playTone(n, 0.22, 'triangle', 0.14, idx * 0.05));
    } else {
      const notes = [349.23, 440, 523.25];
      notes.forEach((n, idx) => this.playTone(n, 0.16, 'sine', 0.12, idx * 0.045));
    }
  }

  public playLevelUp(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => this.playTone(n, 0.28, 'triangle', 0.16, idx * 0.075));
  }

  public playBurnWarning(): void {
    this.playTone(196, 0.15, 'sawtooth', 0.08, 0);
    this.playTone(185, 0.18, 'sawtooth', 0.08, 0.1);
  }

  public playScramble(): void {
    const notes = [320, 410, 290, 460, 350];
    notes.forEach((n, idx) => this.playTone(n, 0.08, 'triangle', 0.1, idx * 0.04));
  }

  public playGameOver(): void {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => this.playTone(n, 0.34, 'sawtooth', 0.09, idx * 0.13));
  }
}

export const soundEngine = new SoundEngine();
