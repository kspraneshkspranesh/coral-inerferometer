import { SoundEngine } from "./audio/synth.js";
import { CanvasManager } from "./engine/canvas.js";
import { GameLoop } from "./engine/loop.js";
import { GAME_STATES, StateMachine } from "./engine/stateMachine.js";
import { traceBeams } from "./game/beamEngine.js";
import {
  interactWithCell,
  MoveHistory,
  moveSelection,
} from "./game/controls.js";
import { CELL_TYPES, ReefGrid } from "./game/grid.js";
import { evaluateHazards } from "./game/hazards.js";
import { loadLevelIntoGrid } from "./game/levels.js";
import { calculateScoreAndStars, saveLevelResult } from "./game/progress.js";
import { evaluateResonators } from "./game/resonator.js";
import { BackdropRenderer } from "./render/backdrop.js";
import { BeamRenderer } from "./render/beamRenderer.js";
import { GridRenderer } from "./render/gridRenderer.js";
import { OscilloscopeRenderer } from "./render/oscilloscope.js";
import { ParticleSystem } from "./render/particles.js";
import { ScreenManager } from "./ui/screens.js";

/**
 * Coral Interferometer — Phase 6 Entry Point
 * Adds coral wave emitters, directional beam propagation, and animated wave rays.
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
const beamRenderer = new BeamRenderer();
const oscilloscope = new OscilloscopeRenderer();
const particles = new ParticleSystem();
const moveHistory = new MoveHistory();
const sound = new SoundEngine();

let beamState = { segments: [], arrivals: new Map(), interferences: new Map() };
let resonatorStatus = { total: 0, satisfiedCount: 0, allSatisfied: false };
let hazardStatus = { total: 0, triggeredCount: 0, safe: true };
let currentLevel = null;
let movesUsed = 0;
let victoryTriggered = false;

function updateMoveHud() {
  const el = document.getElementById("hud-moves");
  if (!el || !currentLevel) return;
  el.textContent = currentLevel.maxMoves
    ? `Moves: ${movesUsed}/${currentLevel.maxMoves}`
    : `Moves: ${movesUsed}`;
}

function recalcBeams() {
  beamState = traceBeams(reefGrid);
  resonatorStatus = evaluateResonators(reefGrid, beamState);
  hazardStatus = evaluateHazards(reefGrid, beamState);
}

function startLevel(difficulty = "easy") {
  victoryTriggered = false;
  movesUsed = 0;
  moveHistory.clear();
  particles.clear();
  currentLevel = loadLevelIntoGrid(reefGrid, difficulty);
  stateMachine.payload.moves = 0;
  stateMachine.payload.maxMoves = currentLevel.maxMoves;
  stateMachine.payload.hint = currentLevel.hint;
  reefGrid.computeLayout(canvasMgr.width, canvasMgr.height);
  recalcBeams();
  updateMoveHud();
}

startLevel("easy");

stateMachine.subscribe((next, prev, payload) => {
  if (next === GAME_STATES.PLAYING && prev !== GAME_STATES.PAUSED) {
    startLevel(payload.difficulty || "easy");
  }
});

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

function applyMoveOnCell(coord) {
  const prevHazards = hazardStatus.triggeredCount;
  const targetCell = coord ? reefGrid.getCell(coord.col, coord.row) : null;
  if (!interactWithCell(reefGrid, coord, moveHistory)) return;

  if (targetCell?.type === CELL_TYPES.SHIFTER) {
    sound.playShift();
  } else {
    sound.playRotate();
  }

  const center = reefGrid.cellToScreenCenter(coord.col, coord.row);
  particles.emitSparks(
    center.x,
    center.y,
    targetCell?.type === CELL_TYPES.SHIFTER ? "#b388ff" : "#38efd4"
  );

  movesUsed++;
  recalcBeams();
  for (const [key, info] of beamState.interferences.entries()) {
    if (info.count >= 2) {
      const [c, r] = key.split(",").map(Number);
      const pos = reefGrid.cellToScreenCenter(c, r);
      const rColor =
        info.interferenceType === "constructive" ? "#38efd4" : "#ff6b8b";
      particles.emitRipple(pos.x, pos.y, rColor, 38);
    }
  }
  if (hazardStatus.triggeredCount > prevHazards) {
    sound.playHazard();
  }
  updateMoveHud();
  if (
    currentLevel?.maxMoves &&
    movesUsed >= currentLevel.maxMoves &&
    !(resonatorStatus.allSatisfied && hazardStatus.safe)
  ) {
    stateMachine.transition(GAME_STATES.GAME_OVER);
  }
}

function undoLastMove() {
  if (stateMachine.current !== GAME_STATES.PLAYING) return;
  if (!moveHistory.undo(reefGrid)) return;
  sound.playUndo();
  movesUsed = Math.max(0, movesUsed - 1);
  recalcBeams();
  updateMoveHud();
}

canvasEl.addEventListener("click", (event) => {
  if (stateMachine.current !== GAME_STATES.PLAYING) return;
  const { x, y } = getCanvasCoords(event);
  const coord = reefGrid.screenToCell(x, y);
  reefGrid.selected = coord;
  applyMoveOnCell(coord);
});

function toggleMute() {
  const muted = sound.toggleMute();
  stateMachine.payload.muted = muted;
  const btn = document.getElementById("btn-mute");
  if (btn) btn.textContent = muted ? "Sound: Off" : "Sound: On";
}

window.addEventListener("reef:toggleMute", toggleMute);
window.addEventListener("reef:undo", undoLastMove);
window.addEventListener("reef:reset", () => {
  if (stateMachine.current !== GAME_STATES.PLAYING) return;
  startLevel(stateMachine.payload.difficulty || "easy");
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (stateMachine.current === GAME_STATES.PLAYING) {
      stateMachine.transition(GAME_STATES.PAUSED);
    } else if (stateMachine.current === GAME_STATES.PAUSED) {
      stateMachine.transition(GAME_STATES.PLAYING);
    }
    return;
  }

  if (stateMachine.current !== GAME_STATES.PLAYING) return;

  const key = event.key.toLowerCase();
  if (key === "arrowup" || key === "w") {
    event.preventDefault();
    moveSelection(reefGrid, 0, -1);
  } else if (key === "arrowdown" || key === "s") {
    event.preventDefault();
    moveSelection(reefGrid, 0, 1);
  } else if (key === "arrowleft" || key === "a") {
    event.preventDefault();
    moveSelection(reefGrid, -1, 0);
  } else if (key === "arrowright" || key === "d") {
    event.preventDefault();
    moveSelection(reefGrid, 1, 0);
  } else if (key === "r" || key === "enter" || key === " ") {
    event.preventDefault();
    applyMoveOnCell(reefGrid.selected);
  } else if (key === "z") {
    event.preventDefault();
    undoLastMove();
  } else if (key === "m") {
    event.preventDefault();
    toggleMute();
  } else if (key === "h") {
    event.preventDefault();
    window.dispatchEvent(new CustomEvent("reef:toggleHint"));
  } else if (key === "?" || key === "/") {
    event.preventDefault();
    window.dispatchEvent(new CustomEvent("reef:toggleGuide"));
  }
});

function update(dt) {
  if (stateMachine.current === GAME_STATES.PAUSED) return;
  backdrop.update(dt);
  particles.update(dt);

  if (stateMachine.current === GAME_STATES.PLAYING) {
    let allCharged = resonatorStatus.allSatisfied;
    for (let r = 0; r < reefGrid.rows; r++) {
      for (let c = 0; c < reefGrid.cols; c++) {
        const cell = reefGrid.getCell(c, r);
        if (!cell || cell.type !== CELL_TYPES.RESONATOR) continue;
        const prevCharge = cell.charge ?? 0;
        const target = cell.satisfied ? 1 : 0;
        const speed = cell.satisfied ? 1.8 : 2.5;
        if (cell.charge < target) {
          cell.charge = Math.min(1, cell.charge + dt * speed);
        } else if (cell.charge > target) {
          cell.charge = Math.max(0, cell.charge - dt * speed);
        }
        if (prevCharge < 0.98 && cell.charge >= 0.98) {
          const pos = reefGrid.cellToScreenCenter(c, r);
          particles.emitBloom(pos.x, pos.y, cell.invertGoal ? "#ff6b8b" : "#38efd4");
        }
        if (cell.charge < 0.98) allCharged = false;
      }
    }

    if (allCharged && hazardStatus.safe && !victoryTriggered) {
      victoryTriggered = true;
      sound.playResonanceChord();
      const diff = stateMachine.payload.difficulty || "easy";
      const { score, stars } = calculateScoreAndStars(
        movesUsed,
        currentLevel?.parMoves ?? 2,
        diff
      );
      saveLevelResult(diff, { score, stars, moves: movesUsed });
      stateMachine.transition(GAME_STATES.VICTORY, {
        score,
        stars,
        moves: movesUsed,
        parMoves: currentLevel?.parMoves ?? 2,
      });
    }
  }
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
    beamRenderer.render(ctx, reefGrid, beamState, elapsed);
    particles.render(ctx);
    oscilloscope.render(ctx, width, height, reefGrid, beamState, elapsed);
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
