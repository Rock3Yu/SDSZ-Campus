/**
 * Picks the pixel ratio from frame times. It learns the display's own refresh interval, drops when frames keep
 * missing it, and climbs back once they have been on time for a while, but only while the player stands still,
 * because changing the resolution costs one slow frame. Each retry that does not work out waits longer.
 */
export class Quality {
  constructor(max, min = 1, step = .25) { Object.assign(this, { max, min, step, ratio: max, t: 0, avg: 1 / 60, beat: 1 / 60, a: 0, b: 0, slow: 0, good: 0, wait: 15, up: -99, ref: 0, hold: 0 }); }
  /** feed one frame time in seconds; returns the new ratio when it changes, otherwise 0 */
  frame(raw, calm = true) {
    if (raw >= .5) { this.slow = this.good = 0; return 0; } // tab switch or a long stall says nothing about the GPU
    // the shortest interval that shows up three times running is the refresh rate; it drifts up slowly if the display changes
    this.beat = Math.min(this.beat * 1.0002, Math.max(raw, this.a, this.b, 1 / 165)); this.a = this.b; this.b = raw;
    this.t += raw; this.avg += (raw - this.avg) * .05;
    const late = Math.min(1 / 38, this.beat * 1.35); this.slow = raw > late ? this.slow + raw : Math.max(0, this.slow - raw * .5);
    this.good = raw < late ? this.good + raw : Math.max(0, this.good - .3);
    if (this.slow > 1.2 && this.t > this.hold) {
      this.slow = this.good = 0;
      if (this.ratio > this.min) {
        if (this.ratio === this.max) this.ref = this.avg;
        if (this.t - this.up < 8) this.wait = Math.min(600, this.wait * 3);
        return this.ratio = Math.max(this.min, this.ratio - this.step);
      }
      // Fewer pixels did not help (e.g. a battery saver capping the frame rate), so stay sharp.
      if (this.max > this.min && this.avg > this.ref * .9) { this.hold = this.t + 600; this.beat = this.avg; return this.ratio = this.max; }
    }
    if (calm && this.good > this.wait && this.ratio < this.max) { this.good = 0; this.up = this.t; return this.ratio = Math.min(this.max, this.ratio + this.step); }
    return 0;
  }
}
