import { CELL_TYPES } from "./grid.js";

/**
 * Tracks player moves for single-step undo support.
 */
export class MoveHistory {
  constructor() {
    this._stack = [];
  }

  clear() {
    this._stack.length = 0;
  }

  get length() {
    return this._stack.length;
  }

  /**
   * @param {{ col: number, row: number, rotation: number, phaseShift: number }} entry
   */
  push(entry) {
    this._stack.push(entry);
  }

  /**
   * Undo the most recent move on the grid.
   * @param {import("./grid.js").ReefGrid} grid
   * @returns {boolean}
   */
  undo(grid) {
    const last = this._stack.pop();
    if (!last) return false;
    const cell = grid.getCell(last.col, last.row);
    if (!cell) return false;
    cell.rotation = last.rotation;
    cell.phaseShift = last.phaseShift;
    grid.selected = { col: last.col, row: last.row };
    return true;
  }
}

/**
 * Rotate or phase-shift an unlocked interactive cell, recording undo state.
 * @param {import("./grid.js").ReefGrid} grid
 * @param {{ col: number, row: number } | null} coord
 * @param {MoveHistory} history
 * @returns {boolean} True if the cell state changed
 */
export function interactWithCell(grid, coord, history) {
  if (!coord) return false;
  const cell = grid.getCell(coord.col, coord.row);
  if (!cell || cell.locked) return false;

  const prevRotation = cell.rotation ?? 0;
  const prevPhaseShift = cell.phaseShift ?? 0;

  if (cell.type === CELL_TYPES.SHIFTER) {
    history.push({
      col: coord.col,
      row: coord.row,
      rotation: prevRotation,
      phaseShift: prevPhaseShift,
    });
    cell.phaseShift = (prevPhaseShift + Math.PI / 2) % (Math.PI * 2);
    return true;
  }

  if (
    cell.type === CELL_TYPES.EMITTER ||
    cell.type === CELL_TYPES.MIRROR ||
    cell.type === CELL_TYPES.SPLITTER
  ) {
    history.push({
      col: coord.col,
      row: coord.row,
      rotation: prevRotation,
      phaseShift: prevPhaseShift,
    });
    cell.rotation = (prevRotation + 90) % 360;
    return true;
  }

  return false;
}

/**
 * Move the keyboard selection cursor on the ReefGrid.
 * @param {import("./grid.js").ReefGrid} grid
 * @param {number} dCol
 * @param {number} dRow
 */
export function moveSelection(grid, dCol, dRow) {
  if (!grid.selected) {
    grid.selected = { col: 0, row: 0 };
    return;
  }
  const col = Math.max(0, Math.min(grid.cols - 1, grid.selected.col + dCol));
  const row = Math.max(0, Math.min(grid.rows - 1, grid.selected.row + dRow));
  grid.selected = { col, row };
}
