/**
 * Renders the 2D reef grid, subtle intersection nodes, and hover/selection reticles.
 */
export class GridRenderer {
  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {import("../game/grid.js").ReefGrid} grid
   * @param {number} elapsed
   */
  render(ctx, grid, elapsed) {
    const { originX, originY, cellSize, boardWidth, boardHeight } = grid.layout;

    ctx.save();

    // Board backing panel
    ctx.fillStyle = "rgba(4, 18, 29, 0.52)";
    ctx.strokeStyle = "rgba(56, 239, 212, 0.25)";
    ctx.lineWidth = 1.5;
    this._roundRect(ctx, originX - 4, originY - 4, boardWidth + 8, boardHeight + 8, 12);
    ctx.fill();
    ctx.stroke();

    // Grid lines
    ctx.strokeStyle = "rgba(56, 239, 212, 0.11)";
    ctx.lineWidth = 1;
    for (let c = 1; c < grid.cols; c++) {
      const x = originX + c * cellSize;
      ctx.beginPath();
      ctx.moveTo(x, originY);
      ctx.lineTo(x, originY + boardHeight);
      ctx.stroke();
    }
    for (let r = 1; r < grid.rows; r++) {
      const y = originY + r * cellSize;
      ctx.beginPath();
      ctx.moveTo(originX, y);
      ctx.lineTo(originX + boardWidth, y);
      ctx.stroke();
    }

    // Subtle intersection bio-dots
    ctx.fillStyle = "rgba(56, 239, 212, 0.2)";
    for (let r = 0; r <= grid.rows; r++) {
      for (let c = 0; c <= grid.cols; c++) {
        ctx.beginPath();
        ctx.arc(originX + c * cellSize, originY + r * cellSize, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Hover reticle
    if (grid.hovered) {
      this._drawReticle(ctx, grid, grid.hovered, "rgba(56, 239, 212, 0.55)", false, elapsed);
    }

    // Selection reticle
    if (grid.selected) {
      this._drawReticle(ctx, grid, grid.selected, "#ffd166", true, elapsed);
    }

    ctx.restore();
  }

  _drawReticle(ctx, grid, coord, color, isSelected, elapsed) {
    const { originX, originY, cellSize } = grid.layout;
    const pad = isSelected ? 3 + Math.sin(elapsed * 5) * 1.5 : 4;
    const x = originX + coord.col * cellSize + pad;
    const y = originY + coord.row * cellSize + pad;
    const size = cellSize - pad * 2;
    const corner = Math.max(8, size * 0.24);

    ctx.save();
    if (isSelected) {
      ctx.fillStyle = "rgba(255, 209, 102, 0.08)";
      ctx.fillRect(x, y, size, size);
    } else {
      ctx.fillStyle = "rgba(56, 239, 212, 0.07)";
      ctx.fillRect(x, y, size, size);
    }

    ctx.strokeStyle = color;
    ctx.lineWidth = isSelected ? 2.2 : 1.6;

    // 4 corner brackets
    ctx.beginPath();
    // Top-left
    ctx.moveTo(x, y + corner);
    ctx.lineTo(x, y);
    ctx.lineTo(x + corner, y);
    // Top-right
    ctx.moveTo(x + size - corner, y);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x + size, y + corner);
    // Bottom-right
    ctx.moveTo(x + size, y + size - corner);
    ctx.lineTo(x + size, y + size);
    ctx.lineTo(x + size - corner, y + size);
    // Bottom-left
    ctx.moveTo(x + corner, y + size);
    ctx.lineTo(x, y + size);
    ctx.lineTo(x, y + size - corner);
    ctx.stroke();

    ctx.restore();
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
