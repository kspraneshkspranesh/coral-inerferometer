import { CELL_TYPES } from "./grid.js";

/**
 * Compute shortest angular distance between two phases in radians.
 * @param {number} a
 * @param {number} b
 */
function phaseDiff(a, b) {
  return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
}

/**
 * Evaluate all RESONATOR cells against the current beam interference state.
 * @param {import("./grid.js").ReefGrid} grid
 * @param {{ interferences: Map<string, object> }} beamState
 */
export function evaluateResonators(grid, beamState) {
  let total = 0;
  let satisfiedCount = 0;

  for (let r = 0; r < grid.rows; r++) {
    for (let c = 0; c < grid.cols; c++) {
      const cell = grid.getCell(c, r);
      if (!cell || cell.type !== CELL_TYPES.RESONATOR) continue;

      total++;
      const info = beamState.interferences?.get(`${c},${r}`) || {
        netAmplitude: 0,
        netPhase: 0,
        count: 0,
      };

      const reqAmp = cell.requiredAmplitude ?? 0.5;
      const reqPhase = cell.requiredPhase;
      const invertGoal = Boolean(cell.invertGoal);

      let ok = false;
      if (invertGoal) {
        ok = info.count >= 2 && info.netAmplitude <= 0.15;
      } else {
        const ampOk = info.netAmplitude >= reqAmp - 0.05;
        const phaseOk =
          reqPhase === null ||
          reqPhase === undefined ||
          phaseDiff(info.netPhase, reqPhase) < 0.25;
        ok = ampOk && phaseOk;
      }

      cell.satisfied = ok;
      cell.receivedAmp = info.netAmplitude;
      cell.receivedPhase = info.netPhase;
      if (typeof cell.charge !== "number") cell.charge = 0;

      if (ok) satisfiedCount++;
    }
  }

  return {
    total,
    satisfiedCount,
    allSatisfied: total > 0 && satisfiedCount === total,
  };
}
