import { CELL_TYPES } from "../game/grid.js";
import { formatPhaseLabel } from "../game/interference.js";

/**
 * Renders a real-time 2D interferometer oscilloscope widget showing
 * incoming waves and their superposed resultant waveform.
 */
export class OscilloscopeRenderer {
  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   * @param {import("../game/grid.js").ReefGrid} grid
   * @param {{ arrivals: Map<string, Array<object>>, interferences: Map<string, object> }} beamState
   * @param {number} elapsed
   */
  render(ctx, width, height, grid, beamState, elapsed) {
    const target = this._pickTargetCoord(grid, beamState);
    if (!target) return;

    const key = `${target.col},${target.row}`;
    const waves = beamState.arrivals?.get(key) || [];
    const info = beamState.interferences?.get(key) || {
      netAmplitude: 0,
      netPhase: 0,
      interferenceType: "none",
      count: 0,
    };

    const boxW = Math.min(240, width * 0.34);
    const boxH = 82;
    const x = width - boxW - 16;
    const y = height - boxH - 14;

    ctx.save();

    // Panel background
    ctx.fillStyle = "rgba(6, 24, 38, 0.86)";
    ctx.strokeStyle = "rgba(56, 239, 212, 0.35)";
    ctx.lineWidth = 1.2;
    this._roundRect(ctx, x, y, boxW, boxH, 10);
    ctx.fill();
    ctx.stroke();

    // Header label
    ctx.fillStyle = "#8ab4c0";
    ctx.font = "600 10px Consolas, monospace";
    ctx.textAlign = "left";
    ctx.fillText(`SCOPE (${target.col},${target.row})`, x + 10, y + 15);

    const statusColor =
      info.interferenceType === "constructive"
        ? "#38efd4"
        : info.interferenceType === "destructive"
        ? "#ff6b8b"
        : "#ffd166";

    ctx.textAlign = "right";
    ctx.fillStyle = info.count > 0 ? statusColor : "#8ab4c0";
    const summary =
      info.count > 0
        ? `A:${info.netAmplitude.toFixed(2)} φ:${formatPhaseLabel(info.netPhase)}`
        : "NO SIGNAL";
    ctx.fillText(summary, x + boxW - 10, y + 15);

    // Center baseline
    const waveLeft = x + 10;
    const waveRight = x + boxW - 10;
    const waveWidth = waveRight - waveLeft;
    const midY = y + 48;

    ctx.strokeStyle = "rgba(138, 180, 192, 0.2)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(waveLeft, midY);
    ctx.lineTo(waveRight, midY);
    ctx.stroke();

    // Individual incoming waves (subtle)
    for (const w of waves) {
      ctx.strokeStyle = w.color || "rgba(56, 239, 212, 0.4)";
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= waveWidth; i += 3) {
        const t = (i / waveWidth) * Math.PI * 4 - elapsed * 6;
        const wy = midY - Math.sin(t + (w.phase ?? 0)) * 12 * (w.amplitude ?? 1);
        if (i === 0) ctx.moveTo(waveLeft + i, wy);
        else ctx.lineTo(waveLeft + i, wy);
      }
      ctx.stroke();
    }

    // Superposed resultant wave
    ctx.globalAlpha = 1;
    ctx.strokeStyle = info.count > 0 ? statusColor : "rgba(138, 180, 192, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= waveWidth; i += 3) {
      const t = (i / waveWidth) * Math.PI * 4 - elapsed * 6;
      const wy =
        midY - Math.sin(t + info.netPhase) * 14 * Math.min(1.4, info.netAmplitude);
      if (i === 0) ctx.moveTo(waveLeft + i, wy);
      else ctx.lineTo(waveLeft + i, wy);
    }
    ctx.stroke();

    ctx.restore();
  }

  _pickTargetCoord(grid, beamState) {
    if (grid.selected) {
      const key = `${grid.selected.col},${grid.selected.row}`;
      if (beamState.arrivals?.has(key)) return grid.selected;
    }
    for (let r = 0; r < grid.rows; r++) {
      for (let c = 0; c < grid.cols; c++) {
        const cell = grid.getCell(c, r);
        if (cell && cell.type === CELL_TYPES.RESONATOR) {
          return { col: c, row: r };
        }
      }
    }
    return grid.selected;
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
