import { CanvasManager } from "./engine/canvas.js";
import { GameLoop } from "./engine/loop.js";
import { GAME_STATES, StateMachine } from "./engine/stateMachine.js";
import { ScreenManager } from "./ui/screens.js";

/**
 * Coral Interferometer — Phase 3 Entry Point
 * Wires the StateMachine and ScreenManager overlay transitions into the game loop.
 */

const canvasEl = document.getElementById("game-canvas");
const overlayEl = document.getElementById("ui-overlay");

const canvasMgr = new CanvasManager(canvasEl);
const stateMachine = new StateMachine(GAME_STATES.MENU);
new ScreenManager(overlayEl, stateMachine);

let pulsePhase = 0;

window.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (stateMachine.current === GAME_STATES.PLAYING) {
    stateMachine.transition(GAME_STATES.PAUSED);
  } else if (stateMachine.current === GAME_STATES.PAUSED) {
    stateMachine.transition(GAME_STATES.PLAYING);
  }
});

function update(dt) {
  if (stateMachine.current === GAME_STATES.PAUSED) return;
  pulsePhase += dt * 1.4;
}

function render(elapsed, fps) {
  const { ctx, width, height, dpr } = canvasMgr;
  const cx = width / 2;
  const cy = height / 2;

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

  if (stateMachine.current === GAME_STATES.PLAYING) {
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(230, 247, 245, 0.75)";
    ctx.font = "500 16px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(
      `Reef Stage Active · ${(stateMachine.payload.difficulty || "easy").toUpperCase()}`,
      cx,
      cy + 6
    );
  }

  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(138, 180, 192, 0.75)";
  ctx.font = "12px Consolas, monospace";
  ctx.fillText(
    `${width}x${height} @ ${dpr}x · ${fps} FPS · ${stateMachine.current}`,
    16,
    height - 14
  );
}

const loop = new GameLoop({ update, render });
loop.start();
