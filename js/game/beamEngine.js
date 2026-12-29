import { CELL_TYPES } from "./grid.js";
import { normalizePhase, superposeWaves } from "./interference.js";

/**
 * Cardinal direction vectors keyed by rotation in degrees.
 */
export const DIR_VECTORS = Object.freeze({
  0: { dc: 1, dr: 0 },
  90: { dc: 0, dr: 1 },
  180: { dc: -1, dr: 0 },
  270: { dc: 0, dr: -1 },
});

/**
 * Normalize any angle in degrees to 0, 90, 180, or 270.
 * @param {number} deg
 */
export function normalizeCardinal(deg) {
  const snapped = Math.round(deg / 90) * 90;
  return ((snapped % 360) + 360) % 360;
}

/**
 * Compute reflected cardinal direction for a diagonal mirror/splitter.
 * rotation % 180 === 0  -> '/' orientation
 * rotation % 180 === 90 -> '\' orientation
 * @param {number} inDir
 * @param {number} compRotation
 */
export function reflectDirection(inDir, compRotation) {
  const isSlash = normalizeCardinal(compRotation) % 180 === 0;
  if (isSlash) {
    // '/' : 0->270, 270->0, 90->180, 180->90
    const map = { 0: 270, 270: 0, 90: 180, 180: 90 };
    return map[inDir];
  }
  // '\' : 0->90, 90->0, 180->270, 270->180
  const map = { 0: 90, 90: 0, 180: 270, 270: 180 };
  return map[inDir];
}

/**
 * Trace directional wave beams from all emitters on the ReefGrid,
 * including reflections from Mirrors and splits from Beam Splitters.
 * @param {import("./grid.js").ReefGrid} grid
 * @returns {{ segments: Array<object>, arrivals: Map<string, Array<object>> }}
 */
export function traceBeams(grid) {
  const segments = [];
  const arrivals = new Map();
  const queue = [];
  const visited = new Set();

  const maxSteps = grid.cols * grid.rows + 4;
  const maxRays = 128;
  const minAmplitude = 0.12;

  for (let r = 0; r < grid.rows; r++) {
    for (let c = 0; c < grid.cols; c++) {
      const cell = grid.getCell(c, r);
      if (cell && cell.type === CELL_TYPES.EMITTER) {
        queue.push({
          col: c,
          row: r,
          dir: normalizeCardinal(cell.rotation || 0),
          phase: cell.phase ?? 0,
          amplitude: cell.amplitude ?? 1,
          color: cell.color || "#38efd4",
        });
      }
    }
  }

  let processedRays = 0;
  while (queue.length > 0 && processedRays < maxRays) {
    const ray = queue.shift();
    processedRays++;

    if (ray.amplitude < minAmplitude) continue;

    const visitKey = `${ray.col},${ray.row},${ray.dir},${Math.round(ray.phase * 100)}`;
    if (visited.has(visitKey)) continue;
    visited.add(visitKey);

    const vec = DIR_VECTORS[ray.dir];
    let c = ray.col;
    let r = ray.row;
    let steps = 0;

    while (steps < maxSteps) {
      const nextC = c + vec.dc;
      const nextR = r + vec.dr;
      const nextCell = grid.getCell(nextC, nextR);

      if (!nextCell) {
        segments.push({
          fromCol: ray.col,
          fromRow: ray.row,
          toCol: c + vec.dc * 0.5,
          toRow: r + vec.dr * 0.5,
          dir: ray.dir,
          phase: ray.phase,
          amplitude: ray.amplitude,
          color: ray.color,
          hitEdge: true,
        });
        break;
      }

      c = nextC;
      r = nextR;
      steps++;

      if (nextCell.type === CELL_TYPES.EMPTY) {
        continue;
      }

      segments.push({
        fromCol: ray.col,
        fromRow: ray.row,
        toCol: c,
        toRow: r,
        dir: ray.dir,
        phase: ray.phase,
        amplitude: ray.amplitude,
        color: ray.color,
        hitEdge: false,
      });

      if (nextCell.type === CELL_TYPES.MIRROR) {
        const outDir = reflectDirection(ray.dir, nextCell.rotation || 0);
        queue.push({
          col: c,
          row: r,
          dir: outDir,
          phase: ray.phase,
          amplitude: ray.amplitude,
          color: ray.color,
        });
      } else if (nextCell.type === CELL_TYPES.SPLITTER) {
        const splitAmp = ray.amplitude * 0.5;
        const reflectedDir = reflectDirection(ray.dir, nextCell.rotation || 0);
        // Transmitted straight
        queue.push({
          col: c,
          row: r,
          dir: ray.dir,
          phase: ray.phase,
          amplitude: splitAmp,
          color: ray.color,
        });
        // Reflected 90 deg
        queue.push({
          col: c,
          row: r,
          dir: reflectedDir,
          phase: ray.phase,
          amplitude: splitAmp,
          color: ray.color,
        });
      } else if (nextCell.type === CELL_TYPES.SHIFTER) {
        const shift = nextCell.phaseShift ?? Math.PI / 2;
        queue.push({
          col: c,
          row: r,
          dir: ray.dir,
          phase: normalizePhase(ray.phase + shift),
          amplitude: ray.amplitude,
          color: ray.color,
        });
      } else {
        const key = `${c},${r}`;
        if (!arrivals.has(key)) arrivals.set(key, []);
        arrivals.get(key).push({
          dir: ray.dir,
          phase: ray.phase,
          amplitude: ray.amplitude,
          color: ray.color,
        });
      }
      break;
    }
  }

  const interferences = new Map();
  for (const [key, waves] of arrivals.entries()) {
    interferences.set(key, superposeWaves(waves));
  }

  return { segments, arrivals, interferences };
}
