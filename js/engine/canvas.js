/**
 * DPR-aware 2D Canvas Manager.
 * Keeps logical CSS pixel coordinates consistent across high-DPI displays
 * and automatically resizes when the stage container changes.
 */
export class CanvasManager {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {(width: number, height: number, dpr: number) => void} [onResize]
   */
  constructor(canvas, onResize) {
    if (!canvas) {
      throw new Error("CanvasManager requires a valid <canvas> element.");
    }
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.onResize = onResize;

    this.width = 960;
    this.height = 600;
    this.dpr = 1;

    this._handleResize = this.resize.bind(this);
    this._observer = null;

    this.resize();
    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener("resize", this._handleResize);
    if (typeof ResizeObserver !== "undefined" && this.canvas.parentElement) {
      this._observer = new ResizeObserver(this._handleResize);
      this._observer.observe(this.canvas.parentElement);
    }
  }

  /** Recalculate backing store dimensions using clamped devicePixelRatio. */
  resize() {
    const parent = this.canvas.parentElement;
    const rect = parent
      ? parent.getBoundingClientRect()
      : this.canvas.getBoundingClientRect();

    const width = Math.max(320, Math.floor(rect.width));
    const height = Math.max(240, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.width = width;
    this.height = height;
    this.dpr = dpr;

    this.canvas.width = Math.floor(width * dpr);
    this.canvas.height = Math.floor(height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (this.onResize) {
      this.onResize(width, height, dpr);
    }
  }

  destroy() {
    window.removeEventListener("resize", this._handleResize);
    if (this._observer) {
      this._observer.disconnect();
      this._observer = null;
    }
  }
}
