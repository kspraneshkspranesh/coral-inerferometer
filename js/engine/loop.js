/**
 * Fixed-cap requestAnimationFrame game loop.
 * Tracks delta time (clamped to prevent large jumps on tab switch),
 * total elapsed seconds, and smoothed FPS.
 */
export class GameLoop {
  /**
   * @param {{
   *   update: (dt: number, elapsed: number) => void,
   *   render: (elapsed: number, fps: number) => void
   * }} callbacks
   */
  constructor({ update, render }) {
    this.update = update;
    this.render = render;

    this._rafId = null;
    this._running = false;
    this._lastTime = 0;
    this.elapsed = 0;
    this.fps = 60;

    this._tick = this._tick.bind(this);
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._lastTime = performance.now();
    this._rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    this._running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  /** @param {number} now */
  _tick(now) {
    if (!this._running) return;

    const rawDt = (now - this._lastTime) / 1000;
    this._lastTime = now;

    // Clamp dt to 50ms so background tab pauses don't cause physics jumps
    const dt = Math.min(Math.max(rawDt, 0), 0.05);
    this.elapsed += dt;

    if (rawDt > 0) {
      const instantFps = 1 / rawDt;
      this.fps = this.fps * 0.9 + instantFps * 0.1;
    }

    this.update(dt, this.elapsed);
    this.render(this.elapsed, Math.round(this.fps));

    this._rafId = requestAnimationFrame(this._tick);
  }
}
