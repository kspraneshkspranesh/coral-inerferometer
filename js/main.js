import { CanvasManager } from "./engine/canvas.js";
import { GameLoop } from "./engine/loop.js";
import { GAME_STATES, StateMachine } from "./engine/stateMachine.js";
import { ReefGrid } from "./game/grid.js";
import { BackdropRenderer } from "./render/backdrop.js";
import { GridRenderer } from "./render/gridRenderer.js";
import { ScreenManager } from "./ui/screens.js";

/**
 * Coral Interferometer — Phase 5 Entry Point
 * Integrates the 2D ReefGrid coordinate system and interactive hover/selection reticle.
 */

const canvasEl = document.getElementById("game-canvas");
const overlayEl = document.getElementById("ui-overlay");

const reefGrid = new ReefGrid(10, 6);
const canvasMgr = new CanvasManager(canvasEl, (w, h) => {
  reefGrid.computeLayout(w, h);
});
reefGrid.computeLayout(canvasMgr.width, canvasMgr.height);

const stateMachine = new StateMachine(GAME_STATES.MENU);
new ScreenManager(overlayEl, stateMachine);
const backdrop = new BackdropRenderer(46);
const gridRenderer = new GridRenderer();

function getCanvasCoords(event) {
  const rect = canvasEl.getBoundingClientRect();
  return {
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
    rect,
  };
}

canvasEl.addEventListener("pointermove", (event) => {
  const { x, y, rect } = getCanvasCoords(event);
  if (rect.width && rect.height) {
    backdrop.setParallaxTarget((x / rect.width) * 2 - 1, (y / rect.height) * 2 - 1);
  }
  if (stateMachine.current === GAME_STATES.PLAYING) {
    reefGrid.hovered = reefGrid.screenToCell(x, y);
  } else {
    reefGrid.hovered = null;
  }
});

canvasEl.addEventListener("pointerleave", () => {
  reefGrid.hovered = null;
});

canvasEl.addEventListener("click", (event) => {
  if (stateMachine.current !== GAME_STATES.PLAYING) return;
  const { x, y } = getCanvasCoords(event);
  const cell = reefGrid.screenToCell(x, y);
  reefGrid.selected = cell;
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
  backdrop.update(dt);
}

function render(elapsed, fps) {
  const { ctx, width, height, dpr } = canvasMgr;
  const difficulty = stateMachine.payload.difficulty || "easy";

  backdrop.render(ctx, width, height, difficulty);

  if (
    stateMachine.current === GAME_STATES.PLAYING ||
    stateMachine.current === GAME_STATES.PAUSED
  ) {
    gridRenderer.render(ctx, reefGrid, elapsed);
  }

  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(138, 180, 192, 0.75)";
  ctx.font = "12px Consolas, monospace";
  const selText = reefGrid.selected
    ? ` · Cell (${reefGrid.selected.col},${reefGrid.selected.row})`
    : "";
  ctx.fillText(
    `${width}x${height} @ ${dpr}x · ${fps} FPS · ${stateMachine.current}${selText}`,
    16,
    height - 14
  );
}

const loop = new GameLoop({ update, render });
loop.start();
