/**
 * Underwater parallax backdrop with caustic light rays,
 * silhouette reef ridges, and drifting bioluminescent plankton.
 */

const PALETTES = {
  easy: {
    top: "#0d3d56",
    bottom: "#03121c",
    ray: "rgba(56, 239, 212, 0.08)",
    ridgeBack: "rgba(10, 48, 68, 0.65)",
    ridgeFront: "rgba(6, 30, 44, 0.9)",
    plankton: ["#38efd4", "#72f5e2", "#ffd166"],
  },
  medium: {
    top: "#0a2a47",
    bottom: "#030c18",
    ray: "rgba(96, 185, 255, 0.07)",
    ridgeBack: "rgba(13, 35, 62, 0.7)",
    ridgeFront: "rgba(6, 19, 36, 0.92)",
    plankton: ["#38efd4", "#64b5f6", "#ff9e7d"],
  },
  hard: {
    top: "#16193b",
    bottom: "#02070f",
    ray: "rgba(255, 107, 139, 0.06)",
    ridgeBack: "rgba(22, 20, 48, 0.72)",
    ridgeFront: "rgba(9, 10, 24, 0.95)",
    plankton: ["#ff6b8b", "#38efd4", "#b388ff"],
  },
};

export class BackdropRenderer {
  constructor(particleCount = 44) {
    this.time = 0;
    this._reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    this.parallaxX = 0;
    this.parallaxY = 0;
    this.targetParallaxX = 0;
    this.targetParallaxY = 0;

    this.particles = Array.from({ length: particleCount }, (_, i) => {
      const depth = 0.25 + ((i * 17) % 100) / 130;
      return {
        x: Math.random(),
        y: Math.random(),
        depth,
        radius: 1 + depth * 2.2,
        speedY: 0.008 + depth * 0.016,
        wobbleFreq: 0.6 + (i % 5) * 0.25,
        wobbleAmp: 0.004 + depth * 0.006,
        phase: Math.random() * Math.PI * 2,
        colorIndex: i % 3,
      };
    });
  }

  /**
   * @param {number} normX Normalized pointer X in [-1, 1]
   * @param {number} normY Normalized pointer Y in [-1, 1]
   */
  setParallaxTarget(normX, normY) {
    this.targetParallaxX = Math.max(-1, Math.min(1, normX));
    this.targetParallaxY = Math.max(-1, Math.min(1, normY));
  }

  /** @param {number} dt */
  update(dt) {
    if (this._reducedMotion) return;
    this.time += dt;

    // Smoothly ease parallax offset
    const ease = 1 - Math.exp(-dt * 4);
    this.parallaxX += (this.targetParallaxX - this.parallaxX) * ease;
    this.parallaxY += (this.targetParallaxY - this.parallaxY) * ease;

    for (const p of this.particles) {
      p.y -= p.speedY * dt;
      p.x += Math.sin(this.time * p.wobbleFreq + p.phase) * p.wobbleAmp * dt;
      if (p.y < -0.04) {
        p.y = 1.04;
        p.x = Math.random();
      }
      if (p.x < -0.04) p.x = 1.04;
      if (p.x > 1.04) p.x = -0.04;
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   * @param {string} [difficulty]
   */
  render(ctx, width, height, difficulty = "easy") {
    const palette = PALETTES[difficulty] || PALETTES.easy;

    // 1. Deep-water vertical gradient
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, palette.top);
    bg.addColorStop(1, palette.bottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // 2. Animated caustic light rays
    this._renderCausticRays(ctx, width, height, palette.ray);

    // 3. Parallax reef ridges
    this._renderRidge(
      ctx,
      width,
      height,
      0.8,
      18,
      0.008,
      this.parallaxX * 10,
      palette.ridgeBack
    );
    this._renderRidge(
      ctx,
      width,
      height,
      0.88,
      24,
      0.013,
      this.parallaxX * 22,
      palette.ridgeFront
    );

    // 4. Drifting bioluminescent plankton
    for (const p of this.particles) {
      const px = p.x * width - this.parallaxX * 26 * p.depth;
      const py = p.y * height - this.parallaxY * 14 * p.depth;
      const glow = 0.35 + 0.45 * Math.sin(this.time * 2 + p.phase);

      ctx.save();
      ctx.globalAlpha = Math.max(0.15, glow);
      ctx.fillStyle = palette.plankton[p.colorIndex];
      ctx.shadowColor = palette.plankton[p.colorIndex];
      ctx.shadowBlur = 8 * p.depth;
      ctx.beginPath();
      ctx.arc(px, py, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _renderCausticRays(ctx, width, height, rayColor) {
    ctx.save();
    for (let i = 0; i < 5; i++) {
      const sway = Math.sin(this.time * 0.4 + i * 1.3) * 45;
      const baseX = width * (0.12 + i * 0.2) + sway - this.parallaxX * 12;
      const topW = 36 + (i % 3) * 18;
      const botW = 130 + (i % 2) * 55;

      const grad = ctx.createLinearGradient(baseX, 0, baseX + 60, height * 0.85);
      grad.addColorStop(0, rayColor);
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(baseX - topW / 2, 0);
      ctx.lineTo(baseX + topW / 2, 0);
      ctx.lineTo(baseX + 80 + botW / 2, height * 0.9);
      ctx.lineTo(baseX + 80 - botW / 2, height * 0.9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _renderRidge(ctx, width, height, baseRatio, amp, freq, offsetX, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width; x += 24) {
      const wave =
        Math.sin((x + offsetX) * freq) * amp +
        Math.cos((x + offsetX) * freq * 2.1) * (amp * 0.45);
      ctx.lineTo(x, height * baseRatio + wave);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();
  }
}
