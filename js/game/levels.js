import { CELL_TYPES } from "./grid.js";

/**
 * Level definitions for Coral Interferometer (Easy, Medium, Hard).
 */
export const LEVELS = {
  easy: {
    id: "easy",
    title: "Shallow Lagoon",
    cols: 10,
    rows: 6,
    parMoves: 2,
    maxMoves: null,
    hint: "Rotate both coral mirrors so the cyan beam bounces up and right into the resonator.",
    cells: [
      {
        col: 1,
        row: 4,
        type: CELL_TYPES.EMITTER,
        rotation: 0,
        phase: 0,
        amplitude: 1,
        color: "#38efd4",
        locked: true,
      },
      { col: 4, row: 4, type: CELL_TYPES.MIRROR, rotation: 90 },
      { col: 4, row: 1, type: CELL_TYPES.MIRROR, rotation: 90 },
      { col: 6, row: 4, type: CELL_TYPES.ROCK },
      { col: 3, row: 2, type: CELL_TYPES.ROCK },
      {
        col: 8,
        row: 1,
        type: CELL_TYPES.RESONATOR,
        requiredAmplitude: 0.5,
        requiredPhase: null,
      },
    ],
  },
  medium: {
    id: "medium",
    title: "Twilight Reef",
    cols: 10,
    rows: 6,
    parMoves: 4,
    maxMoves: null,
    hint: "Split the beam upward, avoid the abyssal deadzone below, and match both arms to phase π/2 at the resonator.",
    cells: [
      {
        col: 1,
        row: 3,
        type: CELL_TYPES.EMITTER,
        rotation: 0,
        phase: 0,
        amplitude: 1,
        color: "#38efd4",
        locked: true,
      },
      { col: 3, row: 3, type: CELL_TYPES.SPLITTER, rotation: 90 },
      { col: 3, row: 5, type: CELL_TYPES.DEADZONE },
      { col: 3, row: 1, type: CELL_TYPES.MIRROR, rotation: 90 },
      { col: 5, row: 1, type: CELL_TYPES.SHIFTER, phaseShift: 0 },
      { col: 7, row: 1, type: CELL_TYPES.MIRROR, rotation: 0 },
      {
        col: 5,
        row: 3,
        type: CELL_TYPES.SHIFTER,
        phaseShift: Math.PI / 2,
        locked: true,
      },
      { col: 2, row: 1, type: CELL_TYPES.ROCK },
      { col: 8, row: 3, type: CELL_TYPES.ROCK },
      {
        col: 7,
        row: 3,
        type: CELL_TYPES.RESONATOR,
        requiredAmplitude: 0.9,
        requiredPhase: Math.PI / 2,
      },
    ],
  },
  hard: {
    id: "hard",
    title: "Abyssal Trench",
    cols: 10,
    rows: 6,
    parMoves: 9,
    maxMoves: 16,
    hint: "Harmonize both emitters at the top resonator (phase π), and cancel their lower arms out of phase at the bottom node (0×).",
    cells: [
      {
        col: 0,
        row: 1,
        type: CELL_TYPES.EMITTER,
        rotation: 0,
        phase: 0,
        amplitude: 1,
        color: "#38efd4",
        locked: true,
      },
      {
        col: 0,
        row: 4,
        type: CELL_TYPES.EMITTER,
        rotation: 0,
        phase: 0,
        amplitude: 1,
        color: "#ff6b8b",
        locked: true,
      },
      // Row 1 path
      { col: 2, row: 1, type: CELL_TYPES.SPLITTER, rotation: 0 },
      { col: 5, row: 1, type: CELL_TYPES.SHIFTER, phaseShift: 0 },
      {
        col: 8,
        row: 1,
        type: CELL_TYPES.RESONATOR,
        requiredAmplitude: 0.9,
        requiredPhase: Math.PI,
      },
      // Row 2 path (from Splitter B up)
      { col: 4, row: 2, type: CELL_TYPES.MIRROR, rotation: 90 },
      { col: 6, row: 2, type: CELL_TYPES.SHIFTER, phaseShift: Math.PI / 2 },
      { col: 8, row: 2, type: CELL_TYPES.MIRROR, rotation: 90 },
      // Row 3 path (from Splitter A down)
      { col: 2, row: 3, type: CELL_TYPES.MIRROR, rotation: 0 },
      {
        col: 5,
        row: 3,
        type: CELL_TYPES.SHIFTER,
        phaseShift: Math.PI,
        locked: true,
      },
      { col: 8, row: 3, type: CELL_TYPES.MIRROR, rotation: 0 },
      // Row 4 path
      { col: 4, row: 4, type: CELL_TYPES.SPLITTER, rotation: 90 },
      {
        col: 8,
        row: 4,
        type: CELL_TYPES.RESONATOR,
        invertGoal: true,
      },
      // Obstacles & hazards
      { col: 4, row: 5, type: CELL_TYPES.DEADZONE },
      { col: 1, row: 2, type: CELL_TYPES.ROCK },
      { col: 6, row: 5, type: CELL_TYPES.ROCK },
    ],
  },
};

/**
 * Load a level definition into a ReefGrid instance.
 * @param {import("./grid.js").ReefGrid} grid
 * @param {string} levelId
 */
export function loadLevelIntoGrid(grid, levelId) {
  const level = LEVELS[levelId] || LEVELS.easy;
  grid.cols = level.cols;
  grid.rows = level.rows;
  grid.reset();

  for (const item of level.cells) {
    grid.setCell(item.col, item.row, { ...item });
  }

  return level;
}
