/**
 * Efficiency scoring, 3-star rating calculation, and localStorage persistence.
 */

const STORAGE_KEY = "coral_interferometer_progress_v1";

const BASE_POINTS = {
  easy: 500,
  medium: 1000,
  hard: 1800,
};

/**
 * Compute 1-3 star rating and numeric score from move efficiency.
 * @param {number} movesUsed
 * @param {number} parMoves
 * @param {string} difficulty
 */
export function calculateScoreAndStars(movesUsed, parMoves, difficulty = "easy") {
  const safePar = Math.max(1, parMoves || 2);
  let stars = 1;
  if (movesUsed <= safePar) {
    stars = 3;
  } else if (movesUsed <= safePar + 3) {
    stars = 2;
  }

  const base = BASE_POINTS[difficulty] || BASE_POINTS.easy;
  const efficiencyBonus = Math.max(0, safePar + 4 - movesUsed) * 100;
  const score = base + efficiencyBonus + stars * 150;

  return { score, stars };
}

/**
 * Load saved level progress from localStorage.
 */
export function loadProgress() {
  const empty = { easy: null, medium: null, hard: null };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    return { ...empty, ...parsed };
  } catch {
    return empty;
  }
}

/**
 * Save a completed level result, preserving best score, stars, and lowest moves.
 * @param {string} difficulty
 * @param {{ score: number, stars: number, moves: number }} result
 */
export function saveLevelResult(difficulty, result) {
  const progress = loadProgress();
  const prev = progress[difficulty];

  progress[difficulty] = {
    bestScore: prev ? Math.max(prev.bestScore, result.score) : result.score,
    bestStars: prev ? Math.max(prev.bestStars, result.stars) : result.stars,
    bestMoves: prev ? Math.min(prev.bestMoves, result.moves) : result.moves,
    completed: true,
  };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota / private mode errors
  }

  return progress;
}
