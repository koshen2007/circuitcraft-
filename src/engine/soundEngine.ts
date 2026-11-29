/**
 * Lightweight Web Audio API hardware sound synthesizer.
 * Zero external audio assets required; safely no-ops in non-browser/SSR or muted modes.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private buzzerTimer: number | null = null;
  private buzzerActive = false;
  private lofiPlaying = false;
  private lofiTimer: number | null = null;
  private lofiStep = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    if (next) {
      this.stopBuzzerLoop();
      this.stopLofi();
    } else if (this.buzzerActive) {
      this.startBuzzerLoop();
    }
  }

  public isLofiPlaying(): boolean {
    return this.lofiPlaying;
  }

  private playLofiChord(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.lofiPlaying) return;
    // Warm Rhodes-like Maj7 / Min9 progression (Fmaj7 -> Em7 -> Dm9 -> Cmaj7)
    const chords = [
      [174.61, 220.0, 261.63, 329.63],
      [164.81, 196.0, 246.94, 293.66],
      [146.83, 174.61, 220.0, 261.63],
      [130.81, 196.0, 246.94, 329.63],
    ];
    const chord = chords[this.lofiStep % chords.length];
    this.lofiStep += 1;

    try {
      const now = ctx.currentTime;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, now);
      filter.Q.setValueAtTime(0.8, now);
      filter.connect(ctx.destination);

      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime((idx - 1.5) * 4, now);

        const attack = now + idx * 0.04;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.018, attack + 0.18);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 2.75);

        osc.connect(gain).connect(filter);
        osc.start(attack);
        osc.stop(now + 2.85);
      });
    } catch {
      // ignore audio failures
    }
  }

  public startLofi(): void {
    if (this.lofiPlaying || typeof window === 'undefined') return;
    if (this.muted) this.muted = false;
    this.lofiPlaying = true;
    this.playLofiChord();
    this.lofiTimer = window.setInterval(() => {
      if (!this.lofiPlaying || this.muted) {
        this.stopLofi();
        return;
      }
      this.playLofiChord();
    }, 2900);
  }

  public stopLofi(): void {
    this.lofiPlaying = false;
    if (this.lofiTimer !== null) {
      clearInterval(this.lofiTimer);
      this.lofiTimer = null;
    }
  }

  public toggleLofi(): boolean {
    if (this.lofiPlaying) {
      this.stopLofi();
      return false;
    }
    this.startLofi();
    return true;
  }

  public playSolderSnap(): void {
    // Selection and click audio disabled per UX preference.
  }

  public playWireSnap(): void {
    // Selection and wire-snap audio disabled per UX preference.
  }

  public playUiClick(): void {
    // Selection and click audio disabled per UX preference.
  }

  public playSuccessChime(): void {
    // Selection and completion chimes disabled per UX preference.
  }

  public playShortCircuitAlert(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.linearRampToValueAtTime(140, now + 0.24);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.27);
    } catch {
      // ignore
    }
  }

  private playSingleBeep(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(880, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    } catch {
      // ignore
    }
  }

  private startBuzzerLoop(): void {
    if (this.buzzerTimer !== null || this.muted || typeof window === 'undefined') return;
    this.playSingleBeep();
    this.buzzerTimer = window.setInterval(() => {
      if (!this.buzzerActive || this.muted) {
        this.stopBuzzerLoop();
        return;
      }
      this.playSingleBeep();
    }, 520);
  }

  private stopBuzzerLoop(): void {
    if (this.buzzerTimer !== null) {
      clearInterval(this.buzzerTimer);
      this.buzzerTimer = null;
    }
  }

  public setBuzzerState(active: boolean): void {
    this.buzzerActive = active;
    if (active && !this.muted) {
      this.startBuzzerLoop();
    } else {
      this.stopBuzzerLoop();
    }
  }
}

export const soundEngine = new SoundEngine();
