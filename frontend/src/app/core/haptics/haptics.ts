import { Service, signal } from '@angular/core';
import { prefersReducedMotion } from '../motion/reduced-motion';
import { HapticCue } from './haptic-cue';

const STORAGE_KEY = 'clinica.haptics';

const PATTERNS: Record<HapticCue, number[]> = {
  booked: [14],
  codeAccepted: [12, 70, 12],
  codeRejected: [40, 50, 40, 50, 40],
};

@Service()
export class Haptics {
  readonly supported =
    typeof navigator !== 'undefined' &&
    typeof navigator.vibrate === 'function' &&
    typeof matchMedia === 'function' &&
    matchMedia('(pointer: coarse)').matches;
  readonly #enabled = signal(this.#stored());

  readonly enabled = this.#enabled.asReadonly();

  set(enabled: boolean): void {
    this.#enabled.set(enabled);
    try {
      localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
    } catch {}
  }

  play(cue: HapticCue): void {
    if (!this.supported || !this.#enabled() || prefersReducedMotion()) {
      return;
    }
    try {
      navigator.vibrate(PATTERNS[cue]);
    } catch {}
  }

  #stored(): boolean {
    try {
      return localStorage.getItem(STORAGE_KEY) !== 'off';
    } catch {
      return true;
    }
  }
}
