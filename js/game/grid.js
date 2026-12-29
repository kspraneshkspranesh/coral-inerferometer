/**
 * Reef Grid Coordinate System & Cell Types for Coral Interferometer.
 */
export const CELL_TYPES = Object.freeze({
  EMPTY: "empty",
  EMITTER: "emitter",
  MIRROR: "mirror",
  SPLITTER: "splitter",
  SHIFTER: "shifter",
  RESONATOR: "resonator",
  ROCK: "rock",
  DEADZONE: "deadzone",
});

export class ReefGrid {
  /**
   * @param {number} [cols]
   * @param {number} [rows]
   */
  constructor(cols = 10, rows = 6) {
    this.cols = cols;
    this.rows = rows;
    this.cells = [];
    this.hovered = null;
    this.selected = null;

    this.layout = {
      originX: 0,
      originY: 0,
      cellSize: 64,
      boardWidth: cols * 64,
      boardHeight: rows * 64,
    };

    this.reset();
  }

  reset() {
    this.cells = Array.from({ length: this.rows }, (_, row) =>
      Array.from({ length: this.cols }, (__, col) => ({
        col,
        row,
        type: CELL_TYPES.EMPTY,
        rotation: 0, // 0, 90, 180, 270 or 45-degree steps
        locked: false,
        phaseShift: 0,
      }))
    );
    this.hovered = null;
    this.selected = null;
  }

  /**
   * Compute centered board layout within canvas dimensions.
   * @param {number} width
   * @param {number} height
   */
  computeLayout(width, height) {
    const padX = 48;
    const padTop = 74;
    const padBottom = 42;
    const availW = Math.max(200, width - padX * 2);
    const availH = Math.max(160, height - padTop - padBottom);

    const cellSize = Math.floor(Math.min(availW / this.cols, availH / this.rows));
    const boardWidth = cellSize * this.cols;
    const boardHeight = cellSize * this.rows;
    const originX = Math.floor((width - boardWidth) / 2);
    const originY = Math.floor(padTop + (availH - boardHeight) / 2);

    this.layout = { originX, originY, cellSize, boardWidth, boardHeight };
    return this.layout;
  }

  /**
   * Convert canvas-space (x, y) to grid { col, row } or null if outside.
   * @param {number} x
   * @param {number} y
   */
  screenToCell(x, y) {
    const { originX, originY, cellSize } = this.layout;
    const col = Math.floor((x - originX) / cellSize);
    const row = Math.floor((y - originY) / cellSize);
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) {
      return null;
    }
    return { col, row };
  }

  /**
   * Convert grid (col, row) to canvas-space center { x, y }.
   * @param {number} col
   * @param {number} row
   */
  cellToScreenCenter(col, row) {
    const { originX, originY, cellSize } = this.layout;
    return {
      x: originX + (col + 0.5) * cellSize,
      y: originY + (row + 0.5) * cellSize,
    };
  }

  /**
   * @param {number} col
   * @param {number} row
   */
  getCell(col, row) {
    if (col < 0 || col >= this.cols || row < 0 || row >= this.rows) {
      return null;
    }
    return this.cells[row][col];
  }

  /**
   * @param {number} col
   * @param {number} row
   * @param {Partial<object>} patch
   */
  setCell(col, row, patch) {
    const cell = this.getCell(col, row);
    if (!cell) return null;
    Object.assign(cell, patch);
    return cell;
  }
}
