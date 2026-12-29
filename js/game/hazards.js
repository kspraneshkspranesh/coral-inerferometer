import { CELL_TYPES } from "./grid.js";

/**
 * Evaluate abyssal deadzone hazards against the current beam interference state.
 * A deadzone triggers if an uncancelled wave (netAmplitude > 0.15) strikes it.
 * @param {import("./grid.js").ReefGrid} grid
 * @param {{ interferences: Map<string, object> }} beamState
 */
export function evaluateHazards(grid, beamState) {
  let total = 0;
  let triggeredCount = 0;

  for (let r = 0; r < grid.rows; r++) {
    for (let c = 0; c < grid.cols; c++) {
      const cell = grid.getCell(c, r);
      if (!cell || cell.type !== CELL_TYPES.DEADZONE) continue;

      total++;
      const info = beamState.interferences?.get(`${c},${r}`);
      const hit = Boolean(info && info.netAmplitude > 0.15);
      cell.triggered = hit;
      if (hit) triggeredCount++;
    }
  }

  return {
    total,
    triggeredCount,
    safe: triggeredCount === 0,
  };
}
