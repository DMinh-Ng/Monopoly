// Lightweight Web Audio API sound effects (no external audio assets required)

class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (typeof document !== 'undefined' && document.hidden) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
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
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0,
    endFreq?: number,
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, endFreq),
        now + duration,
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playDiceRoll() {
    for (let i = 0; i < 6; i++) {
      this.playTone(
        180 + Math.random() * 240,
        0.045,
        'triangle',
        0.06,
        i * 0.065,
        90,
      );
    }
  }

  playStep() {
    this.playTone(460, 0.045, 'sine', 0.05, 0, 580);
  }

  playCashIn() {
    this.playTone(587.33, 0.1, 'triangle', 0.08, 0);
    this.playTone(880, 0.18, 'triangle', 0.09, 0.08);
  }

  playCashOut() {
    this.playTone(340, 0.11, 'sawtooth', 0.05, 0, 220);
    this.playTone(230, 0.14, 'sawtooth', 0.045, 0.09, 165);
  }

  playBuy() {
    this.playTone(523.25, 0.09, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.09, 'triangle', 0.08, 0.07);
    this.playTone(783.99, 0.16, 'triangle', 0.09, 0.14);
  }

  playBuild() {
    this.playTone(440, 0.08, 'square', 0.05, 0);
    this.playTone(660, 0.14, 'triangle', 0.08, 0.07);
  }

  playCard() {
    this.playTone(392, 0.08, 'sine', 0.07, 0);
    this.playTone(523.25, 0.12, 'sine', 0.08, 0.07);
  }

  playJail() {
    this.playTone(220, 0.18, 'sawtooth', 0.07, 0, 140);
    this.playTone(150, 0.28, 'sawtooth', 0.07, 0.16, 110);
  }

  playBid() {
    this.playTone(620, 0.07, 'triangle', 0.06, 0, 740);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.24, 'triangle', 0.1, idx * 0.12);
    });
  }

  playBankrupt() {
    const notes = [330, 293.66, 261.63, 196];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.2, 'sawtooth', 0.06, idx * 0.13);
    });
  }
}

export const sound = new SoundEngine();
