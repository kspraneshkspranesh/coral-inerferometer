import { CanvasManager } from "./engine/canvas.js";
import { GameLoop } from "./engine/loop.js";

/**
 * Coral Interferometer — Phase 2 Entry Point
 * Initializes DPR-aware 2D canvas scaling and the requestAnimationFrame loop.
 */

const canvasEl = document.getElementById("game-canvas");
const canvasMgr = new CanvasManager(canvasEl);

let pulsePhase = 0;

function update(dt) {
  pulsePhase += dt * 1.4;
}

function render(elapsed, fps) {
  const { ctx, width, height, dpr } = canvasMgr;
  const cx = width / 2;
  const cy = height / 2;

  // Deep-sea backdrop gradient
  const grad = ctx.createRadialGradient(
    cx,
    cy * 0.9,
    30,
    cx,
    cy,
    Math.max(width, height) * 0.7
  );
  grad.addColorStop(0, "#0b3146");
  grad.addColorStop(1, "#030f18");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Animated concentric interferometer rings
  const baseRadius = Math.min(width, height) * 0.1;
  ctx.lineWidth = 1.5;
  for (let i = 1; i <= 4; i++) {
    const pulse = Math.sin(pulsePhase - i * 0.6) * 4;
    const alpha = 0.14 + 0.08 * Math.sin(pulsePhase - i * 0.6);
    ctx.strokeStyle = `rgba(56, 239, 212, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius * i + pulse, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Rotating phase sweep line
  const sweepAngle = elapsed * 0.75;
  const sweepRadius = baseRadius * 4;
  ctx.strokeStyle = "rgba(255, 107, 139, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(
    cx + Math.cos(sweepAngle) * sweepRadius,
    cy + Math.sin(sweepAngle) * sweepRadius
  );
  ctx.stroke();

  // Title text
  ctx.textAlign = "center";
  ctx.fillStyle = "#e6f7f5";
  ctx.font = "600 28px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText("CORAL INTERFEROMETER", cx, cy - 12);

  ctx.fillStyle = "#38efd4";
  ctx.font = "400 14px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText(
    "Phase 2 · Engine Loop Active · Levels: Easy | Medium | Hard",
    cx,
    cy + 20
  );

  // Telemetry corner readout
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(138, 180, 192, 0.8)";
  ctx.font = "12px Consolas, monospace";
  ctx.fillText(`${width}x${height} @ ${dpr}x DPR · ${fps} FPS`, 16, 26);
}

const loop = new GameLoop({ update, render });
loop.start();
