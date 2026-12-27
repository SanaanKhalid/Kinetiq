// Use measured frame delivery, without identifying the device or storing
// anything between visits. Pauses, seeks and tab changes are not slow frames.
const budgets = [390000, 680000, 1050000, 1550000, 2200000] as const;
export class JourneyQuality {
  private last = 0;
  private progress = 0;
  private samples = 0;
  private fast = 0;
  private tier: number;

  constructor(compact: boolean) {
    this.tier = compact ? 2 : 4;
  }

  sample(now: number, progress: number) {
    const dt = now - this.last;
    const step = progress - this.progress;
    this.last = now;
    this.progress = progress;
    if (dt <= 0 || dt > 500 || step <= 0 || step > 0.075) {
      this.samples = this.fast = 0;
      return;
    }
    // Degrade quickly on sustained stutter. Move up only after headroom
    // has held for several seconds. A tier change reallocates the target.
    this.samples = dt > 30 ? this.samples + 1 : Math.max(0, this.samples - 2);
    this.fast = dt < 20 ? this.fast + 1 : Math.max(0, this.fast - 6);
    if (this.samples >= 14 || this.fast >= 180) {
      this.tier =
        this.samples >= 14
          ? Math.max(0, this.tier - 1)
          : Math.min(budgets.length - 1, this.tier + 1);
      this.samples = this.fast = 0;
    }
  }

  get pixels() {
    return budgets[this.tier];
  }
  get economy() {
    return this.tier < 2;
  }
}

// Atlas orbiting and dragging have no playhead. Measure consecutive frames,
// excluding one-off redraws and background tabs. Keep the idle view static.
export class AtlasQuality {
  private tier = 0;
  private slow = 0;
  private fast = 0;
  private previous = 0;
  sample(now: number, active: boolean) {
    const dt = now - this.previous;
    if (!this.previous || !active || dt <= 0 || dt > 500) {
      this.slow = this.fast = 0;
    } else {
      this.slow = dt > 29 ? this.slow + 1 : Math.max(0, this.slow - 2);
      this.fast = dt < 20 ? this.fast + 1 : Math.max(0, this.fast - 6);
      if (this.slow >= 10 || this.fast >= 200) {
        this.tier =
          this.slow >= 10
            ? Math.min(3, this.tier + 1)
            : Math.max(0, this.tier - 1);
        this.slow = this.fast = 0;
      }
    }
    this.previous = active ? now : 0;
  }
  get economy() {
    return this.tier >= 2;
  }
  ratio(w: number, h: number, device: number) {
    const compact = w < 760;
    const base = Math.min(
      2.5,
      Math.max(1.5, device),
      Math.sqrt((compact ? 1350000 : 3150000) / (w * h)),
    );
    return base * [1, 0.84, 0.68, 0.53][this.tier];
  }
}
