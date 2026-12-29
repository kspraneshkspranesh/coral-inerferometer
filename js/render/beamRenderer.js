import { normalizeCardinal } from "../game/beamEngine.js";
import { CELL_TYPES } from "../game/grid.js";
import { formatPhaseLabel } from "../game/interference.js";

/**
 * Renders coral wave emitters, optical components (mirrors, splitters),
 * and animated sinusoidal wave beams.
 */
export class BeamRenderer {
  constructor() {
    this._reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {import("../game/grid.js").ReefGrid} grid
   * @param {{ segments: Array<object> }} beamState
   * @param {number} elapsed
   */
  render(ctx, grid, beamState, elapsed) {
    const animTime = this._reducedMotion ? 0 : elapsed;
    this._renderBeams(ctx, grid, beamState.segments, animTime);
    this._renderComponents(ctx, grid, animTime);
    if (beamState.interferences) {
      this._renderInterferences(ctx, grid, beamState.interferences, animTime);
    }
  }

  _renderBeams(ctx, grid, segments, elapsed) {
    const { originX, originY, cellSize } = grid.layout;

    for (const seg of segments) {
      const x1 = originX + (seg.fromCol + 0.5) * cellSize;
      const y1 = originY + (seg.fromRow + 0.5) * cellSize;
      const x2 = originX + (seg.toCol + 0.5) * cellSize;
      const y2 = originY + (seg.toRow + 0.5) * cellSize;

      const dx = x2 - x1;
      const dy = y2 - y1;
      const length = Math.hypot(dx, dy);
      if (length < 1) continue;

      const angle = Math.atan2(dy, dx);

      ctx.save();
      ctx.translate(x1, y1);
      ctx.rotate(angle);

      // Outer bioluminescent glow
      ctx.strokeStyle = seg.color;
      ctx.globalAlpha = 0.24 * seg.amplitude;
      ctx.lineWidth = 12;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(length, 0);
      ctx.stroke();

      // Animated sinusoidal wave crest
      ctx.globalAlpha = Math.min(1, 0.4 + 0.6 * seg.amplitude);
      ctx.lineWidth = 2.2;
      ctx.shadowColor = seg.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      const waveAmp = 5 * Math.max(0.35, seg.amplitude);
      const waveFreq = 0.11;
      const speed = 7;
      for (let d = 0; d <= length; d += 4) {
        const yOff = Math.sin(d * waveFreq - elapsed * speed + seg.phase) * waveAmp;
        if (d === 0) ctx.moveTo(d, yOff);
        else ctx.lineTo(d, yOff);
      }
      ctx.stroke();

      // Crisp inner beam core
      ctx.globalAlpha = Math.min(1, 0.35 + 0.55 * seg.amplitude);
      ctx.strokeStyle = "#e6f7f5";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(length, 0);
      ctx.stroke();

      ctx.restore();
    }
  }

  _renderComponents(ctx, grid, elapsed) {
    const { cellSize } = grid.layout;

    for (let r = 0; r < grid.rows; r++) {
      for (let c = 0; c < grid.cols; c++) {
        const cell = grid.getCell(c, r);
        if (!cell || cell.type === CELL_TYPES.EMPTY) continue;

        const { x, y } = grid.cellToScreenCenter(c, r);

        if (cell.type === CELL_TYPES.EMITTER) {
          this._drawEmitter(ctx, x, y, cellSize, cell, elapsed);
        } else if (cell.type === CELL_TYPES.MIRROR) {
          this._drawMirror(ctx, x, y, cellSize, cell);
        } else if (cell.type === CELL_TYPES.SPLITTER) {
          this._drawSplitter(ctx, x, y, cellSize, cell);
        } else if (cell.type === CELL_TYPES.SHIFTER) {
          this._drawShifter(ctx, x, y, cellSize, cell);
        } else if (cell.type === CELL_TYPES.RESONATOR) {
          this._drawResonator(ctx, x, y, cellSize, cell, elapsed);
        } else if (cell.type === CELL_TYPES.ROCK) {
          this._drawRock(ctx, x, y, cellSize);
        } else if (cell.type === CELL_TYPES.DEADZONE) {
          this._drawDeadzone(ctx, x, y, cellSize, cell, elapsed);
        }

        if (cell.locked && cell.type !== CELL_TYPES.ROCK && cell.type !== CELL_TYPES.DEADZONE) {
          this._drawLockPin(ctx, x, y, cellSize);
        }
      }
    }
  }

  _drawLockPin(ctx, x, y, cellSize) {
    const offset = cellSize * 0.34;
    ctx.save();
    ctx.fillStyle = "rgba(138, 180, 192, 0.85)";
    ctx.strokeStyle = "#041019";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x + offset, y - offset, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawEmitter(ctx, x, y, cellSize, cell, elapsed) {
    const radius = cellSize * 0.3;
    const color = cell.color || "#38efd4";
    const rad = ((cell.rotation || 0) * Math.PI) / 180;
    const pulse = 1 + Math.sin(elapsed * 4) * 0.08;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rad);

    ctx.fillStyle = "rgba(8, 36, 52, 0.95)";
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(radius * 0.55, -radius * 0.32);
    ctx.lineTo(radius * 1.15, 0);
    ctx.lineTo(radius * 0.55, radius * 0.32);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#e6f7f5";
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.35 * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawMirror(ctx, x, y, cellSize, cell) {
    const isSlash = normalizeCardinal(cell.rotation || 0) % 180 === 0;
    const len = cellSize * 0.34;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(isSlash ? -Math.PI / 4 : Math.PI / 4);

    // Coral mounting node
    ctx.fillStyle = "rgba(10, 42, 60, 0.9)";
    ctx.strokeStyle = "rgba(138, 180, 192, 0.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, cellSize * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Reflective crystal blade
    ctx.strokeStyle = "#b8f7ef";
    ctx.shadowColor = "#38efd4";
    ctx.shadowBlur = 8;
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.lineTo(len, 0);
    ctx.stroke();

    ctx.restore();
  }

  _drawSplitter(ctx, x, y, cellSize, cell) {
    const isSlash = normalizeCardinal(cell.rotation || 0) % 180 === 0;
    const half = cellSize * 0.28;

    ctx.save();
    ctx.translate(x, y);

    // Translucent prism housing
    ctx.fillStyle = "rgba(56, 239, 212, 0.12)";
    ctx.strokeStyle = "rgba(255, 209, 102, 0.75)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -half);
    ctx.lineTo(half, 0);
    ctx.lineTo(0, half);
    ctx.lineTo(-half, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Half-silvered internal diagonal
    ctx.rotate(isSlash ? -Math.PI / 4 : Math.PI / 4);
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(-half * 0.85, 0);
    ctx.lineTo(half * 0.85, 0);
    ctx.stroke();

    ctx.restore();
  }

  _drawShifter(ctx, x, y, cellSize, cell) {
    const r = cellSize * 0.27;
    const label = formatPhaseLabel(cell.phaseShift ?? 0);

    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = "rgba(38, 22, 68, 0.88)";
    ctx.strokeStyle = "#b388ff";
    ctx.shadowColor = "#b388ff";
    ctx.shadowBlur = 10;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#e6f7f5";
    ctx.font = `600 ${Math.max(10, Math.round(cellSize * 0.2))}px Consolas, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 0, 1);

    ctx.restore();
  }

  _drawResonator(ctx, x, y, cellSize, cell, elapsed) {
    const r = cellSize * 0.33;
    const charge = Math.max(0, Math.min(1, cell.charge ?? 0));
    const satisfied = Boolean(cell.satisfied);
    const baseColor = cell.invertGoal ? "#ff6b8b" : "#38efd4";

    ctx.save();
    ctx.translate(x, y);

    // Outer coral petals (bloom as charge approaches 1)
    const petalCount = 6;
    for (let i = 0; i < petalCount; i++) {
      const a = (i * Math.PI * 2) / petalCount + elapsed * (satisfied ? 0.8 : 0.15);
      const dist = r * (0.62 + charge * 0.25);
      const px = Math.cos(a) * dist;
      const py = Math.sin(a) * dist;
      ctx.fillStyle = satisfied
        ? "rgba(56, 239, 212, 0.85)"
        : "rgba(138, 180, 192, 0.28)";
      ctx.beginPath();
      ctx.arc(px, py, r * (0.16 + charge * 0.08), 0, Math.PI * 2);
      ctx.fill();
    }

    // Core housing
    ctx.fillStyle = "rgba(6, 26, 38, 0.92)";
    ctx.strokeStyle = satisfied ? "#ffd166" : "rgba(138, 180, 192, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Charge progress arc
    if (charge > 0.01) {
      ctx.strokeStyle = baseColor;
      ctx.shadowColor = baseColor;
      ctx.shadowBlur = 10;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * charge);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Requirement label inside core
    ctx.fillStyle = satisfied ? "#ffd166" : "#e6f7f5";
    ctx.font = `600 ${Math.max(9, Math.round(cellSize * 0.17))}px Consolas, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const reqText = cell.invertGoal
      ? "0×"
      : cell.requiredPhase !== null && cell.requiredPhase !== undefined
      ? formatPhaseLabel(cell.requiredPhase)
      : `${cell.requiredAmplitude ?? 0.5}`;
    ctx.fillText(reqText, 0, 1);

    ctx.restore();
  }

  _drawRock(ctx, x, y, cellSize) {
    const r = cellSize * 0.34;
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = "#162a38";
    ctx.strokeStyle = "rgba(138, 180, 192, 0.35)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    const pts = 7;
    for (let i = 0; i < pts; i++) {
      const a = (i * Math.PI * 2) / pts;
      const rad = r * (i % 2 === 0 ? 1 : 0.78);
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  _drawDeadzone(ctx, x, y, cellSize, cell, elapsed) {
    const r = cellSize * 0.32;
    const triggered = Boolean(cell.triggered);

    ctx.save();
    ctx.translate(x, y);

    // Swirling abyssal vortex
    ctx.fillStyle = triggered
      ? "rgba(255, 60, 100, 0.28)"
      : "rgba(32, 8, 24, 0.85)";
    ctx.strokeStyle = triggered ? "#ff3b6b" : "rgba(255, 107, 139, 0.55)";
    ctx.shadowColor = "#ff3b6b";
    ctx.shadowBlur = triggered ? 16 : 6;
    ctx.lineWidth = triggered ? 2.5 : 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotating inner hazard arcs
    ctx.rotate(elapsed * (triggered ? 4 : 1.2));
    ctx.strokeStyle = triggered ? "#ffd166" : "rgba(255, 107, 139, 0.65)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.55, i * Math.PI, i * Math.PI + Math.PI * 0.65);
      ctx.stroke();
    }

    ctx.restore();
  }

  _renderInterferences(ctx, grid, interferences, elapsed) {
    const { cellSize } = grid.layout;
    for (const [key, info] of interferences.entries()) {
      if (info.count < 2) continue;
      const [col, row] = key.split(",").map(Number);
      const { x, y } = grid.cellToScreenCenter(col, row);
      const pulse = cellSize * (0.36 + 0.04 * Math.sin(elapsed * 6));

      ctx.save();
      ctx.lineWidth = 2;
      if (info.interferenceType === "constructive") {
        ctx.strokeStyle = "rgba(56, 239, 212, 0.85)";
      } else if (info.interferenceType === "destructive") {
        ctx.strokeStyle = "rgba(255, 107, 139, 0.8)";
        ctx.setLineDash([4, 4]);
      } else {
        ctx.strokeStyle = "rgba(255, 209, 102, 0.7)";
      }
      ctx.beginPath();
      ctx.arc(x, y, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}
