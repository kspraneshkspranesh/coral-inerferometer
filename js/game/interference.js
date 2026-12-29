/**
 * Wave superposition and phase formatting helpers for Coral Interferometer.
 */

const TWO_PI = Math.PI * 2;

/**
 * Normalize phase in radians to [0, 2π).
 * @param {number} rad
 */
export function normalizePhase(rad) {
  return ((rad % TWO_PI) + TWO_PI) % TWO_PI;
}

/**
 * Compute phasor superposition of multiple incoming waves.
 * @param {Array<{ amplitude: number, phase: number, color?: string }>} waves
 */
export function superposeWaves(waves) {
  if (!waves || waves.length === 0) {
    return {
      netAmplitude: 0,
      netPhase: 0,
      totalInputAmplitude: 0,
      interferenceType: "none",
      count: 0,
    };
  }

  let re = 0;
  let im = 0;
  let totalInputAmplitude = 0;

  for (const w of waves) {
    const amp = w.amplitude ?? 1;
    const ph = w.phase ?? 0;
    re += amp * Math.cos(ph);
    im += amp * Math.sin(ph);
    totalInputAmplitude += amp;
  }

  const rawAmp = Math.hypot(re, im);
  const netAmplitude = rawAmp < 0.05 ? 0 : Math.round(rawAmp * 100) / 100;
  const netPhase = netAmplitude === 0 ? 0 : normalizePhase(Math.atan2(im, re));

  let interferenceType = "single";
  if (waves.length >= 2) {
    if (netAmplitude <= 0.15) {
      interferenceType = "destructive";
    } else if (netAmplitude >= totalInputAmplitude * 0.75) {
      interferenceType = "constructive";
    } else {
      interferenceType = "partial";
    }
  }

  return {
    netAmplitude,
    netPhase,
    totalInputAmplitude: Math.round(totalInputAmplitude * 100) / 100,
    interferenceType,
    count: waves.length,
  };
}

/**
 * Format a phase angle in radians as a concise π fraction.
 * @param {number} rad
 */
export function formatPhaseLabel(rad) {
  const norm = normalizePhase(rad);
  const steps = Math.round(norm / (Math.PI / 2)) % 4;
  return ["0", "π/2", "π", "3π/2"][steps];
}
