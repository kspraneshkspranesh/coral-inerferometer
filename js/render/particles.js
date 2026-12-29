/**
 * Lightweight 2D particle & ripple effects system for Coral Interferometer.
 */
export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.ripples = [];
  }

  clear() {
    this.particles.length = 0;
    this.ripples.length = 0;
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {string} [color]
   * @param {number} [count]
   */
  emitSparks(x, y, color = "#38efd4", count = 10) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 45 + Math.random() * 70;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        radius: 1.8 + Math.random() * 1.8,
        color,
      });
    }
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {string} [color]
   * @param {number} [maxRadius]
   */
  emitRipple(x, y, color = "#ffd166", maxRadius = 42) {
    this.ripples.push({
      x,
      y,
      radius: 6,
      maxRadius,
      life: 0.65,
      maxLife: 0.65,
      color,
    });
  }

  /**
   * @param {number} x
   * @param {number} y
   * @param {string} [color]
   * @param {number} [count]
   */
  emitBloom(x, y, color = "#38efd4", count = 22) {
    this.emitRipple(x, y, "#ffd166", 56);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 95;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 12,
        life: 0.75 + Math.random() * 0.4,
        maxLife: 1.15,
        radius: 2.2 + Math.random() * 2.5,
        color: i % 3 === 0 ? "#ffd166" : color,
      });
    }
  }

  /** @param {number} dt */
  update(dt) {
    const drag = Math.pow(0.08, dt);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= drag;
      p.vy *= drag;
    }

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.ripples.splice(i, 1);
        continue;
      }
      const t = 1 - r.life / r.maxLife;
      r.radius = 6 + (r.maxRadius - 6) * t;
    }
  }

  /** @param {CanvasRenderingContext2D} ctx */
  render(ctx) {
    ctx.save();

    for (const r of this.ripples) {
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.globalAlpha = alpha * 0.75;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}
