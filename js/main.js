import { CanvasManager } from "./engine/canvas.js";
import { GameLoop } from "./engine/loop.js";
import { GAME_STATES, StateMachine } from "./engine/stateMachine.js";
import { BackdropRenderer } from "./render/backdrop.js";
import { ScreenManager } from "./ui/screens.js";

/**
 * Coral Interferometer — Phase 4 Entry Point
 * Integrates underwater parallax backdrop, caustic rays, and bioluminescent plankton.
 */

const canvasEl = document.getElementById("game-canvas");
const overlayEl = document.getElementById("ui-overlay");

const canvasMgr = new CanvasManager(canvasEl);
const stateMachine = new StateMachine(GAME_STATES.MENU);
new ScreenManager(overlayEl, stateMachine);
const backdrop = new BackdropRenderer(46);

let pulsePhase = 0;

window.addEventListener("pointermove", (event) => {
  const rect = canvasEl.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
  backdrop.setParallaxTarget(nx, ny);
});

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
  backdrop.update(dt);
}

function render(elapsed, fps) {
  const { ctx, width, height, dpr } = canvasMgr;
  const difficulty = stateMachine.payload.difficulty || "easy";

  backdrop.render(ctx, width, height, difficulty);

  const cx = width / 2;
  const cy = height / 2;

  if (stateMachine.current === GAME_STATES.PLAYING) {
    const baseRadius = Math.min(width, height) * 0.1;
    ctx.lineWidth = 1.5;
    for (let i = 1; i <= 3; i++) {
      const pulse = Math.sin(pulsePhase - i * 0.6) * 4;
      const alpha = 0.14 + 0.08 * Math.sin(pulsePhase - i * 0.6);
      ctx.strokeStyle = `rgba(56, 239, 212, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius * i + pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(230, 247, 245, 0.8)";
    ctx.font = "500 16px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(
      `Reef Stage Active · ${difficulty.toUpperCase()}`,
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
