/**
 * Coral Interferometer — Phase 1 Entry Point
 * Initializes the 2D canvas and renders the standby calibration view.
 */

const canvas = document.getElementById("game-canvas");
const ctx = canvas?.getContext("2d");

function renderStandbyFrame() {
  if (!canvas || !ctx) return;

  const { width, height } = canvas;

  // Deep-sea backdrop gradient
  const grad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.45,
    30,
    width * 0.5,
    height * 0.5,
    width * 0.65
  );
  grad.addColorStop(0, "#0b3146");
  grad.addColorStop(1, "#030f18");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle calibration rings
  ctx.strokeStyle = "rgba(56, 239, 212, 0.18)";
  ctx.lineWidth = 1.5;
  for (let r = 60; r <= 240; r += 60) {
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Title text
  ctx.textAlign = "center";
  ctx.fillStyle = "#e6f7f5";
  ctx.font = "600 28px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText("CORAL INTERFEROMETER", width / 2, height / 2 - 10);

  ctx.fillStyle = "#38efd4";
  ctx.font = "400 14px 'Segoe UI', system-ui, sans-serif";
  ctx.fillText(
    "Phase 1 Initialized · Levels: Easy | Medium | Hard",
    width / 2,
    height / 2 + 22
  );
}

renderStandbyFrame();
