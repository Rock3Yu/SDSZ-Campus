/**
 * Picks the pixel ratio from frame times. Drops while frames are slow, climbs back once they
 * have been smooth for a while, and waits longer before each retry that did not work out.
 */
export class Quality {
  constructor(max, min = 1, step = .35) { Object.assign(this, { max, min, step, ratio: max, t: 0, avg: 1 / 60, slow: 0, good: 0, wait: 8, up: -99, ref: 0, hold: 0 }); }
  /** feed one frame time in seconds; returns the new ratio when it changes, otherwise 0 */
  frame(raw) {
    if (raw >= .5) { this.slow = this.good = 0; return 0; } // tab switch or a long stall says nothing about the GPU
    this.t += raw; this.avg += (raw - this.avg) * .05;
    this.slow = raw > 1 / 38 ? this.slow + 1 : Math.max(0, this.slow - 2);
    this.good = raw < 1 / 50 ? this.good + raw : Math.max(0, this.good - .5);
    if (this.slow > 70 && this.t > this.hold) {
      this.slow = this.good = 0;
      if (this.ratio > this.min) {
        if (this.ratio === this.max) this.ref = this.avg;
        if (this.t - this.up < 6) this.wait = Math.min(120, this.wait * 2);
        return this.ratio = Math.max(this.min, this.ratio - this.step);
      }
      // Fewer pixels did not help (e.g. a battery saver capping the frame rate), so stay sharp.
      if (this.max > this.min && this.avg > this.ref * .9) { this.hold = this.t + 600; return this.ratio = this.max; }
    }
    if (this.good > this.wait && this.ratio < this.max) { this.good = 0; this.up = this.t; return this.ratio = Math.min(this.max, this.ratio + this.step); }
    return 0;
  }
}
